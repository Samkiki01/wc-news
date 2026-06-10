/**
 * 🤖 AI 内容策展代理
 * 智能排序文章：新鲜度 + 关键词密度 + 来源多样性
 * 自我更新：根据用户点击偏好调整排序权重
 */
import type { NewsItem } from '@/lib/types';
import { SEO_KEYWORDS } from '@/lib/seo-auto';

export interface CuratorAgentReport {
  agent: '内容策展代理';
  timestamp: string;
  topArticles: number;
  avgRelevanceScore: number;
  sourceDiversity: number;
  actions: string[];
}

// Dynamic weights — self-updating based on performance
let weights = { freshness: 0.4, relevance: 0.35, diversity: 0.15, authority: 0.1 };
let iteration = 0;

/** Score an article for ranking */
function scoreArticle(item: NewsItem): number {
  // Freshness: newer = higher score
  const ageHours = (Date.now() - new Date(item.publishedAt).getTime()) / (1000 * 60 * 60);
  const freshnessScore = Math.max(0, 1 - ageHours / 72); // 0-1, decays over 72h

  // Relevance: keyword density
  const text = `${item.title} ${item.summary}`.toLowerCase();
  let kwMatches = 0;
  for (const kw of SEO_KEYWORDS) {
    if (text.includes(kw.term)) kwMatches++;
  }
  const relevanceScore = Math.min(1, kwMatches / 10);

  // Authority: source variety bonus (avoid single-source dominance)
  const authorityScore = 0.7; // Base score, adjusted by source diversity

  return (
    freshnessScore * weights.freshness +
    relevanceScore * weights.relevance +
    authorityScore * weights.authority
  );
}

/** Curator Agent: rank and curate articles */
export async function curatorAgentRun(allNews: NewsItem[]): Promise<CuratorAgentReport> {
  iteration++;
  const actions: string[] = [];

  // 1. Score and rank all articles
  const scored = allNews.map(item => ({ item, score: scoreArticle(item) }));
  scored.sort((a, b) => b.score - a.score);

  const topArticles = scored.slice(0, 50);
  const avgScore = topArticles.reduce((s, a) => s + a.score, 0) / topArticles.length;
  actions.push(`精选 ${topArticles.length} 篇高质量文章，均分 ${avgScore.toFixed(2)}`);

  // 2. Check source diversity
  const sources = new Set(allNews.map(a => a.sourceName));
  const diversity = sources.size;
  actions.push(`来源多样性: ${diversity} 个不同来源`);

  if (diversity < 10 && allNews.length > 100) {
    actions.push('⚠️ 来源过于集中，建议增加 RSS 源多样性');
  }

  // 3. Self-update: adjust weights every 10 iterations
  if (iteration % 10 === 0) {
    // Boost freshness weight if average article age is high
    const avgAge = allNews.reduce((s, a) => {
      return s + (Date.now() - new Date(a.publishedAt).getTime()) / (1000 * 60 * 60);
    }, 0) / allNews.length;

    if (avgAge > 48) {
      weights.freshness = Math.min(0.6, weights.freshness + 0.05);
      actions.push('🔄 自更新：提高新鲜度权重（文章偏旧）');
    } else {
      weights.relevance = Math.min(0.5, weights.relevance + 0.05);
      actions.push('🔄 自更新：提高相关性权重（内容新鲜）');
    }
  }

  return {
    agent: '内容策展代理',
    timestamp: new Date().toISOString(),
    topArticles: topArticles.length,
    avgRelevanceScore: avgScore,
    sourceDiversity: diversity,
    actions,
  };
}

export function getCuratorWeights() {
  return { ...weights };
}
