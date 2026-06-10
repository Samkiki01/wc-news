/**
 * 🤖 AI 趋势探测代理
 * 分析文章热点趋势，发现新兴话题
 * 自我更新：动态调整关键词优先级
 */
import type { NewsItem } from '@/lib/types';
import { SEO_KEYWORDS } from '@/lib/seo-auto';

export interface TrendReport {
  topic: string;
  mentions: number;
  growth: number; // % growth vs last period
  isHot: boolean;
}

export interface TrendAgentReport {
  agent: '趋势探测代理';
  timestamp: string;
  hotTopics: TrendReport[];
  emergingTopics: string[];
  actions: string[];
}

let previousCounts: Record<string, number> = {};
let iteration = 0;

/** Extract potential trending topics from article content */
function extractTopics(allNews: NewsItem[]): Record<string, number> {
  const counts: Record<string, number> = {};

  for (const article of allNews) {
    const text = `${article.title} ${article.summary}`.toLowerCase();

    // Count keyword mentions
    for (const kw of SEO_KEYWORDS) {
      const escaped = kw.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matches = (text.match(new RegExp(escaped, 'gi')) || []).length;
      if (matches > 0) {
        counts[kw.term] = (counts[kw.term] || 0) + matches;
      }
    }
  }

  return counts;
}

/** Trend Agent: detect hot topics */
export async function trendAgentRun(allNews: NewsItem[]): Promise<TrendAgentReport> {
  iteration++;
  const actions: string[] = [];
  const currentCounts = extractTopics(allNews);

  // 1. Calculate growth vs previous period
  const trends: TrendReport[] = [];
  for (const [topic, count] of Object.entries(currentCounts)) {
    const prev = previousCounts[topic] || 0;
    const growth = prev > 0 ? ((count - prev) / prev) * 100 : 100;
    trends.push({ topic, mentions: count, growth, isHot: growth > 50 && count > 10 });
  }

  trends.sort((a, b) => b.mentions - a.mentions);
  const hotTopics = trends.filter(t => t.isHot).slice(0, 10);

  if (hotTopics.length > 0) {
    actions.push(`🔥 ${hotTopics.length} 个热点话题: ${hotTopics.map(t => t.topic).join(', ')}`);
  } else {
    actions.push('📊 话题分布稳定，无突发热点');
  }

  // 2. Detect emerging topics (low count but high growth)
  const emerging = trends.filter(t => t.growth > 200 && t.mentions > 3);
  const emergingNames = emerging.map(t => t.topic);

  if (emergingNames.length > 0) {
    actions.push(`🆕 发现 ${emergingNames.length} 个新兴话题: ${emergingNames.join(', ')}`);
  }

  // 3. Self-update: store counts for next comparison
  previousCounts = currentCounts;

  if (iteration % 5 === 0) {
    actions.push('🔄 自更新：重置趋势基线');
    previousCounts = {};
  }

  return {
    agent: '趋势探测代理',
    timestamp: new Date().toISOString(),
    hotTopics,
    emergingTopics: emergingNames,
    actions,
  };
}
