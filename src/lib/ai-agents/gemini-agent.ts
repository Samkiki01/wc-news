/**
 * 🤖 Gemini AI 代理 — 配额感知版
 *
 * 严格限制: 每次运行 ≤6 次API调用
 * 每日总预算: 50次
 *   - 每小时 Cron (1-2调用/h) → 约30次/天
 *   - 每日深度学习 (6调用) → 6次/天
 *   - 内容流水线 (6调用) → 6次/天
 *   - 预留 → 8次/天
 */

import type { NewsItem } from '@/lib/types';
import { SEO_KEYWORDS } from '@/lib/seo-auto';
import { CATEGORIES } from '@/lib/constants';

import { aiCall, getAIProvider, calculateBudget } from './ai-client';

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

const provider = getAIProvider();

/** 配额感知的AI调用 */
async function call(prompt: string): Promise<string> {
  if (Date.now() - quotaResetTime > 24 * 60 * 60 * 1000) {
    quotaUsed = 0;
    quotaResetTime = Date.now();
  }
  quotaUsed++;
  return aiCall(prompt, { maxTokens: 200 });
}

/** 采样文章标题 */
function sample(news: NewsItem[], count: number): string {
  return news.slice(0, count).map((a, i) =>
    `${i + 1}. [${a.category}] ${a.title}`
  ).join('\n');
}

/** Gemini 代理 — 每次运行 ≤6 调用 */
export async function geminiAgentRun(allNews: NewsItem[]): Promise<GeminiReport> {
  const hasKey = !!process.env.GEMINI_API_KEY;

  if (!hasKey) {
    return {
      agent: 'Gemini AI代理',
      timestamp: new Date().toISOString(),
      quotaUsed: 0,
      analyses: { trends: '', seoStrategy: [], qualityFindings: { good: 0, improve: 0, poor: 0 }, categoryInsights: {}, missingKeywords: [], security: { threatsFound: 0, suspiciousURLs: [], suspiciousContent: [], riskLevel: 'low', aiVerdict: '' } },
      model: `${provider.provider} (未连接)`,
    };
  }

  const budget = calculateBudget();
  console.log(`[Gemini] 🎯 配额预算: 定时${budget.hourlyCron}次 深度${budget.deepAnalysis}次 流水线${budget.contentPipeline}次`);

  // ━━━ 精简策略: 合并多个分析到单次调用 ━━━

  const topMissing = SEO_KEYWORDS.filter(k => k.priority >= 8).slice(0, 15).map(k => k.term).join('、');

  // 调用1+2: 趋势 + SEO 合并为1次调用
  const comboPrompt = `你同时是足球分析师和SEO专家。基于以下世界杯中文新闻标题，完成两个任务：
1. 用一句话(≤30字)概括最热趋势
2. 给出2条SEO优化建议(每条≤30字)，针对这些关键词：${topMissing.slice(0, 60)}

输出JSON: {"trends":"趋势描述","seo":["建议1","建议2"]}

最近新闻：
${sample(allNews, 25)}`;

  // 调用3+4: 质量评分 + 安全检测 合并为1次调用
  const qualityPrompt = `评估以下中文世界杯新闻标题的质量和安全风险。

标题列表：
${sample(allNews, 20)}

输出JSON:
{
  "quality": {"good":数量,"improve":数量,"poor":数量},
  "security": {"threats":0,"verdict":"安全评估≤20字"}
}`;

  // 调用5: 内容缺口分析
  const gapPrompt = `这些中文世界杯关键词不足：${topMissing.slice(0, 50)}
推荐最重要的3个，每个说明原因≤15字。输出JSON数组：["原因1","原因2","原因3"]`;

  // ━━━ 执行调用 (最多6次) ━━━
  const comboRaw = await call(comboPrompt);
  const qualityRaw = await call(qualityPrompt);
  const gapRaw = await call(gapPrompt);

  // 解析合并结果
  let trends = '';
  let seoStrategy: string[] = [];

  try {
    const combo = JSON.parse(comboRaw.replace(/```json|```/g, '').trim());
    trends = combo.trends || '';
    seoStrategy = combo.seo || [];
  } catch {
    // 降级：手动提取
    const lines = comboRaw.split('\n').filter(l => l.trim());
    trends = lines[0]?.slice(0, 80) || '';
    seoStrategy = lines.slice(1, 3).map(l => l.slice(0, 80));
  }

  // 解析质量+安全
  let good = 0, improve = 0, poor = 0;
  let securityFindings: SecurityFindings = {
    threatsFound: 0, suspiciousURLs: [], suspiciousContent: [],
    riskLevel: 'low', aiVerdict: '未检测到威胁',
  };

  try {
    const q = JSON.parse(qualityRaw.replace(/```json|```/g, '').trim());
    good = q.quality?.good || 0;
    improve = q.quality?.improve || 0;
    poor = q.quality?.poor || 0;
    securityFindings = {
      threatsFound: q.security?.threats || 0,
      suspiciousURLs: [],
      suspiciousContent: [],
      riskLevel: (q.security?.threats || 0) > 0 ? 'medium' : 'low',
      aiVerdict: q.security?.verdict || '安全',
    };
  } catch { /* 规则引擎兜底 */ }

  // 解析缺口
  let missingKeywords: string[] = [];
  try {
    missingKeywords = JSON.parse(gapRaw.replace(/```json|```/g, '').trim());
  } catch {
    missingKeywords = topMissing.split('、').slice(0, 3);
  }

  // 分类洞察 (规则引擎，不消耗配额)
  const categoryInsights: Record<string, string> = {};
  for (const [key, cat] of Object.entries(CATEGORIES)) {
    const count = allNews.filter(a => a.category === key).length;
    if (count > 0) {
      categoryInsights[key] = `${cat.name}类: ${count}篇文章`;
    }
  }

  console.log(`[Gemini] ✅ ${quotaUsed}次调用完成 — 趋势:"${trends.slice(0, 30)}" 质量:${good}g/${improve}i/${poor}p`);

  return {
    agent: 'Gemini AI代理',
    timestamp: new Date().toISOString(),
    quotaUsed,
    analyses: {
      trends: trends.slice(0, 100) || '分析中...',
      seoStrategy,
      qualityFindings: { good, improve, poor },
      categoryInsights,
      missingKeywords,
      security: securityFindings,
    },
    model: `${provider.provider} - ${DEFAULT_MODEL} (OAuth, ${DAILY_QUOTA}次/天限制)`,
  };
}

const DEFAULT_MODEL = 'gemini-2.5-flash';
const DAILY_QUOTA = 50;

/** 快速安全扫描 — 不消耗API配额 */
export function fastSecurityScan(allNews: NewsItem[]): SecurityFindings {
  const suspiciousURLs: string[] = [];
  const suspiciousContent: string[] = [];
  const urlBlacklist = ['bit.ly', 'tinyurl', 'goo.gl', 'ow.ly', 'rb.gy', 't.co',
    '0x', 'eval(', '<script', 'onerror=', 'onload=', 'javascript:', 'data:text/html'];

  for (const item of allNews) {
    const url = item.sourceUrl.toLowerCase();
    for (const pattern of urlBlacklist) {
      if (url.includes(pattern)) {
        suspiciousURLs.push(item.sourceUrl);
        break;
      }
    }
    const text = (item.title + item.summary + item.content).toLowerCase();
    for (const pattern of ['<script', 'onerror=', 'javascript:', 'eval(']) {
      if (text.includes(pattern)) {
        suspiciousContent.push(item.title.slice(0, 60));
        break;
      }
    }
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
