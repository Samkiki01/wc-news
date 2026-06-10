/**
 * 🤖 AI SEO 优化代理
 * 全天候监控关键词覆盖率，动态生成定向 RSS 源
 * 自我更新：根据覆盖率数据自动调整抓取策略
 */
import { SEO_KEYWORDS, generateTargetedRSSUrls } from '@/lib/seo-auto';
import type { NewsItem } from '@/lib/types';

export interface SEOAgentReport {
  agent: 'SEO优化代理';
  timestamp: string;
  coverage: number;
  missingCount: number;
  addedFeeds: string[];
  actions: string[];
  selfUpdated: boolean;
}

let lastMissingKeywords: string[] = [];
let adaptiveFeeds: string[] = [];
let iteration = 0;

/** SEO Agent: 分析并补全关键词缺口 */
export async function seoAgentRun(allNews: NewsItem[]): Promise<SEOAgentReport> {
  iteration++;
  const actions: string[] = [];
  const allContent = allNews.map(a => `${a.title} ${a.summary} ${a.tags.join(' ')}`).join(' ').toLowerCase();

  // 1. Analyze current coverage
  const missing: string[] = [];
  for (const kw of SEO_KEYWORDS) {
    if (kw.priority >= 6 && !allContent.includes(kw.term)) {
      missing.push(kw.term);
    }
  }

  const coverage = Math.round(((SEO_KEYWORDS.length - missing.length) / SEO_KEYWORDS.length) * 100);
  actions.push(`关键词覆盖: ${coverage}%`);

  // 2. Generate targeted feeds for missing keywords
  const addedFeeds: string[] = [];
  if (missing.length > 0) {
    // Only generate feeds for new missing keywords (self-update logic)
    const newMissing = missing.filter(k => !lastMissingKeywords.includes(k));
    if (newMissing.length > 0) {
      addedFeeds.push(...generateTargetedRSSUrls(newMissing.slice(0, 10)));
      actions.push(`发现 ${newMissing.length} 个新缺失关键词，生成 ${addedFeeds.length} 个定向RSS源`);
    } else if (missing.length > 10) {
      // Persistent gap — try different search terms
      const topMissing = missing.filter(k =>
        SEO_KEYWORDS.find(kw => kw.term === k)?.priority! >= 8
      ).slice(0, 5);
      const altFeeds = topMissing.map(k =>
        `https://news.google.com/rss/search?q=${encodeURIComponent(k)}&hl=zh-CN&gl=CN&ceid=CN:zh-hans`
      );
      addedFeeds.push(...altFeeds);
      actions.push(`持续缺口 (${missing.length}词)，切换搜索策略`);
    } else {
      actions.push(`轻微缺口 (${missing.length}词)，现有源可覆盖`);
    }
  } else {
    actions.push('✅ 全部关键词已覆盖！');
  }

  // 3. Self-update: learn from patterns
  lastMissingKeywords = missing;
  adaptiveFeeds = [...new Set([...adaptiveFeeds, ...addedFeeds])].slice(0, 30);

  // 4. Every 10 iterations, refresh strategy
  if (iteration % 10 === 0) {
    actions.push('🔄 自我更新：重置学习模式，重新评估关键词');
    lastMissingKeywords = [];
    adaptiveFeeds = [];
  }

  return {
    agent: 'SEO优化代理',
    timestamp: new Date().toISOString(),
    coverage,
    missingCount: missing.length,
    addedFeeds,
    actions,
    selfUpdated: iteration > 1,
  };
}

/** Get adaptive feeds learned by the SEO agent */
export function getAdaptiveFeeds(): string[] {
  return adaptiveFeeds;
}
