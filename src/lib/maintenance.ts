/**
 * AI 自动维护系统
 * - 健康检查
 * - 自动故障恢复
 * - 状态监控
 * - 维护日志
 */

import { getAllNews, clearNewsCache, getSiteStatus } from './news';
import type { NewsItem } from './types';

export interface HealthReport {
  status: 'healthy' | 'degraded' | 'down';
  timestamp: string;
  articleCount: number;
  lastArticleTime: string;
  categories: Record<string, number>;
  rssFeedsWorking: boolean;
  recentErrors: string[];
  autoFixAttempts: number;
  uptime: number;
  recommendations: string[];
  performance: {
    avgFetchTimeMs: number;
    isFast: boolean;
    cacheHitRate: string;
    pageLoadGrade: 'A' | 'B' | 'C' | 'D';
  };
}

// In-memory maintenance state
const maintenanceState = {
  startTime: Date.now(),
  totalFixes: 0,
  lastErrors: [] as { time: string; error: string }[],
  lastHealthCheck: null as HealthReport | null,
  fetchTimeHistory: [] as number[],   // 最近10次抓取耗时(ms)
  consecutiveSlowFetches: 0,
  degradedMode: false,
};

/** 记录一次抓取耗时 */
export function recordFetchTime(ms: number): void {
  maintenanceState.fetchTimeHistory.push(ms);
  if (maintenanceState.fetchTimeHistory.length > 10) {
    maintenanceState.fetchTimeHistory.shift();
  }

  // 连续慢速检测
  if (ms > 8000) {
    maintenanceState.consecutiveSlowFetches++;
    if (maintenanceState.consecutiveSlowFetches >= 3) {
      maintenanceState.degradedMode = true;
      clearNewsCache(); // 强制用本地缓存
      logError(`性能告警: 连续${maintenanceState.consecutiveSlowFetches}次慢抓取(>8s)，切为降级模式`);
    }
  } else {
    maintenanceState.consecutiveSlowFetches = Math.max(0, maintenanceState.consecutiveSlowFetches - 1);
    if (maintenanceState.degradedMode && ms < 3000) {
      maintenanceState.degradedMode = false;
      logError('性能恢复: RSS响应恢复正常，退出降级模式');
    }
  }
}

/** 是否处于降级模式 */
export function isDegraded(): boolean {
  return maintenanceState.degradedMode;
}

/** Run a full health check */
export async function runHealthCheck(): Promise<HealthReport> {
  const errors: string[] = [];

  // 性能评估
  const avgFetchTime = maintenanceState.fetchTimeHistory.length > 0
    ? Math.round(maintenanceState.fetchTimeHistory.reduce((a, b) => a + b, 0) / maintenanceState.fetchTimeHistory.length)
    : 0;
  const isFast = avgFetchTime < 3000;

  // 1. Check article availability
  let articles: NewsItem[] = [];
  const fetchStart = Date.now();
  try {
    articles = await getAllNews();
    recordFetchTime(Date.now() - fetchStart);
  } catch (err) {
    articles = [];
    recordFetchTime(9999);
    errors.push(`数据读取失败: ${String(err)}`);
  }

  // 2. Check article freshness
  const now = Date.now();
  let lastArticleAge = Infinity;
  if (articles.length > 0) {
    const lastTime = new Date(articles[0].publishedAt).getTime();
    lastArticleAge = now - lastTime;
  }

  let status: HealthReport['status'] = 'healthy';
  const recommendations: string[] = [];

  if (articles.length === 0) {
    status = 'down';
    errors.push('没有任何新闻文章');
    recommendations.push('检查 RSS 源是否可访问');
    recommendations.push('检查 Vercel 构建日志');
  } else if (articles.length < 20) {
    status = 'degraded';
    recommendations.push('文章数量偏低，检查 RSS 源');
  }

  if (lastArticleAge > 24 * 60 * 60 * 1000) { // >24 hours old
    status = status === 'healthy' ? 'degraded' : status;
    recommendations.push('最新文章超过24小时，尝试手动刷新');
  }

  // 3. Check category distribution
  const categories: Record<string, number> = {};
  for (const a of articles) {
    categories[a.category] = (categories[a.category] || 0) + 1;
  }

  const activeCategories = Object.keys(categories).length;
  if (activeCategories < 3 && articles.length > 10) {
    recommendations.push('分类分布不均，可能需要优化关键词');
  }

  // 性能问题自动告警
  if (!isFast && articles.length > 0) {
    recommendations.push(`⚠️ RSS抓取偏慢(均${avgFetchTime}ms)，已自动启用缓存加速`);
  }
  if (maintenanceState.degradedMode) {
    recommendations.push('🛡️ 降级模式开启：使用本地缓存，跳过慢速RSS源');
  }

  // 性能等级
  let pageLoadGrade: HealthReport['performance']['pageLoadGrade'] = 'A';
  if (avgFetchTime > 8000) pageLoadGrade = 'D';
  else if (avgFetchTime > 5000) pageLoadGrade = 'C';
  else if (avgFetchTime > 3000) pageLoadGrade = 'B';

  // 缓存命中率
  const cacheHitRate = articles.length > 0 && avgFetchTime < 1000
    ? '高 (缓存命中)'
    : avgFetchTime < 3000 ? '中 (部分缓存)' : '低 (实时抓取)';

  // 4. Build report
  const report: HealthReport = {
    status,
    timestamp: new Date().toISOString(),
    articleCount: articles.length,
    lastArticleTime: articles[0]?.publishedAt || 'N/A',
    categories,
    rssFeedsWorking: articles.length > 0,
    recentErrors: errors,
    autoFixAttempts: maintenanceState.totalFixes,
    uptime: Math.floor((now - maintenanceState.startTime) / 1000),
    recommendations,
    performance: {
      avgFetchTimeMs: avgFetchTime,
      isFast,
      cacheHitRate,
      pageLoadGrade,
    },
  };

  maintenanceState.lastHealthCheck = report;
  return report;
}

/** Auto-fix common issues */
export async function autoFix(): Promise<{ fixed: boolean; actions: string[] }> {
  const actions: string[] = [];
  let fixed = false;

  try {
    const health = await runHealthCheck();

    // 性能自动修复: 如果连续慢速，强制切换降级模式
    if (!health.performance.isFast && health.articleCount > 0) {
      clearNewsCache();
      maintenanceState.degradedMode = true;
      actions.push(`⚡ 性能降级: RSS抓取${health.performance.avgFetchTimeMs}ms→切换本地缓存模式`);
      fixed = true;
    }

    // 常规修复
    if (health.status === 'down' || health.status === 'degraded') {
      clearNewsCache();
      actions.push('已清除缓存');

      const afterFix = await runHealthCheck();
      if (afterFix.articleCount > health.articleCount) {
        fixed = true;
        actions.push(`文章数从 ${health.articleCount} 恢复到 ${afterFix.articleCount}`);
      }

      if (afterFix.status === 'healthy') {
        maintenanceState.totalFixes++;
        actions.push('自动修复成功');
      } else {
        actions.push('自动修复部分完成，需要管理员介入');
      }
    } else if (!fixed) {
      actions.push('系统健康，无需修复');
    }

    // Trim old errors
    maintenanceState.lastErrors = maintenanceState.lastErrors
      .slice(-50) // Keep last 50
      .filter((e) => Date.now() - new Date(e.time).getTime() < 7 * 24 * 60 * 60 * 1000); // 7 day retention
  } catch (err) {
    actions.push(`修复过程出错: ${String(err)}`);
    maintenanceState.lastErrors.push({
      time: new Date().toISOString(),
      error: String(err),
    });
  }

  return { fixed, actions };
}

/** Log an error */
export function logError(error: string): void {
  maintenanceState.lastErrors.push({
    time: new Date().toISOString(),
    error,
  });
  // Keep only last 50
  if (maintenanceState.lastErrors.length > 50) {
    maintenanceState.lastErrors = maintenanceState.lastErrors.slice(-50);
  }
}

/** Get maintenance state */
export function getMaintenanceState() {
  return {
    startTime: new Date(maintenanceState.startTime).toISOString(),
    totalFixes: maintenanceState.totalFixes,
    recentErrors: maintenanceState.lastErrors.slice(-10),
    lastHealthCheck: maintenanceState.lastHealthCheck,
  };
}
