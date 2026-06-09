import fs from 'fs';
import path from 'path';
import { translate } from '@vitalets/google-translate-api';
import type { NewsItem, Category } from './types';

const DATA_DIR = path.join(process.cwd(), 'data', 'news');

// Chinese RSS feeds (primary — already in Chinese)
const ZH_RSS_URLS = [
  'https://news.google.com/rss/search?q=世界杯&hl=zh-CN&gl=US&ceid=US:zh-hans',
  'https://news.google.com/rss/search?q=2026世界杯&hl=zh-CN&gl=US&ceid=US:zh-hans',
  'https://news.google.com/rss/search?q=FIFA世界杯&hl=zh-CN&gl=US&ceid=US:zh-hans',
];

// English RSS feeds (backup — will be auto-translated to Chinese)
const EN_RSS_URLS = [
  'https://news.google.com/rss/search?q=world+cup+2026+fifa&hl=en-US&gl=US&ceid=US:en',
  'https://news.google.com/rss/search?q=FIFA+World+Cup+2026&hl=en-US&gl=US&ceid=US:en',
];

let _cachedNews: NewsItem[] | null = null;
let _cacheTime = 0;
const CACHE_TTL = 60_000;

// ---------- Filesystem (seed data fallback) ----------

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

async function fetchRSSFeeds(urls: string[]): Promise<NewsItem[]> {
  const allArticles: NewsItem[] = [];
  const seenIds = new Set<string>();

  for (const rssUrl of urls) {
    try {
      const resp = await fetch(rssUrl, { signal: AbortSignal.timeout(10000) });
      if (!resp.ok) continue;
      const xml = await resp.text();
      for (const article of parseRSS(xml)) {
        if (!seenIds.has(article.id)) {
          seenIds.add(article.id);
          allArticles.push(article);
        }
      }
    } catch { /* skip */ }
  }
  return allArticles;
}

async function fetchAllNews(): Promise<NewsItem[]> {
  console.log(`[News Fetch] Starting at ${new Date().toISOString()}`);

  // 1. Try Chinese RSS first (already in Chinese, no translation needed)
  console.log('[News Fetch] Fetching Chinese RSS feeds...');
  const zhArticles = await fetchRSSFeeds(ZH_RSS_URLS);
  console.log(`[News Fetch] Chinese RSS: ${zhArticles.length} articles`);

  // 2. Try English RSS as backup
  console.log('[News Fetch] Fetching English RSS feeds...');
  let enArticles = await fetchRSSFeeds(EN_RSS_URLS);
  console.log(`[News Fetch] English RSS: ${enArticles.length} articles (before dedup)`);

  // 3. Dedup English against Chinese
  const zhIds = new Set(zhArticles.map((a) => a.id));
  const newEnArticles = enArticles.filter((a) => !zhIds.has(a.id));

  // 4. Translate English articles to Chinese
  let translatedCount = 0;
  const translatedArticles: NewsItem[] = [];

  for (const article of newEnArticles) {
    try {
      // Translate title
      const titleResult = await translate(article.title, { from: 'en', to: 'zh-CN' });
      article.title = titleResult.text;

      // Translate summary
      if (article.summary && article.summary.length > 10) {
        const summaryResult = await translate(article.summary, { from: 'en', to: 'zh-CN' });
        article.summary = summaryResult.text.slice(0, 300);
      }

      // Translate content snippet (first 500 chars)
      if (article.content) {
        const plainText = article.content.replace(/<[^>]*>/g, '').slice(0, 500);
        if (plainText.length > 20) {
          const contentResult = await translate(plainText, { from: 'en', to: 'zh-CN' });
          article.content = `<p>${contentResult.text}</p><p><em>原文来源: ${article.sourceName} (自动翻译)</em></p>`;
        }
      }

      article.tags = [...article.tags, '翻译'];
      translatedArticles.push(article);
      translatedCount++;
    } catch {
      // If translation fails, keep original English
      translatedArticles.push(article);
    }
  }

  console.log(`[News Fetch] Translated: ${translatedCount}/${newEnArticles.length} English articles`);

  // 5. Merge: Chinese first, then translated
  const allArticles = [...zhArticles, ...translatedArticles];
  allArticles.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  console.log(`[News Fetch] Total: ${allArticles.length} articles`);
  return allArticles;
}

// ---------- RSS Parsing ----------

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

    const slug = generateSlug(cleanTitle);
    const id = generateId(date, slug);

    items.push({
      id, title: cleanTitle, slug, summary: snippet,
      content: `<p>${content || snippet}</p><p><em>原文来源: ${sourceName}</em></p>`,
      sourceName, sourceUrl: cleanLink, imageUrl: '',
      category: categorizeArticle(cleanTitle, snippet),
      tags: extractTags(cleanTitle, snippet),
      publishedAt: date.toISOString(),
      fetchedAt: new Date().toISOString(),
    });
  }
  return items;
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

// ---------- Chinese-aware Categorization ----------

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  match: ['match', 'game', 'final', 'semi-final', 'goal', 'win', 'defeat', 'beat', 'victory', '比赛', '决赛', '半决赛', '比分', '进球', '获胜', '击败', '胜利', '战平', '开幕', '揭幕战', '小组赛', '淘汰赛', '晋级'],
  team: ['team', 'squad', 'lineup', 'coach', 'formation', '球队', '阵容', '教练', '阵型', '国家队', '大名单', '首发'],
  player: ['player', 'star', 'mbappe', 'messi', 'ronaldo', 'neymar', 'haaland', 'vinicius', '球星', '球员', '姆巴佩', '梅西', 'C罗', '内马尔', '哈兰德', '维尼修斯', '前锋', '门将'],
  highlight: ['highlight', 'greatest', 'amazing', 'incredible', 'top', 'best', '精彩', '最佳', '集锦', '十佳', '精彩瞬间', '破门', '绝杀'],
  analysis: ['analysis', 'tactics', 'strategy', 'preview', 'prediction', '分析', '战术', '预测', '前瞻', '展望', '解读', '深度'],
  'off-field': ['transfer', 'contract', 'injury', 'rumor', 'scandal', '转会', '伤病', '传闻', '场外', '花絮', '收入', '票务'],
};
function categorizeArticle(title: string, content: string): Category {
  const text = (title + ' ' + content).toLowerCase();
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS))
    for (const kw of keywords) if (text.includes(kw)) return cat as Category;
  return 'match';
}
function extractTags(title: string, content: string): string[] {
  const TAG_KEYWORDS = ['FIFA', 'World Cup', '2026', 'USA', 'Mexico', 'Canada', 'Brazil', 'Argentina', 'France', 'England', 'Germany', 'Spain', 'Portugal', 'Netherlands', 'Italy', 'Mbappe', 'Messi', 'Ronaldo', 'Neymar', 'Haaland', 'Vinicius', 'Final', 'Group Stage', '世界杯', '巴西', '阿根廷', '法国', '英格兰', '德国', '西班牙', '葡萄牙', '荷兰', '意大利', '美国', '墨西哥', '加拿大', '姆巴佩', '梅西', 'C罗', '内马尔', '决赛', '半决赛', '小组赛', '揭幕战'];
  const text = (title + ' ' + content).toLowerCase();
  return TAG_KEYWORDS.filter((kw) => text.includes(kw.toLowerCase()));
}

// ---------- Public API ----------

export function clearNewsCache(): void { _cachedNews = null; _cacheTime = 0; }

async function resolveAllNews(): Promise<NewsItem[]> {
  const now = Date.now();
  if (_cachedNews && now - _cacheTime < CACHE_TTL) return _cachedNews;

  // Try RSS first (Chinese primary, English backup with translation)
  let items = await fetchAllNews();

  // Fall back to local files (seed data)
  if (items.length === 0) {
    items = getAllNewsFromFS();
  }

  _cachedNews = items;
  _cacheTime = now;
  return items;
}

export async function getAllNews(): Promise<NewsItem[]> { return resolveAllNews(); }
export async function getNewsBySlug(slug: string): Promise<NewsItem | null> { return (await resolveAllNews()).find((i) => i.slug === slug) || null; }
export async function getNewsByCategory(category: Category): Promise<NewsItem[]> { return (await resolveAllNews()).filter((i) => i.category === category); }
export async function getRelatedNews(item: NewsItem, limit: number = 4): Promise<NewsItem[]> { return (await resolveAllNews()).filter((n) => n.id !== item.id && (n.category === item.category || n.tags.some((t) => item.tags.includes(t)))).slice(0, limit); }
export async function getLatestNews(limit: number = 20): Promise<NewsItem[]> { return (await resolveAllNews()).slice(0, limit); }
export async function getAllTags(): Promise<{ tag: string; count: number }[]> { const m = new Map<string, number>(); for (const i of await resolveAllNews()) for (const t of i.tags) m.set(t, (m.get(t) || 0) + 1); return [...m.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count); }
export async function searchNews(query: string): Promise<NewsItem[]> { const q = query.toLowerCase(); return (await resolveAllNews()).filter((i) => i.title.toLowerCase().includes(q) || i.summary.toLowerCase().includes(q) || i.tags.some((t) => t.toLowerCase().includes(q))); }
export async function getAllSlugs(): Promise<string[]> { return (await resolveAllNews()).map((i) => i.slug); }

/** Get site status for admin page */
export async function getSiteStatus(): Promise<{
  totalArticles: number;
  lastUpdated: string;
  categories: Record<string, number>;
  sourceStats: { rss: string; working: boolean };
}> {
  const items = await resolveAllNews();
  const categories: Record<string, number> = {};
  for (const item of items) {
    categories[item.category] = (categories[item.category] || 0) + 1;
  }
  return {
    totalArticles: items.length,
    lastUpdated: items[0]?.fetchedAt || new Date().toISOString(),
    categories,
    sourceStats: { rss: 'Google News (中文优先)', working: items.length > 0 },
  };
}
