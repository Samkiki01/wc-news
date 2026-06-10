/**
 * 🤖 Gemini 内容生产流水线
 *
 * 三大专员：
 * 1. 洗稿专员 — 改写原文、变换句式、提高原创度
 * 2. SEO 专员 — 提炼关键词、生成 SEO 标签
 * 3. 内容审核 — 过滤敏感词、语病、排版问题
 *
 * 处理完成后输出优化版文章供首页展示
 */

import type { NewsItem, Category } from '@/lib/types';

const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent';

// Store rewritten articles in memory (persists within function instance)
const rewrittenCache = new Map<string, RewrittenArticle>();

export interface RewrittenArticle {
  originalId: string;
  title: string;
  summary: string;
  content: string;
  tags: string[];
  keywords: string[];
  seoTitle: string;
  seoDescription: string;
  qualityScore: number; // 0-100
  passed: boolean;      // 通过审核
  filterNotes: string[];
  rewrittenAt: string;
}

export interface PipelineReport {
  agent: '内容生产流水线';
  timestamp: string;
  processed: number;
  passed: number;
  rejected: number;
  quotaUsed: number;
  details: { id: string; title: string; passed: boolean; score: number }[];
}

// Sensitive word list (basic — Gemini handles semantic filtering)
const SENSITIVE_WORDS = ['赌博', '色情', '毒品', '枪支', '暴力恐怖'];

async function callGemini(prompt: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return '';

  try {
    const res = await fetch(`${GEMINI_API}?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 400, temperature: 0.8 },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return '';
    const data = await res.json() as any;
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } catch {
    return '';
  }
}

/** 专员一：洗稿改写 */
async function rewriteArticle(item: NewsItem): Promise<{ title: string; summary: string; content: string } | null> {
  const prompt = `你是中文新闻编辑。请改写以下世界杯新闻，要求：
1. 保持原意但变换句式结构
2. 使用不同的词汇表达相同意思
3. 避免与原文高度重复（规避谷歌SEO重复内容惩罚）
4. 保持专业新闻语调
5. 输出JSON格式：{"title":"新标题","summary":"150字摘要","content":"300字正文"}

原文标题：${item.title}
原文摘要：${item.summary}
原文内容：${item.content.replace(/<[^>]*>/g, '').slice(0, 500)}`;

  const result = await callGemini(prompt);
  if (!result) return null;

  try {
    const parsed = JSON.parse(result.replace(/```json|```/g, '').trim());
    return {
      title: parsed.title || item.title,
      summary: parsed.summary || item.summary,
      content: parsed.content || item.summary,
    };
  } catch {
    return { title: item.title, summary: item.summary, content: item.summary };
  }
}

/** 专员二：SEO 优化 */
async function optimizeSEO(item: { title: string; summary: string; content: string; category: string }): Promise<{ seoTitle: string; seoDescription: string; keywords: string[]; tags: string[] } | null> {
  const prompt = `你是Google SEO专家。为以下世界杯新闻生成SEO优化数据，输出JSON：
{"seoTitle":"含核心关键词的标题(≤60字)","seoDescription":"吸引点击的meta描述(≤160字)","keywords":["关键词1","关键词2","关键词3","关键词4","关键词5"],"tags":["标签1","标签2","标签3","标签4","标签5"]}

分类：${item.category}
标题：${item.title}
摘要：${item.summary}`;

  const result = await callGemini(prompt);
  if (!result) return null;

  try {
    const parsed = JSON.parse(result.replace(/```json|```/g, '').trim());
    return {
      seoTitle: parsed.seoTitle || item.title,
      seoDescription: parsed.seoDescription || item.summary.slice(0, 160),
      keywords: parsed.keywords || [],
      tags: parsed.tags || [],
    };
  } catch {
    return { seoTitle: item.title, seoDescription: item.summary.slice(0, 160), keywords: [], tags: [] };
  }
}

/** 专员三：内容审核 */
async function filterContent(item: { title: string; summary: string; content: string }): Promise<{ passed: boolean; notes: string[]; score: number }> {
  // Fast regex check first (free)
  const fastNotes: string[] = [];
  const text = `${item.title} ${item.summary} ${item.content}`;

  for (const word of SENSITIVE_WORDS) {
    if (text.includes(word)) fastNotes.push(`敏感词: ${word}`);
  }

  // Content quality checks
  if (item.title.length < 5) fastNotes.push('标题过短');
  if (item.title.length > 100) fastNotes.push('标题过长');
  if (item.summary.length < 20) fastNotes.push('摘要过短');
  if (text.includes('[') && text.includes(']') && text.includes('{')) fastNotes.push('疑似未处理的模板变量');

  // If no issues found, skip Gemini call
  if (fastNotes.length === 0) {
    return { passed: true, notes: [], score: 90 };
  }

  // Gemini semantic filter
  const prompt = `你是内容审核编辑。检查以下世界杯新闻是否有问题（敏感内容、语病、排版混乱），输出JSON：{"passed":true或false,"issues":["问题描述"],"score":0-100}

标题：${item.title}
摘要：${item.summary}`;

  const result = await callGemini(prompt);
  if (!result) return { passed: fastNotes.length < 3, notes: fastNotes, score: 70 };

  try {
    const parsed = JSON.parse(result.replace(/```json|```/g, '').trim());
    return {
      passed: parsed.passed !== false && fastNotes.length < 3,
      notes: [...fastNotes, ...(parsed.issues || [])],
      score: parsed.score || 75,
    };
  } catch {
    return { passed: fastNotes.length < 3, notes: fastNotes, score: 70 };
  }
}

/** 主流水线：处理一批文章 */
export async function runContentPipeline(articles: NewsItem[]): Promise<PipelineReport> {
  let processed = 0, passed = 0, rejected = 0, quotaUsed = 0;
  const details: PipelineReport['details'] = [];
  const topArticles = articles.slice(0, 20); // Process top 20 articles

  for (const item of topArticles) {
    // Skip already processed
    if (rewrittenCache.has(item.id)) {
      details.push({ id: item.id, title: item.title.slice(0, 40), passed: true, score: rewrittenCache.get(item.id)!.qualityScore });
      continue;
    }

    // Step 1: Rewrite (1 call)
    const rewritten = await rewriteArticle(item);
    quotaUsed++;
    if (!rewritten) { rejected++; details.push({ id: item.id, title: item.title.slice(0, 40), passed: false, score: 0 }); continue; }

    // Step 2: SEO optimize (1 call)
    const seo = await optimizeSEO({ ...rewritten, category: item.category });
    quotaUsed++;
    if (!seo) { rejected++; details.push({ id: item.id, title: item.title.slice(0, 40), passed: false, score: 0 }); continue; }

    // Step 3: Filter (0-1 call, only if regex flags issues)
    const filter = await filterContent(rewritten);
    if (!filter.passed) { quotaUsed++; rejected++; details.push({ id: item.id, title: item.title.slice(0, 40), passed: false, score: filter.score }); continue; }

    // All passed — store
    const final: RewrittenArticle = {
      originalId: item.id,
      title: rewritten.title,
      summary: rewritten.summary,
      content: rewritten.content,
      tags: seo.tags,
      keywords: seo.keywords,
      seoTitle: seo.seoTitle,
      seoDescription: seo.seoDescription,
      qualityScore: filter.score,
      passed: true,
      filterNotes: filter.notes,
      rewrittenAt: new Date().toISOString(),
    };

    rewrittenCache.set(item.id, final);
    passed++;
    processed++;

    details.push({ id: item.id, title: final.title.slice(0, 40), passed: true, score: filter.score });

    console.log(`[Pipeline] ✅ ${item.id.slice(0, 30)}... → ${final.title.slice(0, 30)}...`);
  }

  // Limit cache size
  if (rewrittenCache.size > 100) {
    const keys = [...rewrittenCache.keys()].slice(0, 20);
    keys.forEach(k => rewrittenCache.delete(k));
  }

  console.log(`[Pipeline] Done: ${processed} processed, ${passed} passed, ${rejected} rejected`);

  return {
    agent: '内容生产流水线',
    timestamp: new Date().toISOString(),
    processed,
    passed,
    rejected,
    quotaUsed,
    details,
  };
}

/** Get rewritten article if available */
export function getRewrittenArticle(id: string): RewrittenArticle | null {
  return rewrittenCache.get(id) || null;
}

/** Get all rewritten articles (for homepage) */
export function getRewrittenArticles(): RewrittenArticle[] {
  return [...rewrittenCache.values()]
    .filter(a => a.passed)
    .sort((a, b) => new Date(b.rewrittenAt).getTime() - new Date(a.rewrittenAt).getTime());
}
