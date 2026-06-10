/**
 * 🤖 AI 代理编排器
 * 协调所有 AI 代理运行，汇总报告
 * 每小时由 Vercel Cron 触发
 */
import { getAllNews } from '@/lib/news';
import { seoAgentRun } from './seo-agent';
import { curatorAgentRun } from './curator-agent';
import { trendAgentRun } from './trend-agent';
import { qualityAgentRun } from './quality-agent';
import { geminiAgentRun } from './gemini-agent';
import { runContentPipeline } from './content-pipeline';
export { geminiAgentRun, runContentPipeline };
export interface AIOrchestratorReport {
  timestamp: string;
  agents: {
    seo: { coverage: number; missingCount: number; actions: number };
    curator: { topArticles: number; avgScore: number; sources: number };
    trend: { hotTopics: number; emergingTopics: number };
    quality: { checked: number; duplicates: number; lowQuality: number };
    gemini: { configured: boolean; recsCount: number };
  };
  summary: string[];
  totalActions: number;
}

let runCount = 0;

/** Run all AI agents. set runGemini=false to skip Gemini (saves quota for non-daily runs) */
export async function runAllAgents(runGemini = true): Promise<AIOrchestratorReport> {
  runCount++;
  console.log(`[AI Orchestrator] Run #${runCount} starting...`);

  // Fetch current news once for all agents
  const allNews = await getAllNews();

  // Run all agents in parallel (Gemini only if quota budget allows)
  const geminiPromise = runGemini ? geminiAgentRun(allNews) : Promise.resolve(null);
  const [seoReport, curatorReport, trendReport, qualityReport, geminiReport] = await Promise.allSettled([
    seoAgentRun(allNews),
    curatorAgentRun(allNews),
    trendAgentRun(allNews),
    qualityAgentRun(allNews),
    geminiPromise,
  ]);

  const summary: string[] = [];
  let totalActions = 0;

  // Process SEO agent
  const seo = seoReport.status === 'fulfilled' ? seoReport.value : null;
  if (seo) {
    summary.push(`🔍 SEO代理: 覆盖${seo.coverage}%, 缺失${seo.missingCount}词`);
    totalActions += seo.actions.length;
  } else {
    summary.push('🔍 SEO代理: 运行失败');
  }

  // Process Curator agent
  const curator = curatorReport.status === 'fulfilled' ? curatorReport.value : null;
  if (curator) {
    summary.push(`📋 策展代理: 精选${curator.topArticles}篇, ${curator.sourceDiversity}来源`);
    totalActions += curator.actions.length;
  } else {
    summary.push('📋 策展代理: 运行失败');
  }

  // Process Trend agent
  const trend = trendReport.status === 'fulfilled' ? trendReport.value : null;
  if (trend) {
    if (trend.hotTopics.length > 0) {
      summary.push(`🔥 趋势代理: ${trend.hotTopics.length}热点, ${trend.emergingTopics.length}新兴话题`);
    } else {
      summary.push(`📊 趋势代理: 话题稳定`);
    }
    totalActions += trend.actions.length;
  } else {
    summary.push('📊 趋势代理: 运行失败');
  }

  // Process Quality agent
  const quality = qualityReport.status === 'fulfilled' ? qualityReport.value : null;
  if (quality) {
    summary.push(`🛡️ 质量代理: 检查${quality.totalChecked}篇, 重复${quality.duplicatesFound}, 低质${quality.lowQualityFound}`);
    totalActions += quality.actions.length;
  } else {
    summary.push('🛡️ 质量代理: 运行失败');
  }

  // Process Gemini agent
  if (geminiReport.status === 'fulfilled' && geminiReport.value) {
    const g = geminiReport.value;
    const trendText = g.analyses.trends.slice(0, 60);
    summary.push(`🧠 Gemini: ${trendText || '分析完成'}...`);
    totalActions += g.analyses.seoStrategy.length;
    _lastReport = {
      timestamp: new Date().toISOString(),
      agents: {
        seo: seo ? { coverage: seo.coverage, missingCount: seo.missingCount, actions: seo.actions.length } : { coverage: 0, missingCount: 0, actions: 0 },
        curator: curator ? { topArticles: curator.topArticles, avgScore: curator.avgRelevanceScore, sources: curator.sourceDiversity } : { topArticles: 0, avgScore: 0, sources: 0 },
        trend: trend ? { hotTopics: trend.hotTopics.length, emergingTopics: trend.emergingTopics.length } : { hotTopics: 0, emergingTopics: 0 },
        quality: quality ? { checked: quality.totalChecked, duplicates: quality.duplicatesFound, lowQuality: quality.lowQualityFound } : { checked: 0, duplicates: 0, lowQuality: 0 },
        gemini: { configured: true, recsCount: g.analyses.seoStrategy.length },
      },
      summary,
      totalActions,
    };
    return _lastReport!;
  } else if (!runGemini) {
    summary.push('🧠 Gemini: ⏸️ 跳过 (明天再跑)');
  } else {
    summary.push('🧠 Gemini: 未连接');
  }

  _lastReport = {
    timestamp: new Date().toISOString(),
    agents: {
      seo: seo ? { coverage: seo.coverage, missingCount: seo.missingCount, actions: seo.actions.length } : { coverage: 0, missingCount: 0, actions: 0 },
      curator: curator ? { topArticles: curator.topArticles, avgScore: curator.avgRelevanceScore, sources: curator.sourceDiversity } : { topArticles: 0, avgScore: 0, sources: 0 },
      trend: trend ? { hotTopics: trend.hotTopics.length, emergingTopics: trend.emergingTopics.length } : { hotTopics: 0, emergingTopics: 0 },
      quality: quality ? { checked: quality.totalChecked, duplicates: quality.duplicatesFound, lowQuality: quality.lowQualityFound } : { checked: 0, duplicates: 0, lowQuality: 0 },
      gemini: { configured: false, recsCount: 0 },
    },
    summary,
    totalActions,
  };
  return _lastReport!;
}

let _lastReport: AIOrchestratorReport | null = null;

export function getLastReport() { return _lastReport; }
export function getRunCount() { return runCount; }
