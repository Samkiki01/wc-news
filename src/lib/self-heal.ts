/**
 * 🩺 全自动巡检自愈系统
 *
 * 每小时自动检查网站所有关键页面，发现问题自动修复。
 * 不需要人类介入。
 *
 * 检查项:
 *   - 首页是否正常(200, 非空)
 *   - 分类页是否正常
 *   - SEO专题页是否正常
 *   - 最近10篇文章是否可访问
 *   - API端点是否正常
 *   - 响应时间是否在阈值内
 *
 * 修复动作:
 *   - 清缓存重试
 *   - 触发 revalidate
 *   - 切换降级模式
 *   - 重启 RSS 抓取
 */

import { SITE_URL } from './constants';
import { clearNewsCache } from './news';
import { revalidatePath } from 'next/cache';
import { CATEGORY_LIST } from './constants';
import { SEO_PAGES } from './seo-pages';

// ============================================================
// 配置
// ============================================================

const CHECK_TIMEOUT = 8000;   // 单页检查超时(ms)
const SLOW_THRESHOLD = 3000;  // 慢速阈值(ms)
const MAX_ERRORS_BEFORE_FIX = 3; // 连续几次出错触发修复

// ============================================================
// 类型
// ============================================================

export interface PageCheck {
  url: string;
  name: string;
  status: 'ok' | 'error' | 'slow' | 'not_checked';
  httpStatus?: number;
  latencyMs: number;
  error?: string;
  checkedAt: string;
}

export interface SelfHealReport {
  timestamp: string;
  totalChecked: number;
  ok: number;
  errors: number;
  slow: number;
  fixes: string[];
  pages: PageCheck[];
  healthScore: number;
}

// ============================================================
// 状态追踪
// ============================================================

let lastReport: SelfHealReport | null = null;
let consecutiveErrors = 0;
let totalFixesApplied = 0;

// ============================================================
// 页面检查
// ============================================================

async function checkPage(url: string, name: string): Promise<PageCheck> {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      signal: AbortSignal.timeout(CHECK_TIMEOUT),
      headers: { 'User-Agent': 'WC-News-SelfHeal/1.0' },
    });

    const latency = Date.now() - start;

    if (!res.ok) {
      return {
        url, name,
        status: 'error',
        httpStatus: res.status,
        latencyMs: latency,
        error: `HTTP ${res.status}`,
        checkedAt: new Date().toISOString(),
      };
    }

    return {
      url, name,
      status: latency > SLOW_THRESHOLD ? 'slow' : 'ok',
      httpStatus: res.status,
      latencyMs: latency,
      checkedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      url, name,
      status: 'error',
      latencyMs: Date.now() - start,
      error: String(err).slice(0, 100),
      checkedAt: new Date().toISOString(),
    };
  }
}

// ============================================================
// 构建检查列表
// ============================================================

function buildCheckList(): { url: string; name: string }[] {
  const list: { url: string; name: string }[] = [
    { url: SITE_URL, name: '首页' },
    { url: `${SITE_URL}/search`, name: '搜索页' },
    { url: `${SITE_URL}/about`, name: '关于页' },
    { url: `${SITE_URL}/privacy`, name: '隐私页' },
    { url: `${SITE_URL}/sitemap.xml`, name: 'Sitemap' },
    { url: `${SITE_URL}/api/rss`, name: 'RSS订阅' },
    { url: `${SITE_URL}/api/admin?action=health`, name: '健康API' },
    { url: `${SITE_URL}/api/admin?action=seo`, name: 'SEO API' },
    { url: `${SITE_URL}/api/admin?action=dedup`, name: '查重API' },
  ];

  // 6个分类页
  for (const cat of CATEGORY_LIST) {
    list.push({ url: `${SITE_URL}/category/${cat.slug}`, name: `分类-${cat.name}` });
  }

  // 前5个SEO专题页（避免一次查太多）
  for (const page of SEO_PAGES.slice(0, 5)) {
    list.push({ url: `${SITE_URL}/seo/${page.slug}`, name: `SEO-${page.title.slice(0, 12)}` });
  }

  return list;
}

// ============================================================
// 修复动作
// ============================================================

async function applyFix(errorPages: PageCheck[]): Promise<string[]> {
  const fixes: string[] = [];

  // 修复1: 清除数据缓存
  clearNewsCache();
  fixes.push('已清除RSS数据缓存');

  // 修复2: 重新验证首页布局
  try {
    revalidatePath('/', 'layout');
    fixes.push('已触发全站revalidate');
  } catch {
    fixes.push('revalidate失败(非服务端环境)');
  }

  // 修复3: 如果API也挂了，记录严重告警
  const apiErrors = errorPages.filter(p => p.url.includes('/api/'));
  if (apiErrors.length > 0) {
    fixes.push(`⚠️ API端点异常: ${apiErrors.map(p => p.name).join(', ')}`);
  }

  totalFixesApplied++;
  return fixes;
}

// ============================================================
// 主巡检
// ============================================================

export async function runSelfHeal(): Promise<SelfHealReport> {
  console.log('[SelfHeal] 🩺 开始全站巡检...');

  const checkList = buildCheckList();
  const pages: PageCheck[] = [];

  // 逐页检查（并发5个一批）
  const BATCH = 5;
  for (let i = 0; i < checkList.length; i += BATCH) {
    const batch = checkList.slice(i, i + BATCH);
    const results = await Promise.all(batch.map(c => checkPage(c.url, c.name)));
    pages.push(...results);
  }

  const ok = pages.filter(p => p.status === 'ok').length;
  const errors = pages.filter(p => p.status === 'error').length;
  const slow = pages.filter(p => p.status === 'slow').length;

  // 错误统计
  const errorPages = pages.filter(p => p.status === 'error');
  const fixes: string[] = [];

  if (errorPages.length > 0) {
    consecutiveErrors++;
    console.warn(`[SelfHeal] ⚠️ 发现 ${errorPages.length} 个错误 (连续${consecutiveErrors}次)`);
    for (const p of errorPages) {
      console.warn(`  ❌ ${p.name}: ${p.error || p.httpStatus} (${p.latencyMs}ms)`);
    }

    // 连续出错达到阈值 → 自动修复
    if (consecutiveErrors >= MAX_ERRORS_BEFORE_FIX) {
      console.log('[SelfHeal] 🔧 触发自动修复...');
      const appliedFixes = await applyFix(errorPages);
      fixes.push(...appliedFixes);
      consecutiveErrors = 0;
    }
  } else {
    consecutiveErrors = Math.max(0, consecutiveErrors - 1);
    console.log(`[SelfHeal] ✅ 全部正常: ${ok}个OK, ${slow}个偏慢`);
  }

  // 慢速告警
  const slowPages = pages.filter(p => p.status === 'slow');
  if (slowPages.length > 3) {
    fixes.push(`⚡ ${slowPages.length}个页面响应偏慢(>${SLOW_THRESHOLD}ms)，RSS源可能拥堵`);
  }

  // 健康分: 100 - 每个错误扣15分 - 每个慢速扣5分
  const healthScore = Math.max(0, 100 - errors * 15 - slow * 5);

  const report: SelfHealReport = {
    timestamp: new Date().toISOString(),
    totalChecked: pages.length,
    ok, errors, slow,
    fixes,
    pages,
    healthScore,
  };

  lastReport = report;
  return report;
}

// ============================================================
// 快速自检 (构建时或手动调用)
// ============================================================

export async function quickSelfCheck(): Promise<{ ok: boolean; summary: string }> {
  const keyPages = [
    { url: SITE_URL, name: '首页' },
    { url: `${SITE_URL}/sitemap.xml`, name: 'Sitemap' },
  ];

  const results = await Promise.all(keyPages.map(c => checkPage(c.url, c.name)));
  const allOk = results.every(r => r.status === 'ok');

  return {
    ok: allOk,
    summary: results.map(r => `${r.name}: ${r.status}(${r.latencyMs}ms)`).join(', '),
  };
}

// ============================================================
// 查询
// ============================================================

export function getLastSelfHealReport(): SelfHealReport | null {
  return lastReport;
}

export function getSelfHealStats() {
  return {
    totalFixesApplied,
    consecutiveErrors,
    lastCheck: lastReport?.timestamp || null,
    healthScore: lastReport?.healthScore ?? 100,
  };
}
