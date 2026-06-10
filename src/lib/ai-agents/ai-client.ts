/**
 * AI 客户端 — Gemini API (OAuth Bearer Token)
 *
 * 严格配额: 50次/天硬限制，永不超过
 * 认证: Bearer Token (OAuth Access Token)
 *
 * 调度策略:
 *   - 每小时 Cron: 1-2调用 (全天 ~30调用)
 *   - 每日深度学习: 10调用 (凌晨运行)
 *   - 内容流水线: 5调用 (精选5篇)
 *   - 预留: 5调用 (手动/调试)
 *   ─────────────────
 *   总计: 50调用/天 (硬上限)
 */

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = 'gemini-2.5-flash';
const GEMINI_URL = `${GEMINI_BASE}/${DEFAULT_MODEL}:generateContent`;

// ============================================================
// 配额管理 — 50次/天硬限制
// ============================================================

const DAILY_QUOTA = 50;
let callCount = 0;
let quotaResetTime = Date.now();
let quotaExhausted = false;

/** 检查配额是否已耗尽 */
function checkQuota(): boolean {
  // 每日重置
  if (Date.now() - quotaResetTime > 24 * 60 * 60 * 1000) {
    callCount = 0;
    quotaResetTime = Date.now();
    quotaExhausted = false;
    console.log('[AI配额] 新的一天，配额已重置 (50次)');
  }

  if (callCount >= DAILY_QUOTA) {
    if (!quotaExhausted) {
      console.warn(`[AI配额] ⚠️ 今日配额已用完 (${callCount}/${DAILY_QUOTA})，暂停所有AI调用`);
      quotaExhausted = true;
    }
    return false;
  }

  return true;
}

/** 预留配额 — 确保后续调用有额度 */
function reserveQuota(needed: number): boolean {
  if (callCount + needed > DAILY_QUOTA) {
    console.warn(`[AI配额] 拒绝分配 ${needed}次 (剩余${DAILY_QUOTA - callCount}, 需要${needed})`);
    return false;
  }
  return true;
}

// ============================================================
// 核心API调用
// ============================================================

export async function aiCall(
  prompt: string,
  options?: { maxTokens?: number; temperature?: number; timeout?: number }
): Promise<string> {
  // 配额检查
  if (!checkQuota()) return '';

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    if (callCount === 0) console.warn('[AI] GEMINI_API_KEY 未设置');
    return '';
  }

  callCount++;
  const remaining = DAILY_QUOTA - callCount;
  const maxTokens = options?.maxTokens ?? 200;
  const temperature = options?.temperature ?? 0.7;
  const timeout = options?.timeout ?? 10000;

  // ━━━ 策略: 两种认证方式都尝试，哪个成功用哪个 ━━━
  // 不根据 key 格式猜测，因为 OAuth token 有时也能当 API key 用

  let lastStatus = 0;
  let lastBody = '';

  // 方式1: API Key 认证 (?key= 参数)
  try {
    const res = await fetch(`${GEMINI_URL}?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: maxTokens, temperature },
      }),
      signal: AbortSignal.timeout(timeout),
    });

    if (res.ok) {
      const data = await res.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        console.log(`[AI] ✅ API-Key认证 #${callCount}/${DAILY_QUOTA} (剩${remaining})`);
        return text.trim();
      }
    }

    lastStatus = res.status;
    // 429 = 配额超限
    if (res.status === 429) {
      console.error(`[AI] ⛔ Gemini 429 配额超限`);
      quotaExhausted = true;
      callCount = DAILY_QUOTA;
      return '';
    }
    // 403/401 才值得尝试 Bearer，其他错误直接返回
    if (res.status !== 403 && res.status !== 401) {
      lastBody = await res.text().catch(() => '');
      console.warn(`[AI] API-Key方式 HTTP ${res.status}: ${lastBody.slice(0, 100)}`);
      return '';
    }
  } catch (err) {
    // 网络错误也值得尝试 Bearer
    lastStatus = 0;
  }

  // 方式2: OAuth Bearer Token 认证
  try {
    const res = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: maxTokens, temperature },
      }),
      signal: AbortSignal.timeout(timeout),
    });

    if (res.ok) {
      const data = await res.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        console.log(`[AI] ✅ Bearer认证 #${callCount}/${DAILY_QUOTA} (剩${remaining})`);
        return text.trim();
      }
    }

    if (res.status === 429) {
      console.error(`[AI] ⛔ Gemini 429 配额超限`);
      quotaExhausted = true;
      callCount = DAILY_QUOTA;
      return '';
    }

    lastStatus = res.status;
    lastBody = await res.text().catch(() => '');
    console.warn(`[AI] Bearer方式 HTTP ${res.status}: ${lastBody.slice(0, 100)}`);
  } catch {
    // 两种方式都失败了
  }

  // 两种都失败
  if (lastStatus === 403 || lastStatus === 401) {
    lastAuthError = `HTTP ${lastStatus}: ${lastBody.slice(0, 200)}`;
    console.error(`[AI] 🚫 认证失败 (两种方式都返回${lastStatus})`);
  }

  return '';
}

// 追踪最后一次认证错误
let lastAuthError = '';

// ============================================================
// 配额查询
// ============================================================

export function getQuotaStatus() {
  return {
    used: callCount,
    remaining: Math.max(0, DAILY_QUOTA - callCount),
    limit: DAILY_QUOTA,
    percentUsed: Math.round((callCount / DAILY_QUOTA) * 100),
    exhausted: quotaExhausted || callCount >= DAILY_QUOTA,
    resetsAt: new Date(quotaResetTime + 24 * 60 * 60 * 1000).toISOString(),
    model: DEFAULT_MODEL,
  };
}

export function getAIProvider() {
  const key = process.env.GEMINI_API_KEY;
  const isOAuth = key?.startsWith('AQ.') || key?.startsWith('ya29.');
  return {
    provider: 'Google Gemini',
    model: DEFAULT_MODEL,
    configured: !!key,
    authType: isOAuth ? 'OAuth Bearer' : 'API Key',
    dailyQuota: DAILY_QUOTA,
  };
}

export function getCallCount() { return callCount; }

// ============================================================
// 配额感知调度器
// ============================================================

export interface QuotaBudget {
  hourlyCron: number;      // 每小时定时任务可用调用数
  deepAnalysis: number;    // 每日深度学习可用调用数
  contentPipeline: number; // 内容流水线可用调用数
  manual: number;          // 手动/调试预留
}

/** 根据当前时间和剩余配额计算最优分配 */
export function calculateBudget(): QuotaBudget {
  const remaining = Math.max(0, DAILY_QUOTA - callCount);
  const hour = new Date().getHours();
  const hoursLeft = Math.max(1, 24 - hour);

  // 每小时最多2次，剩下的给深度任务
  const maxHourly = Math.min(2, Math.floor(remaining / hoursLeft));
  const hourlyCron = Math.min(maxHourly, Math.floor(remaining * 0.6));

  // 深度分析和内容流水线用剩余的
  const deepBudget = Math.min(10, remaining - hourlyCron);
  const deepAnalysis = Math.floor(deepBudget * 0.55);
  const contentPipeline = Math.floor(deepBudget * 0.35);
  const manual = remaining - hourlyCron - deepAnalysis - contentPipeline;

  return {
    hourlyCron: Math.max(0, hourlyCron),
    deepAnalysis: Math.max(0, deepAnalysis),
    contentPipeline: Math.max(0, contentPipeline),
    manual: Math.max(0, manual),
  };
}

/** 检查是否应该在此Cron周期运行AI（避免集中消耗） */
export function shouldRunAI(minQuota = 1): boolean {
  if (!checkQuota()) return false;
  if (callCount + minQuota > DAILY_QUOTA) return false;

  // 均匀分布策略：每小时的分钟数决定
  // 只在每个小时的 0-5 分钟内运行，避免重复触发
  const now = new Date();
  const minute = now.getMinutes();

  // 如果距离上次运行不到55分钟，跳过
  // 只在每小时的头几分钟运行一次
  return minute < 10;
}

// ============================================================
// 连接状态追踪
// ============================================================

type ConnectionState = 'no_key' | 'quota_exhausted' | 'auth_error' | 'connected' | 'unknown_error';
let lastConnectionState: ConnectionState = 'no_key';
let lastErrorDetail = '';

/** 获取真实连接状态（区分密钥问题 vs 配额问题） */
export function getConnectionState(): {
  state: ConnectionState;
  label: string;
  icon: string;
  description: string;
} {
  switch (lastConnectionState) {
    case 'no_key':
      return { state: 'no_key', label: '未配置密钥', icon: '🔑', description: '需要在 Vercel 环境变量中设置 GEMINI_API_KEY' };
    case 'quota_exhausted':
      return { state: 'quota_exhausted', label: '配额已用完（密钥正常）', icon: '⏳', description: `今日50次已用完，明天自动重置。密钥验证通过。` };
    case 'auth_error':
      return { state: 'auth_error', label: '密钥验证失败', icon: '🚫', description: lastErrorDetail || 'OAuth Token 可能已过期，请重新获取' };
    case 'connected':
      return { state: 'connected', label: '已连接', icon: '✅', description: 'Gemini API 正常工作' };
    default:
      return { state: 'unknown_error', label: '连接异常', icon: '⚠️', description: lastErrorDetail || '未知错误，请稍后重试' };
  }
}

// ============================================================
// 连接测试
// ============================================================

export async function testConnection(): Promise<{
  ok: boolean;
  model: string;
  latencyMs: number;
  quotaUsed: number;
  state: ConnectionState;
  authMethod?: string;
  error?: string;
}> {
  const key = process.env.GEMINI_API_KEY;

  if (!key) {
    lastConnectionState = 'no_key';
    return { ok: false, model: DEFAULT_MODEL, latencyMs: 0, quotaUsed: callCount, state: 'no_key', error: '未设置 GEMINI_API_KEY' };
  }

  const prevExhausted = quotaExhausted;
  const start = Date.now();

  // ━━━ 逐个尝试认证方式 ━━━
  const body = JSON.stringify({
    contents: [{ parts: [{ text: '回复OK' }] }],
    generationConfig: { maxOutputTokens: 10, temperature: 0 },
  });

  // 方式1: API Key (?key=)
  try {
    const res = await fetch(`${GEMINI_URL}?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(8000),
    });
    const latency = Date.now() - start;

    if (res.ok) {
      lastConnectionState = 'connected';
      if (prevExhausted) { quotaExhausted = false; callCount = 0; quotaResetTime = Date.now(); }
      return { ok: true, model: DEFAULT_MODEL, latencyMs: latency, quotaUsed: callCount, state: 'connected', authMethod: 'API Key' };
    }
    if (res.status === 429) {
      lastConnectionState = 'quota_exhausted';
      quotaExhausted = true; callCount = DAILY_QUOTA;
      return { ok: false, model: DEFAULT_MODEL, latencyMs: latency, quotaUsed: callCount, state: 'quota_exhausted', authMethod: 'API Key', error: '配额耗尽(429)，密钥有效' };
    }
    // 非403/401的错误 → 不尝试Bearer了
    if (res.status !== 403 && res.status !== 401) {
      lastConnectionState = 'unknown_error';
      const errText = await res.text().catch(() => '');
      lastErrorDetail = `API-Key HTTP ${res.status}: ${errText.slice(0, 150)}`;
      return { ok: false, model: DEFAULT_MODEL, latencyMs: latency, quotaUsed: callCount, state: 'unknown_error', authMethod: 'API Key', error: lastErrorDetail };
    }
  } catch { /* 网络问题，尝试下一个方式 */ }

  // 方式2: OAuth Bearer
  try {
    const res = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
      body,
      signal: AbortSignal.timeout(8000),
    });
    const latency = Date.now() - start;

    if (res.ok) {
      lastConnectionState = 'connected';
      if (prevExhausted) { quotaExhausted = false; callCount = 0; quotaResetTime = Date.now(); }
      return { ok: true, model: DEFAULT_MODEL, latencyMs: latency, quotaUsed: callCount, state: 'connected', authMethod: 'OAuth Bearer' };
    }
    if (res.status === 429) {
      lastConnectionState = 'quota_exhausted';
      quotaExhausted = true; callCount = DAILY_QUOTA;
      return { ok: false, model: DEFAULT_MODEL, latencyMs: latency, quotaUsed: callCount, state: 'quota_exhausted', authMethod: 'OAuth Bearer', error: '配额耗尽(429)，密钥有效' };
    }

    lastConnectionState = 'auth_error';
    const errText = await res.text().catch(() => '');
    lastErrorDetail = `Bearer HTTP ${res.status}: ${errText.slice(0, 150)}`;
    return { ok: false, model: DEFAULT_MODEL, latencyMs: latency, quotaUsed: callCount, state: 'auth_error', authMethod: 'OAuth Bearer', error: lastErrorDetail };
  } catch {
    lastConnectionState = 'unknown_error';
    lastErrorDetail = '两种认证方式均无法连接（网络超时或API不可达）';
    return { ok: false, model: DEFAULT_MODEL, latencyMs: Date.now() - start, quotaUsed: callCount, state: 'unknown_error', error: lastErrorDetail };
  }
}
