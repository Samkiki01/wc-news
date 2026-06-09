/**
 * SEO 自动化引擎
 * - 中文世界杯关键词数据库
 * - 动态关键词趋势分析
 * - 自动元标签优化
 * - 内链自动化
 * - SEO 健康评分
 * - 定时优化任务（Cron 触发）
 */

import type { NewsItem, Category } from './types';
import { getAllNews } from './news';

// ============================================================
// 中文世界杯关键词数据库
// ============================================================

export interface SEOKeyword {
  term: string;           // 关键词
  pinyin: string;         // 拼音（用于 slug 生成）
  category: Category;     // 对应分类
  priority: number;       // 1-10 优先级（10最高）
  searchVolume: 'high' | 'medium' | 'low'; // 预估搜索量
  intent: 'news' | 'info' | 'schedule' | 'team' | 'player';
  relatedTerms: string[]; // 相关词
}

// 核心关键词库（足球世界杯相关，全中文）
export const SEO_KEYWORD_DATABASE: SEOKeyword[] = [
  // === 高优先级核心词 ===
  { term: '世界杯', pinyin: 'shijiebei', category: 'match', priority: 10, searchVolume: 'high', intent: 'news', relatedTerms: ['2026世界杯', 'FIFA世界杯', '世界杯赛程', '世界杯新闻'] },
  { term: '2026世界杯', pinyin: '2026shijiebei', category: 'match', priority: 10, searchVolume: 'high', intent: 'news', relatedTerms: ['世界杯2026', '2026年世界杯', '美加墨世界杯'] },
  { term: '世界杯赛程', pinyin: 'shijiebei-saicheng', category: 'match', priority: 9, searchVolume: 'high', intent: 'schedule', relatedTerms: ['世界杯赛程表', '世界杯比赛时间', '世界杯对阵'] },
  { term: '世界杯直播', pinyin: 'shijiebei-zhibo', category: 'match', priority: 9, searchVolume: 'high', intent: 'info', relatedTerms: ['世界杯在线直播', '世界杯免费直播', '世界杯视频'] },
  { term: '世界杯比分', pinyin: 'shijiebei-bifen', category: 'match', priority: 9, searchVolume: 'high', intent: 'info', relatedTerms: ['世界杯最新比分', '世界杯结果', '世界杯战报'] },

  // === 球队相关 ===
  { term: '世界杯球队', pinyin: 'shijiebei-qiudui', category: 'team', priority: 8, searchVolume: 'high', intent: 'team', relatedTerms: ['世界杯国家队', '世界杯参赛队', '48支球队'] },
  { term: '阿根廷国家队', pinyin: 'agenting-guojia', category: 'team', priority: 8, searchVolume: 'high', intent: 'team', relatedTerms: ['阿根廷队', '梅西', '阿根廷世界杯'] },
  { term: '巴西国家队', pinyin: 'baxi-guojia', category: 'team', priority: 8, searchVolume: 'high', intent: 'team', relatedTerms: ['巴西队', '巴西世界杯', '桑巴军团'] },
  { term: '法国国家队', pinyin: 'faguo-guojia', category: 'team', priority: 8, searchVolume: 'high', intent: 'team', relatedTerms: ['法国队', '姆巴佩', '法国世界杯'] },
  { term: '英格兰国家队', pinyin: 'yinggelan-guojia', category: 'team', priority: 7, searchVolume: 'high', intent: 'team', relatedTerms: ['英格兰队', '三狮军团', '英格兰世界杯'] },
  { term: '德国国家队', pinyin: 'deguo-guojia', category: 'team', priority: 7, searchVolume: 'high', intent: 'team', relatedTerms: ['德国队', '德国战车', '德国世界杯'] },
  { term: '西班牙国家队', pinyin: 'xibanya-guojia', category: 'team', priority: 7, searchVolume: 'medium', intent: 'team', relatedTerms: ['西班牙队', '斗牛士', '西班牙世界杯'] },
  { term: '葡萄牙国家队', pinyin: 'putaoya-guojia', category: 'team', priority: 7, searchVolume: 'medium', intent: 'team', relatedTerms: ['葡萄牙队', 'C罗', '葡萄牙世界杯'] },
  { term: '中国国家队', pinyin: 'zhongguo-guojia', category: 'team', priority: 8, searchVolume: 'high', intent: 'team', relatedTerms: ['中国队', '国足', '中国足球'] },
  { term: '日本国家队', pinyin: 'riben-guojia', category: 'team', priority: 7, searchVolume: 'medium', intent: 'team', relatedTerms: ['日本队', '蓝武士', '日本世界杯'] },
  { term: '韩国国家队', pinyin: 'hanguo-guojia', category: 'team', priority: 7, searchVolume: 'medium', intent: 'team', relatedTerms: ['韩国队', '太极虎', '韩国世界杯'] },

  // === 球星相关 ===
  { term: '梅西', pinyin: 'meixi', category: 'player', priority: 10, searchVolume: 'high', intent: 'player', relatedTerms: ['梅西进球', '梅西世界杯', '梅西最新消息', 'Lionel Messi'] },
  { term: 'C罗', pinyin: 'cluo', category: 'player', priority: 10, searchVolume: 'high', intent: 'player', relatedTerms: ['C罗进球', 'C罗世界杯', 'C罗最新消息', 'Cristiano Ronaldo'] },
  { term: '姆巴佩', pinyin: 'mubapei', category: 'player', priority: 9, searchVolume: 'high', intent: 'player', relatedTerms: ['姆巴佩进球', '姆巴佩转会', 'Mbappe'] },
  { term: '内马尔', pinyin: 'neimaer', category: 'player', priority: 8, searchVolume: 'high', intent: 'player', relatedTerms: ['内马尔进球', '内马尔伤病', 'Neymar'] },
  { term: '哈兰德', pinyin: 'halande', category: 'player', priority: 8, searchVolume: 'high', intent: 'player', relatedTerms: ['哈兰德进球', 'Haaland'] },
  { term: '维尼修斯', pinyin: 'weinixiusi', category: 'player', priority: 7, searchVolume: 'medium', intent: 'player', relatedTerms: ['维尼修斯进球', 'Vinicius'] },
  { term: '贝林厄姆', pinyin: 'beilingemu', category: 'player', priority: 7, searchVolume: 'medium', intent: 'player', relatedTerms: ['贝林厄姆进球', 'Bellingham'] },

  // === 赛事分析 ===
  { term: '世界杯预测', pinyin: 'shijiebei-yuce', category: 'analysis', priority: 8, searchVolume: 'high', intent: 'info', relatedTerms: ['世界杯冠军预测', '世界杯赔率', '世界杯前瞻'] },
  { term: '世界杯分析', pinyin: 'shijiebei-fenxi', category: 'analysis', priority: 7, searchVolume: 'medium', intent: 'info', relatedTerms: ['世界杯战术分析', '世界杯深度分析', '世界杯评论'] },
  { term: '世界杯赔率', pinyin: 'shijiebei-peilv', category: 'analysis', priority: 7, searchVolume: 'medium', intent: 'info', relatedTerms: ['世界杯夺冠赔率', '世界杯盘口'] },

  // === 赛事信息 ===
  { term: '世界杯开幕式', pinyin: 'shijiebei-kaimushi', category: 'highlight', priority: 9, searchVolume: 'high', intent: 'info', relatedTerms: ['世界杯开幕', '世界杯揭幕战'] },
  { term: '世界杯决赛', pinyin: 'shijiebei-juesai', category: 'match', priority: 9, searchVolume: 'high', intent: 'info', relatedTerms: ['世界杯冠军', '世界杯决赛时间'] },
  { term: '世界杯场馆', pinyin: 'shijiebei-changguan', category: 'off-field', priority: 6, searchVolume: 'medium', intent: 'info', relatedTerms: ['世界杯球场', '世界杯举办城市'] },

  // === 长尾关键词 ===
  { term: '世界杯新闻中文', pinyin: 'shijiebei-xinwen-zhongwen', category: 'match', priority: 7, searchVolume: 'medium', intent: 'news', relatedTerms: ['世界杯中文新闻', '世界杯最新消息中文'] },
  { term: '世界杯精彩集锦', pinyin: 'shijiebei-jingcai-jijin', category: 'highlight', priority: 7, searchVolume: 'medium', intent: 'info', relatedTerms: ['世界杯十佳球', '世界杯精彩瞬间'] },
  { term: '世界杯射手榜', pinyin: 'shijiebei-sheshoubang', category: 'player', priority: 8, searchVolume: 'high', intent: 'info', relatedTerms: ['世界杯金靴', '世界杯进球排名'] },
  { term: '世界杯积分榜', pinyin: 'shijiebei-jifenbang', category: 'match', priority: 8, searchVolume: 'high', intent: 'info', relatedTerms: ['世界杯小组赛积分', '世界杯排名'] },
  { term: '世界杯淘汰赛', pinyin: 'shijiebei-taotaisai', category: 'match', priority: 7, searchVolume: 'medium', intent: 'schedule', relatedTerms: ['世界杯八强', '世界杯半决赛', '世界杯四强'] },
  { term: '世界杯转会', pinyin: 'shijiebei-zhuanhui', category: 'off-field', priority: 6, searchVolume: 'medium', intent: 'news', relatedTerms: ['世界杯转会新闻', '球员转会'] },
  { term: '世界杯门票', pinyin: 'shijiebei-menpiao', category: 'off-field', priority: 7, searchVolume: 'medium', intent: 'info', relatedTerms: ['世界杯购票', '世界杯票价'] },
  { term: '世界杯历史', pinyin: 'shijiebei-lishi', category: 'analysis', priority: 5, searchVolume: 'medium', intent: 'info', relatedTerms: ['世界杯历届冠军', '世界杯纪录'] },
];

// ============================================================
// SEO 自动化引擎
// ============================================================

export interface SEOMetrics {
  keywordCoverage: number;      // 关键词覆盖率 (%)
  keywordDensity: Record<string, number>; // 各关键词出现次数
  missingKeywords: string[];    // 未覆盖的高优先级关键词
  topKeywords: { term: string; count: number }[]; // 出现最多的关键词
  internalLinks: number;        // 内链数量
  structuredDataCount: number;  // 结构化数据页面数
  metaOptimizedCount: number;   // 已优化 meta 页面数
  sitemapSize: number;          // sitemap 条目数
  healthScore: number;          // SEO 健康分 (0-100)
  recommendations: string[];    // 优化建议
}

/** 分析当前网站的 SEO 指标 */
export async function analyzeSEO(): Promise<SEOMetrics> {
  const allNews = await getAllNews();
  const allContent = allNews.map((a) => `${a.title} ${a.summary} ${a.content} ${a.tags.join(' ')}`).join(' ').toLowerCase();

  // 关键词覆盖率
  const keywordDensity: Record<string, number> = {};
  const missingKeywords: string[] = [];

  for (const kw of SEO_KEYWORD_DATABASE) {
    const regex = new RegExp(kw.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const matches = allContent.match(regex);
    const count = matches ? matches.length : 0;
    keywordDensity[kw.term] = count;

    if (count === 0 && kw.priority >= 8) {
      missingKeywords.push(kw.term);
    }
  }

  const keywordCoverage = Math.round(
    (SEO_KEYWORD_DATABASE.filter((k) => keywordDensity[k.term] > 0).length / SEO_KEYWORD_DATABASE.length) * 100
  );

  // 内链数估算
  const internalLinkRegex = /href="\/news\//gi;
  const internalLinks = (allContent.match(internalLinkRegex) || []).length;

  // SEO 健康分
  const score = calculateHealthScore({
    articleCount: allNews.length,
    keywordCoverage,
    missingKeywordCount: missingKeywords.length,
    internalLinks,
  });

  const recommendations = generateRecommendations({
    keywordCoverage,
    missingKeywords,
    articleCount: allNews.length,
    internalLinks,
  });

  return {
    keywordCoverage,
    keywordDensity,
    missingKeywords,
    topKeywords: Object.entries(keywordDensity)
      .filter(([, c]) => c > 0)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 20)
      .map(([term, count]) => ({ term, count })),
    internalLinks,
    structuredDataCount: allNews.length, // Each article has JSON-LD
    metaOptimizedCount: allNews.length,
    sitemapSize: allNews.length + 8,
    healthScore: score,
    recommendations,
  };
}

function calculateHealthScore(input: {
  articleCount: number;
  keywordCoverage: number;
  missingKeywordCount: number;
  internalLinks: number;
}): number {
  let score = 70; // Base score

  if (input.articleCount > 100) score += 15;
  else if (input.articleCount > 50) score += 10;
  else if (input.articleCount > 20) score += 5;

  if (input.keywordCoverage > 80) score += 10;
  else if (input.keywordCoverage > 50) score += 5;

  if (input.missingKeywordCount < 5) score += 5;

  if (input.internalLinks > 200) score += 5;

  return Math.min(100, score);
}

function generateRecommendations(input: {
  keywordCoverage: number;
  missingKeywords: string[];
  articleCount: number;
  internalLinks: number;
}): string[] {
  const recs: string[] = [];

  if (input.keywordCoverage < 50) {
    recs.push(`关键词覆盖率仅${input.keywordCoverage}%，建议增加以下高优先级关键词的文章：${input.missingKeywords.slice(0, 5).join('、')}`);
  }

  if (input.articleCount < 50) {
    recs.push('文章数量偏低（<50篇），建议增加中文内容以提升搜索引擎收录');
  }

  if (input.missingKeywords.length > 5) {
    recs.push(`${input.missingKeywords.length}个高优先级关键词未被覆盖，建议针对性地优化页面内容`);
  }

  if (input.internalLinks < 100) {
    recs.push('内链数量不足，建议增加相关新闻之间的交叉链接');
  }

  if (recs.length === 0) {
    recs.push('SEO 状态良好，继续保持内容更新频率');
  }

  return recs;
}

/** 根据关键词趋势动态优化 meta */
export function optimizeMetaForKeywords(
  title: string,
  summary: string,
  category: Category,
): { optimizedTitle: string; optimizedDescription: string; targetKeywords: string[] } {
  // 找到匹配的关键词
  const matchedKeywords = SEO_KEYWORD_DATABASE.filter(
    (kw) =>
      title.includes(kw.term) ||
      summary.includes(kw.term) ||
      kw.relatedTerms.some((rt) => title.includes(rt) || summary.includes(rt))
  ).sort((a, b) => b.priority - a.priority);

  const targetKeywords = matchedKeywords.slice(0, 5).map((k) => k.term);

  // 优化标题：确保包含最重要的关键词
  let optimizedTitle = title;
  if (targetKeywords.length > 0 && !title.includes(targetKeywords[0])) {
    optimizedTitle = `${targetKeywords[0]} - ${title}`;
  }

  // 优化描述：自然地嵌入关键词
  let optimizedDescription = summary;
  if (targetKeywords.length > 0 && optimizedDescription.length < 100) {
    optimizedDescription = `${summary}。关注${targetKeywords.slice(0, 3).join('、')}等最新世界杯足球新闻。`;
  }

  return { optimizedTitle, optimizedDescription, targetKeywords };
}

/** 获取本周热门关键词（基于文章频率） */
export async function getTrendingKeywords(): Promise<{ term: string; count: number }[]> {
  const allNews = await getAllNews();
  const keywordCounts = new Map<string, number>();

  for (const article of allNews) {
    const text = `${article.title} ${article.summary} ${article.tags.join(' ')}`.toLowerCase();
    for (const kw of SEO_KEYWORD_DATABASE) {
      if (text.includes(kw.term)) {
        keywordCounts.set(kw.term, (keywordCounts.get(kw.term) || 0) + 1);
      }
    }
  }

  return Array.from(keywordCounts.entries())
    .map(([term, count]) => ({ term, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);
}

/** 获取 SEO 关键词优先级建议（基于搜索量和覆盖率差距） */
export function getKeywordGapAnalysis(coverage: Record<string, number>): {
  highPriority: SEOKeyword[];
  mediumPriority: SEOKeyword[];
} {
  const highPriority = SEO_KEYWORD_DATABASE.filter(
    (kw) => kw.priority >= 8 && coverage[kw.term] === 0
  );
  const mediumPriority = SEO_KEYWORD_DATABASE.filter(
    (kw) => kw.priority >= 6 && kw.priority < 8 && coverage[kw.term] === 0
  );
  return { highPriority, mediumPriority };
}

/** 为未覆盖的高优先级关键词生成定向 RSS URL */
export function generateTargetedRSSUrls(missingKeywords: string[]): string[] {
  return missingKeywords
    .slice(0, 10) // Top 10 most important missing keywords
    .map((kw) => {
      const encoded = encodeURIComponent(`${kw} 世界杯`);
      return `https://news.google.com/rss/search?q=${encoded}&hl=zh-CN&gl=CN&ceid=CN:zh-hans`;
    });
}

/** 确保关键词覆盖率 — 返回需要追加的 RSS URL */
export function getKeywordCoverageRSSUrls(): string[] {
  const highPriorityMissing = SEO_KEYWORD_DATABASE.filter((kw) => kw.priority >= 9)
    .map((kw) => kw.term);
  return generateTargetedRSSUrls(highPriorityMissing);
}

/** 生成所有高优先级关键词的搜索友好 slug */
export function getSEOSlugs(): string[] {
  return SEO_KEYWORD_DATABASE
    .filter((kw) => kw.priority >= 8)
    .map((kw) => kw.pinyin);
}

/** 获取关键词相关的建议标题模板（用于文章生成提示） */
export function getKeywordContentSuggestions(missingKeywords: string[]): string[] {
  const templates = [
    (kw: string) => `${kw}最新消息 - 2026世界杯专题报道`,
    (kw: string) => `2026世界杯${kw}相关新闻汇总`,
    (kw: string) => `关于${kw}你需要知道的一切 - 世界杯特辑`,
    (kw: string) => `世界杯${kw}深度分析`,
    (kw: string) => `${kw}在2026世界杯的表现`,
  ];

  return missingKeywords.slice(0, 5).flatMap((kw) =>
    templates.map((t) => t(kw))
  );
}
