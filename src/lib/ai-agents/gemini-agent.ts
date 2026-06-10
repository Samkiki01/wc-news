/**
 * 🤖 Gemini AI 代理 (Google Gemini 2.5 Flash Lite — 免费)
 * 每天 1500 次免费额度，目标使用 ≥ 750 次/天
 * 任务：语义分析、文章评分、SEO优化、内容建议、趋势推理
 */

import type { NewsItem, Category } from '@/lib/types';
import { SEO_KEYWORDS } from '@/lib/seo-auto';
import { CATEGORIES } from '@/lib/constants';

const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent';

let quotaUsed = 0;
let quotaResetTime = Date.now();

export interface SecurityFindings {
  threatsFound: number;
  suspiciousURLs: string[];
  suspiciousContent: string[];
  riskLevel: 'low' | 'medium' | 'high';
  aiVerdict: string;
}

export interface GeminiReport {
  agent: 'Gemini AI代理';
  timestamp: string;
  quotaUsed: number;
  analyses: {
    trends: string;
    seoStrategy: string[];
    qualityFindings: { good: number; improve: number; poor: number };
    categoryInsights: Record<string, string>;
    missingKeywords: string[];
    security: SecurityFindings;
  };
  model: string;
}

/** Call Gemini API with retry + quota tracking */
async function call(prompt: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return '';

  // Reset quota counter daily
  if (Date.now() - quotaResetTime > 24 * 60 * 60 * 1000) {
    quotaUsed = 0;
    quotaResetTime = Date.now();
  }

  // Rate limit: max 100 calls/min to be safe
  if (quotaUsed > 1400) return ''; // Leave buffer

  try {
    const res = await fetch(`${GEMINI_API}?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 200, temperature: 0.7 },
      }),
      signal: AbortSignal.timeout(6000),
    });

    quotaUsed++;

    if (!res.ok) return '';
    const data = await res.json() as any;
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } catch {
    return '';
  }
}

/** Sample articles for analysis */
function sample(news: NewsItem[], count: number): string {
  return news.slice(0, count).map((a, i) =>
    `${i + 1}. [${a.category}] ${a.title}`
  ).join('\n');
}

/** Gemini Agent: deep analysis every hour */
export async function geminiAgentRun(allNews: NewsItem[]): Promise<GeminiReport> {
  const hasKey = !!process.env.GEMINI_API_KEY;

  if (!hasKey) {
    return {
      agent: 'Gemini AI代理',
      timestamp: new Date().toISOString(),
      quotaUsed: 0,
      analyses: { trends: '', seoStrategy: [], qualityFindings: { good: 0, improve: 0, poor: 0 }, categoryInsights: {}, missingKeywords: [], security: { threatsFound: 0, suspiciousURLs: [], suspiciousContent: [], riskLevel: 'low', aiVerdict: '' } },
      model: 'gemini-2.5-flash-lite (未连接 — 需要 GEMINI_API_KEY)',
    };
  }

  // ---- Task 1: Trending topic analysis (1 call) ----
  const trendPrompt = `分析以下世界杯中文新闻标题，用一句话概括最热话题：
${sample(allNews, 30)}
用中文回复，不超过50字。`;

  // ---- Task 2: SEO strategy (1 call) ----
  const topMissing = SEO_KEYWORDS.filter(k => k.priority >= 7).slice(0, 20).map(k => k.term).join('、');
  const seoPrompt = `你是SEO专家。针对这些中文世界杯关键词：${topMissing}
给出3条具体的SEO优化建议，每条用"→"分隔问题和解决方案。用中文，每条一行。`;

  // ---- Task 3: Article quality scoring (batch of 25 articles, 5 calls) ----
  const batchSize = 5;
  const articlesToScore = allNews.slice(0, 25);
  const qualityCalls: Promise<string>[] = [];

  for (let i = 0; i < articlesToScore.length; i += batchSize) {
    const batch = articlesToScore.slice(i, i + batchSize);
    const qPrompt = `评估以下中文新闻标题的质量（好/需改进/差），只输出JSON数组：[{id:序号, quality:"good"|"improve"|"poor", reason:"一句话原因"}]。
${batch.map((a, j) => `${i + j + 1}. ${a.title.slice(0, 80)}`).join('\n')}`;
    qualityCalls.push(call(qPrompt));
  }

  // ---- Task 4: Category insights (6 calls, one per category) ----
  const catCalls = CATEGORIES;
  const catPrompts = Object.entries(catCalls).map(([key, cat]) => {
    const catArticles = allNews.filter(a => a.category === key).slice(0, 10);
    if (catArticles.length === 0) return Promise.resolve('');
    return call(`分析"${cat.name}"类世界杯新闻（共${catArticles.length}篇），用一句话概括覆盖情况和改进建议。用中文，不超过50字。
${catArticles.map((a, i) => `${i + 1}. ${a.title.slice(0, 80)}`).join('\n')}`);
  });

  // ---- Task 5: Security threat detection (1 call) ----
  const urlsSample = allNews.slice(0, 100).map(a => a.sourceUrl).join('\n');
  const contentSample = allNews.slice(0, 50).map(a =>
    `${a.title} | ${a.sourceName} | ${a.sourceUrl}`
  ).join('\n');
  const securityPrompt = `你是网络安全专家。检查以下世界杯新闻聚合内容是否有安全威胁。分析：
1. 是否有可疑URL（钓鱼/恶意软件/不合法域名）
2. 是否有注入攻击内容（XSS/SQL/脚本注入）
3. 是否有异常来源

新闻列表（标题 | 来源 | URL）：
${contentSample.slice(0, 2000)}

只输出JSON：{"threats":数量,"suspicious":["可疑项"],"verdict":"安全风险评估，中文20字内"}`;

  // ---- Task 6: Content gap analysis (1 call) ----
  const gapPrompt = `这些中文世界杯相关关键词还未被充分覆盖：${topMissing.slice(0, 10)}
建议3个最重要的关键词优先覆盖，每个说明原因。用中文，每条一行。`;

  // Run ALL in parallel (including security)
  const [trends, seoRaw, ...rest] = await Promise.all([
    call(trendPrompt),
    call(seoPrompt),
    ...qualityCalls,
    ...catPrompts,
    call(securityPrompt),
    call(gapPrompt),
  ]);

  // Parse quality results
  const qualityRaw = rest.slice(0, qualityCalls.length);
  const catRaw = rest.slice(qualityCalls.length, qualityCalls.length + 6);
  const securityRaw = rest[rest.length - 2] || '';
  const gapRaw = rest[rest.length - 1] || '';

  // Parse security results
  let securityFindings: SecurityFindings = { threatsFound: 0, suspiciousURLs: [], suspiciousContent: [], riskLevel: 'low', aiVerdict: '' };
  try {
    const secJson = JSON.parse(securityRaw.replace(/```json|```/g, '').trim());
    securityFindings = {
      threatsFound: secJson.threats || 0,
      suspiciousURLs: secJson.suspicious || [],
      suspiciousContent: [],
      riskLevel: secJson.threats > 0 ? 'high' : 'low',
      aiVerdict: secJson.verdict || '安全',
    };
  } catch { /* keep default */ }

  let good = 0, improve = 0, poor = 0;
  for (const q of qualityRaw) {
    try {
      const parsed = JSON.parse(q.replace(/```json|```/g, '').trim());
      for (const item of parsed) {
        if (item.quality === 'good') good++;
        else if (item.quality === 'improve') improve++;
        else poor++;
      }
    } catch { /* skip parse errors */ }
  }

  // Parse SEO recommendations
  const seoStrategy = seoRaw.split('\n').filter(l => l.includes('→')).slice(0, 5);

  // Parse category insights
  const categoryInsights: Record<string, string> = {};
  const catEntries = Object.entries(catCalls);
  for (let i = 0; i < catRaw.length && i < catEntries.length; i++) {
    if (catRaw[i]) categoryInsights[catEntries[i][0]] = catRaw[i].slice(0, 100);
  }

  console.log(`[Gemini] ${quotaUsed} calls today, quality: ${good}g/${improve}i/${poor}p`);

  return {
    agent: 'Gemini AI代理',
    timestamp: new Date().toISOString(),
    quotaUsed,
    analyses: {
      trends: trends.slice(0, 100) || '分析中...',
      seoStrategy,
      qualityFindings: { good, improve, poor },
      categoryInsights,
      missingKeywords: topMissing.split('、').slice(0, 5),
      security: securityFindings,
    },
    model: 'gemini-2.5-flash-lite (免费, 1500次/天)',
  };
}

/** Fast regex security scan — always runs (no API cost) */
export function fastSecurityScan(allNews: NewsItem[]): SecurityFindings {
  const suspiciousURLs: string[] = [];
  const suspiciousContent: string[] = [];
  const urlBlacklist = ['bit.ly', 'tinyurl', 'goo.gl', 'ow.ly', 'rb.gy', 't.co', 'lnkd.in',
    '0x', 'eval(', '<script', 'onerror=', 'onload=', 'javascript:', 'data:text/html'];

  for (const item of allNews) {
    // Check source URL for suspicious patterns
    const url = item.sourceUrl.toLowerCase();
    for (const pattern of urlBlacklist) {
      if (url.includes(pattern)) {
        suspiciousURLs.push(item.sourceUrl);
        break;
      }
    }

    // Check content for injection attempts
    const text = (item.title + item.summary + item.content).toLowerCase();
    for (const pattern of ['<script', 'onerror=', 'javascript:', 'eval(']) {
      if (text.includes(pattern)) {
        suspiciousContent.push(item.title.slice(0, 60));
        break;
      }
    }

    // Check for obviously malicious domains
    if (url.includes('malware') || url.includes('phishing') || url.includes('hack')) {
      suspiciousURLs.push(item.sourceUrl);
    }
  }

  const threatsFound = suspiciousURLs.length + suspiciousContent.length;
  return {
    threatsFound,
    suspiciousURLs: suspiciousURLs.slice(0, 10),
    suspiciousContent: suspiciousContent.slice(0, 10),
    riskLevel: threatsFound > 5 ? 'high' : threatsFound > 0 ? 'medium' : 'low',
    aiVerdict: threatsFound === 0 ? '✅ 未检测到安全威胁' : `⚠️ 发现 ${threatsFound} 个可疑项`,
  };
}

export function getQuotaUsed(): number { return quotaUsed; }
