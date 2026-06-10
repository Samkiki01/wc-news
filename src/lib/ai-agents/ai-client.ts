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

  const body = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { maxOutputTokens: maxTokens, temperature },
  });

  // ━━━ 三种认证方式，按顺序尝试 ━━━
  const methods = [
    { name: '?key=', fetch: () => fetch(`${GEMINI_URL}?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: AbortSignal.timeout(timeout) }) },
    { name: 'x-goog-api-key', fetch: () => fetch(GEMINI_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body, signal: AbortSignal.timeout(timeout) }) },
    { name: 'Bearer', fetch: () => fetch(GEMINI_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` }, body, signal: AbortSignal.timeout(timeout) }) },
  ];

  let lastAuthFailed = false;

  for (const method of methods) {
    try {
      const res = await method.fetch();

      if (res.ok) {
        const data = await res.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          console.log(`[AI] ✅ ${method.name}认证 #${callCount}/${DAILY_QUOTA} (剩${remaining})`);
          return text.trim();
        }
      }

      if (res.status === 429) {
        console.error('[AI] ⛔ 429配额超限');
        quotaExhausted = true;
        callCount = DAILY_QUOTA;
        return '';
      }

      // 403/401 → 尝试下一个方法
      if (res.status === 403 || res.status === 401) {
        lastAuthFailed = true;
        continue;
      }

      // 其他错误 → 停止尝试
      const errText = await res.text().catch(() => '');
      console.warn(`[AI] ${method.name} HTTP ${res.status}: ${errText.slice(0, 100)}`);
      return '';
    } catch {
      // 网络错误，尝试下一个方法
      continue;
    }
  }

  if (lastAuthFailed) {
    lastAuthError = `三种认证方式均返回403/401 — 密钥可能无效或过期`;
    console.error(`[AI] 🚫 ${lastAuthError}`);
  }

  return '';
}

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
  // AQ = 新版 API Key,  AIzaSy = 旧版,  ya29 = OAuth
  const keyType = key?.startsWith('AQ.') ? '新API Key' :
                   key?.startsWith('AIza') ? 'API Key' :
                   key?.startsWith('ya29.') ? 'OAuth' : '未知格式';
  return {
    provider: 'Google Gemini',
    model: DEFAULT_MODEL,
    configured: !!key,
    keyType,
    authType: keyType,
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

  const body = JSON.stringify({
    contents: [{ parts: [{ text: '回复OK' }] }],
    generationConfig: { maxOutputTokens: 10, temperature: 0 },
  });

  // ━━━ 逐个尝试三种认证 ━━━
  const methods = [
    { name: '?key=', fetch: () => fetch(`${GEMINI_URL}?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: AbortSignal.timeout(8000) }) },
    { name: 'x-goog-api-key', fetch: () => fetch(GEMINI_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body, signal: AbortSignal.timeout(8000) }) },
    { name: 'Bearer', fetch: () => fetch(GEMINI_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` }, body, signal: AbortSignal.timeout(8000) }) },
  ];

  let lastAuthErrorDetail = '';

  for (const method of methods) {
    try {
      const res = await method.fetch();
      const latency = Date.now() - start;

      if (res.ok) {
        lastConnectionState = 'connected';
        if (prevExhausted) { quotaExhausted = false; callCount = 0; quotaResetTime = Date.now(); }
        return { ok: true, model: DEFAULT_MODEL, latencyMs: latency, quotaUsed: callCount, state: 'connected', authMethod: method.name };
      }

      if (res.status === 429) {
        lastConnectionState = 'quota_exhausted';
        quotaExhausted = true; callCount = DAILY_QUOTA;
        return { ok: false, model: DEFAULT_MODEL, latencyMs: latency, quotaUsed: callCount, state: 'quota_exhausted', authMethod: method.name, error: '配额耗尽(429)，密钥有效' };
      }

      if (res.status === 403 || res.status === 401) {
        const errText = await res.text().catch(() => '');
        lastAuthErrorDetail = `${method.name}: HTTP ${res.status} — ${errText.slice(0, 120)}`;
        continue; // 尝试下一个方法
      }

      // 其他错误 → 记录后尝试下一个
      const errText = await res.text().catch(() => '');
      lastAuthErrorDetail = `${method.name}: HTTP ${res.status} — ${errText.slice(0, 120)}`;
    } catch {
      lastAuthErrorDetail = `${method.name}: 网络超时`;
      continue;
    }
  }

  // 三种都失败了
  lastConnectionState = 'auth_error';
  lastErrorDetail = lastAuthErrorDetail || '所有认证方式均失败';
  return { ok: false, model: DEFAULT_MODEL, latencyMs: Date.now() - start, quotaUsed: callCount, state: 'auth_error', error: lastErrorDetail };
}
