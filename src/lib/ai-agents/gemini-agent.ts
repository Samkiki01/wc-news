/**
 * 🤖 Gemini AI 代理
 * 免费大模型：Google Gemini API (1500次/天)
 * 负责语义理解、智能分析、策略优化
 */

import type { NewsItem } from '@/lib/types';
import { SEO_KEYWORDS } from '@/lib/seo-auto';

const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent';

export interface GeminiReport {
  agent: 'Gemini AI代理';
  timestamp: string;
  semanticAnalysis: {
    topTrend: string;
    sentimentSummary: string;
    contentGaps: string[];
  };
  seoRecommendations: string[];
  contentSuggestions: string[];
  model: string;
}

/** Call Gemini API */
async function askGemini(prompt: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return '';

  try {
    const res = await fetch(`${GEMINI_API}?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 300, temperature: 0.7 },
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

/** Build article sample text for Gemini analysis */
function buildSample(allNews: NewsItem[]): string {
  const top = allNews.slice(0, 30);
  return top.map(a => `[${a.category}] ${a.title} | ${a.summary.slice(0, 80)}`).join('\n');
}

/** Gemini Agent: semantic analysis */
export async function geminiAgentRun(allNews: NewsItem[]): Promise<GeminiReport> {
  const hasKey = !!process.env.GEMINI_API_KEY;

  if (!hasKey) {
    return {
      agent: 'Gemini AI代理',
      timestamp: new Date().toISOString(),
      semanticAnalysis: { topTrend: 'N/A', sentimentSummary: '需要配置 GEMINI_API_KEY', contentGaps: [] },
      seoRecommendations: [],
      contentSuggestions: [],
      model: 'gemini-2.5-flash-lite (未连接)',
    };
  }

  const sample = buildSample(allNews);
  const missingKw = SEO_KEYWORDS.filter(k => k.priority >= 7).map(k => k.term);
  const topKw = missingKw.slice(0, 15).join('、');

  // 1. Semantic trend analysis
  const trendPrompt = `你是世界杯足球新闻SEO专家。分析以下30条新闻标题（中文），用2-3句话总结：1)当前最热话题 2)整体情绪 3)内容缺口。

新闻：
${sample}

关键词优先级：${topKw}

用中文回复，简洁。`;

  // 2. SEO strategy recommendation
  const seoPrompt = `你是世界杯SEO策略专家。基于以下中文关键词，给出3条具体的SEO优化建议（每条一行，用"→"分隔问题和建议）：

关键词：${topKw}

要求：每条建议要具体可执行，针对中文搜索优化。用中文回复。`;

  // Run both prompts in parallel
  const [trendResult, seoResult] = await Promise.all([
    askGemini(trendPrompt),
    askGemini(seoPrompt),
  ]);

  // Parse results
  const seoRecs = seoResult
    .split('\n')
    .filter(line => line.trim().length > 5)
    .slice(0, 5);

  const gaps = SEO_KEYWORDS
    .filter(k => k.priority >= 8)
    .slice(0, 5)
    .map(k => k.term);

  return {
    agent: 'Gemini AI代理',
    timestamp: new Date().toISOString(),
    semanticAnalysis: {
      topTrend: trendResult.slice(0, 200) || '分析中...',
      sentimentSummary: trendResult.slice(200, 400) || '',
      contentGaps: gaps,
    },
    seoRecommendations: seoRecs.length > 0 ? seoRecs : ['继续增加中文关键词覆盖'],
    contentSuggestions: [
      `围绕"${gaps[0] || '世界杯'}最新消息"创建专题内容`,
      `增加${gaps[1] || '球队'}相关的深度分析文章`,
    ],
    model: 'gemini-2.5-flash-lite (免费)',
  };
}

/** Check if Gemini is configured */
export function isGeminiConfigured(): boolean {
  return !!process.env.GEMINI_API_KEY;
}
