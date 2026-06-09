import fs from 'fs';
import path from 'path';
import type { NewsItem, Category } from './types';

const DATA_DIR = path.join(process.cwd(), 'data', 'news');

// Chinese domestic news RSS feeds — gl=CN pulls from Chinese news sources
// Base feeds (broad coverage of World Cup football news in Chinese)
const BASE_RSS_URLS = [
  // Core World Cup terms (Chinese domestic sources: gl=CN, ceid=CN)
  'https://news.google.com/rss/search?q=世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=2026世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=足球世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=FIFA世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  // Match/schedule terms
  'https://news.google.com/rss/search?q=世界杯赛程&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯比分&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯揭幕战&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
];

// High-priority keyword feeds (ensure coverage of top SEO keywords)
const KEYWORD_RSS_URLS = [
  // Star players (priority 10 keywords)
  'https://news.google.com/rss/search?q=梅西+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=C罗+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=姆巴佩+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=内马尔+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  // Top teams (priority 8 keywords)
  'https://news.google.com/rss/search?q=阿根廷+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=巴西+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=法国+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=英格兰+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=德国+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=中国足球+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  // Analysis & predictions
  'https://news.google.com/rss/search?q=世界杯预测&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯分析&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  // Highlights & info
  'https://news.google.com/rss/search?q=世界杯精彩进球&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯转会&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
];

// All feeds (21) for deep coverage during build (sitemap, category SSG)
export const ALL_RSS_URLS = [...BASE_RSS_URLS, ...KEYWORD_RSS_URLS];

// Runtime feeds: 7 base feeds is ~3.5s, safely within Vercel Hobby 10s limit
// Still returns 500+ Chinese articles per fetch
const RUNTIME_RSS_URLS = BASE_RSS_URLS;

let _cachedNews: NewsItem[] | null = null;
let _cacheTime = 0;
const CACHE_TTL = 300_000; // 5 min cache (covers entire build)
let _fetchPromise: Promise<NewsItem[]> | null = null; // Dedup concurrent fetches

// ---------- Filesystem (seed fallback) ----------

function getAllNewsFromFS(): NewsItem[] {
  if (!fs.existsSync(DATA_DIR)) return [];
  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'));
  const items: NewsItem[] = [];
  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(DATA_DIR, file), 'utf-8');
      items.push(JSON.parse(raw) as NewsItem);
    } catch { /* skip */ }
  }
  items.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return items;
}

// ---------- RSS Fetch ----------

async function fetchAllNews(urls: string[] = RUNTIME_RSS_URLS): Promise<NewsItem[]> {
  console.log(`[News] Starting fetch at ${new Date().toISOString()} (${urls.length} feeds)`);

  const allArticles: NewsItem[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < urls.length; i++) {
    const rssUrl = urls[i];
    try {
      // Small delay between feeds to avoid rate limiting (50ms stagger)
      if (i > 0) await new Promise((r) => setTimeout(r, 50));

      const resp = await fetch(rssUrl, { signal: AbortSignal.timeout(8000) });
      if (!resp.ok) continue;
      const xml = await resp.text();
      let count = 0;
      for (const article of parseRSS(xml)) {
        if (!seenIds.has(article.id)) {
          seenIds.add(article.id);
          allArticles.push(article);
          count++;
        }
      }
      if (count > 0) console.log(`[News]   Feed ${i + 1}/${urls.length}: +${count} articles`);
    } catch { /* skip failed feed */ }
  }

  allArticles.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  console.log(`[News] Total: ${allArticles.length} Chinese articles from domestic sources`);
  return allArticles;
}

function parseRSS(xml: string): NewsItem[] {
  const items: NewsItem[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null) {
    const itemXml = match[1];
    const title = extractTag(itemXml, 'title');
    const link = extractTag(itemXml, 'link');
    const pubDate = extractTag(itemXml, 'pubDate');
    const description = extractTag(itemXml, 'description');
    const source = extractTag(itemXml, 'source');

    if (!title || !link) continue;

    const cleanTitle = decodeHtmlEntities(stripCDATA(title));
    const cleanLink = decodeHtmlEntities(stripCDATA(link));
    const date = pubDate ? new Date(decodeHtmlEntities(pubDate)) : new Date();
    const snippet = description ? stripHtml(decodeHtmlEntities(stripCDATA(description))).slice(0, 300) : '';
    const content = description ? decodeHtmlEntities(stripCDATA(description)) : '';
    const sourceName = source ? decodeHtmlEntities(stripCDATA(source)) : extractDomain(cleanLink);
    const imageUrl = extractImageUrl(itemXml, description);

    const slug = generateSlug(cleanTitle);
    const id = generateId(date, slug);

    items.push({
      id, title: cleanTitle, slug, summary: snippet,
      content: `<p>${content || snippet}</p><p><em>来源: ${sourceName}</em></p>`,
      sourceName, sourceUrl: cleanLink, imageUrl,
      category: categorizeArticle(cleanTitle, snippet),
      tags: extractTags(cleanTitle, snippet),
      publishedAt: date.toISOString(),
      fetchedAt: new Date().toISOString(),
    });
  }
  return items;
}

/** Extract image from RSS item: media:content → media:thumbnail → enclosure → img tag */
function extractImageUrl(itemXml: string, description: string): string {
  // 1. <media:content url="...">
  let m = /<media:content[^>]*url="([^"]+)"/i.exec(itemXml);
  if (m) return m[1];

  // 2. <media:thumbnail url="...">
  m = /<media:thumbnail[^>]*url="([^"]+)"/i.exec(itemXml);
  if (m) return m[1];

  // 3. <enclosure url="..." type="image/...">
  m = /<enclosure[^>]*url="([^"]+)"[^>]*type="image/i.exec(itemXml);
  if (m) return m[1];

  // 4. <img src="..."> in description
  m = /<img[^>]*src="([^"]+)"/i.exec(description);
  if (m) return m[1];

  return '';
}

// ---------- Helpers ----------

function extractTag(xml: string, tag: string): string {
  const m = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i').exec(xml);
  return m ? m[1].trim() : '';
}
function stripCDATA(s: string): string { return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'); }
function decodeHtmlEntities(s: string): string { return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'"); }
function stripHtml(s: string): string { return s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
function extractDomain(url: string): string { try { return new URL(url).hostname.replace('www.', ''); } catch { return url; } }
function generateSlug(title: string): string { return title.toLowerCase().replace(/[^a-z0-9一-鿿]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'news'; }
function generateId(date: Date, slug: string): string { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}-${slug.slice(0,40)}`; }

// ---------- Categorization ----------

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  match: ['match', 'game', 'final', 'semi-final', 'goal', 'win', 'victory', '比赛', '决赛', '半决赛', '比分', '进球', '获胜', '击败', '胜利', '战平', '开幕', '揭幕战', '小组赛', '淘汰赛', '晋级', '出线', '赛程', '赛果'],
  team: ['team', 'squad', 'lineup', 'coach', 'formation', '球队', '阵容', '教练', '阵型', '国家队', '大名单', '首发', '备战', '训练'],
  player: ['player', 'star', 'mbappe', 'messi', 'ronaldo', 'neymar', 'haaland', 'vinicius', '球星', '球员', '姆巴佩', '梅西', 'C罗', '内马尔', '哈兰德', '前锋', '门将', '后卫', '中场'],
  highlight: ['highlight', 'greatest', 'amazing', 'incredible', 'top', 'best', '精彩', '最佳', '集锦', '十佳', '破门', '绝杀', '精彩瞬间', '十佳球', '扑救'],
  analysis: ['analysis', 'tactics', 'strategy', 'preview', 'prediction', '分析', '战术', '预测', '前瞻', '展望', '解读', '深度', '评论', '赔率'],
  'off-field': ['transfer', 'contract', 'injury', 'rumor', 'scandal', '转会', '伤病', '传闻', '场外', '花絮', '票务', '收入', '赞助', '球迷', '旅游'],
};

function categorizeArticle(title: string, content: string): Category {
  const text = (title + ' ' + content).toLowerCase();
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS))
    for (const kw of keywords) if (text.includes(kw)) return cat as Category;
  return 'match';
}

function extractTags(title: string, content: string): string[] {
  const TAG_KEYWORDS = [
    'FIFA', 'World Cup', '2026', '世界杯',
    '美国', '墨西哥', '加拿大',
    '巴西', '阿根廷', '法国', '英格兰', '德国', '西班牙', '葡萄牙', '荷兰', '意大利', '日本', '韩国',
    '梅西', 'C罗', '姆巴佩', '内马尔', '哈兰德', '维尼修斯', '贝林厄姆',
    '决赛', '半决赛', '小组赛', '揭幕战', '淘汰赛', '八强', '四强',
  ];
  const text = (title + ' ' + content).toLowerCase();
  return TAG_KEYWORDS.filter((kw) => text.includes(kw.toLowerCase()));
}

// ---------- Public API ----------

export function clearNewsCache(): void { _cachedNews = null; _cacheTime = 0; }

async function resolveAllNews(): Promise<NewsItem[]> {
  const now = Date.now();
  if (_cachedNews && now - _cacheTime < CACHE_TTL) return _cachedNews;

  // Dedup: if a fetch is already in progress, wait for it
  if (_fetchPromise) return _fetchPromise;

  _fetchPromise = (async () => {
    try {
      let items = await fetchAllNews();
      if (items.length === 0) items = getAllNewsFromFS();
      _cachedNews = items;
      _cacheTime = Date.now();
      return items;
    } finally {
      _fetchPromise = null;
    }
  })();

  return _fetchPromise;
}

export async function getAllNews(): Promise<NewsItem[]> { return resolveAllNews(); }
export async function getNewsBySlug(slug: string): Promise<NewsItem | null> { return (await resolveAllNews()).find((i) => i.slug === slug) || null; }
export async function getNewsByCategory(category: Category): Promise<NewsItem[]> { return (await resolveAllNews()).filter((i) => i.category === category); }
export async function getRelatedNews(item: NewsItem, limit: number = 4): Promise<NewsItem[]> { return (await resolveAllNews()).filter((n) => n.id !== item.id && (n.category === item.category || n.tags.some((t) => item.tags.includes(t)))).slice(0, limit); }
export async function getLatestNews(limit: number = 20): Promise<NewsItem[]> { return (await resolveAllNews()).slice(0, limit); }
export async function getAllTags(): Promise<{ tag: string; count: number }[]> { const m = new Map<string, number>(); for (const i of await resolveAllNews()) for (const t of i.tags) m.set(t, (m.get(t) || 0) + 1); return [...m.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count); }
export async function searchNews(query: string): Promise<NewsItem[]> { const q = query.toLowerCase(); return (await resolveAllNews()).filter((i) => i.title.toLowerCase().includes(q) || i.summary.toLowerCase().includes(q) || i.tags.some((t) => t.toLowerCase().includes(q))); }
export async function getAllSlugs(): Promise<string[]> { return (await resolveAllNews()).map((i) => i.slug); }

/** Deep fetch (21 feeds) for sitemap and build-time enumeration */
export async function getAllNewsDeep(): Promise<NewsItem[]> {
  const all: NewsItem[] = []; const seen = new Set<string>();
  for (const url of ALL_RSS_URLS) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(8000) }); if (!r.ok) continue;
      for (const a of parseRSS(await r.text())) { if (!seen.has(a.id)) { seen.add(a.id); all.push(a); } }
    } catch { /* skip */ }
  }
  all.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return all;
}

export async function getSiteStatus(): Promise<{
  totalArticles: number;
  lastUpdated: string;
  categories: Record<string, number>;
  sourceStats: { rss: string; working: boolean };
}> {
  const items = await resolveAllNews();
  const categories: Record<string, number> = {};
  for (const item of items) categories[item.category] = (categories[item.category] || 0) + 1;
  return {
    totalArticles: items.length,
    lastUpdated: items[0]?.fetchedAt || new Date().toISOString(),
    categories,
    sourceStats: { rss: 'Google News 中文源 (4 feeds)', working: items.length > 0 },
  };
}
