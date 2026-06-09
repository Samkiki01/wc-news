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
}

// In-memory maintenance state
const maintenanceState = {
  startTime: Date.now(),
  totalFixes: 0,
  lastErrors: [] as { time: string; error: string }[],
  lastHealthCheck: null as HealthReport | null,
};

/** Run a full health check */
export async function runHealthCheck(): Promise<HealthReport> {
  const errors: string[] = [];

  // 1. Check article availability
  let articles: NewsItem[] = [];
  try {
    articles = await getAllNews();
  } catch (err) {
    articles = [];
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
  };

  maintenanceState.lastHealthCheck = report;
  return report;
}

/** Auto-fix common issues */
export async function autoFix(): Promise<{ fixed: boolean; actions: string[] }> {
  const actions: string[] = [];
  let fixed = false;

  try {
    // Check current health
    const health = await runHealthCheck();

    if (health.status === 'down' || health.status === 'degraded') {
      // Fix 1: Clear cache and retry
      clearNewsCache();
      actions.push('已清除缓存');

      // Re-check after cache clear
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
    } else {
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
