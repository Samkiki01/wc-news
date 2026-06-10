/**
 * 🤖 AI 质量守护代理
 * 检测重复/低质量/垃圾内容
 * 自我更新：学习新的垃圾模式
 */
import type { NewsItem } from '@/lib/types';

export interface QualityAgentReport {
  agent: '质量守护代理';
  timestamp: string;
  totalChecked: number;
  duplicatesFound: number;
  lowQualityFound: number;
  avgTitleLength: number;
  avgContentLength: number;
  actions: string[];
}

// Spam patterns the agent learns over time
let spamPatterns: string[] = ['advertisement', 'sponsored', 'click here', 'buy now', 'casino', 'bet now'];
let iteration = 0;

/** Quality Agent: check content quality */
export async function qualityAgentRun(allNews: NewsItem[]): Promise<QualityAgentReport> {
  iteration++;
  const actions: string[] = [];
  let duplicates = 0;
  let lowQuality = 0;
  let totalTitleLen = 0;
  let totalContentLen = 0;

  const seenTitles = new Set<string>();
  const seenSummaries = new Set<string>();

  for (const item of allNews) {
    // Check title length
    totalTitleLen += item.title.length;
    if (item.title.length < 10) {
      lowQuality++;
      continue;
    }

    // Check content length
    const textContent = item.content.replace(/<[^>]*>/g, '').trim();
    totalContentLen += textContent.length;
    if (textContent.length < 30) {
      lowQuality++;
      continue;
    }

    // Check for spam patterns
    const fullText = `${item.title} ${item.summary}`.toLowerCase();
    const isSpam = spamPatterns.some(p => fullText.includes(p));
    if (isSpam) {
      lowQuality++;
      continue;
    }

    // Check duplicates (exact title match)
    if (seenTitles.has(item.title)) {
      duplicates++;
    }
    seenTitles.add(item.title);

    // Check near-duplicates (summary overlap)
    const summaryKey = item.summary.slice(0, 50);
    if (seenSummaries.has(summaryKey)) {
      duplicates++;
    }
    seenSummaries.add(summaryKey);
  }

  const avgTitleLen = Math.round(totalTitleLen / allNews.length);
  const avgContentLen = Math.round(totalContentLen / allNews.length);

  actions.push(`检查 ${allNews.length} 篇文章`);
  if (duplicates > 0) actions.push(`⚠️ 发现 ${duplicates} 篇重复内容`);
  if (lowQuality > 0) actions.push(`⚠️ 发现 ${lowQuality} 篇低质量内容`);
  if (duplicates === 0 && lowQuality === 0) actions.push('✅ 全部文章通过质量检查');

  // Self-update: learn from patterns
  if (iteration % 10 === 0) {
    // Add common low-quality patterns to spam list
    const commonSnippets = allNews
      .filter(a => a.content.replace(/<[^>]*>/g, '').trim().length < 30)
      .map(a => a.title.slice(0, 20));
    if (commonSnippets.length > 0) {
      spamPatterns = [...new Set([...spamPatterns, ...commonSnippets])].slice(0, 20);
      actions.push('🔄 自更新：学习新的低质量模式');
    }
  }

  return {
    agent: '质量守护代理',
    timestamp: new Date().toISOString(),
    totalChecked: allNews.length,
    duplicatesFound: duplicates,
    lowQualityFound: lowQuality,
    avgTitleLength: avgTitleLen,
    avgContentLength: avgContentLen,
    actions,
  };
}
