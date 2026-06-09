import fs from 'fs';
import path from 'path';
import type { NewsItem, Category } from './types';

const DATA_DIR = path.join(process.cwd(), 'data', 'news');
const RSS_URLS = [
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

async function fetchAllRSS(): Promise<NewsItem[]> {
  const allArticles: NewsItem[] = [];
  const seenIds = new Set<string>();

  for (const rssUrl of RSS_URLS) {
    try {
      const resp = await fetch(rssUrl, { signal: AbortSignal.timeout(8000) });
      if (!resp.ok) continue;
      const xml = await resp.text();
      for (const article of parseRSS(xml)) {
        if (!seenIds.has(article.id)) {
          seenIds.add(article.id);
          allArticles.push(article);
        }
      }
    } catch { /* skip failed RSS */ }
  }

  allArticles.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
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

// ---------- RSS Parsing Helpers ----------

function extractTag(xml: string, tag: string): string {
  const m = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i').exec(xml);
  return m ? m[1].trim() : '';
}
function stripCDATA(s: string): string { return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'); }
function decodeHtmlEntities(s: string): string { return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'"); }
function stripHtml(s: string): string { return s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
function extractDomain(url: string): string { try { return new URL(url).hostname.replace('www.', ''); } catch { return url; } }
function generateSlug(title: string): string { return title.toLowerCase().replace(/[^a-z0-9一-鿿]+/g, '-').replace(/^-|-$/g, '').slice(0, 80); }
function generateId(date: Date, slug: string): string { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}-${slug.slice(0,40)}`; }

// ---------- Categorization ----------

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  match: ['match', 'game', 'final', 'semi-final', 'quarter', 'score', 'goal', 'win', 'defeat', 'beat', 'victory', 'draw', '比赛', '决赛', '比分', '进球', '胜利'],
  team: ['team', 'squad', 'lineup', 'coach', 'formation', '球队', '阵容', '教练'],
  player: ['player', 'star', 'mbappe', 'messi', 'ronaldo', 'neymar', 'haaland', 'vinicius', '球星', '球员', '姆巴佩', '梅西'],
  highlight: ['highlight', 'greatest', 'amazing', 'incredible', 'top', 'best', '精彩', '最佳', '集锦'],
  analysis: ['analysis', 'tactics', 'strategy', 'preview', 'prediction', '分析', '战术', '预测', '前瞻'],
  'off-field': ['transfer', 'contract', 'injury', 'rumor', 'scandal', '转会', '伤病', '传闻', '场外'],
};
function categorizeArticle(title: string, content: string): Category {
  const text = (title + ' ' + content).toLowerCase();
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS))
    for (const kw of keywords) if (text.includes(kw)) return cat as Category;
  return 'match';
}
function extractTags(title: string, content: string): string[] {
  const TAG_KEYWORDS = ['FIFA', 'World Cup', '2026', 'USA', 'Mexico', 'Canada', 'Brazil', 'Argentina', 'France', 'England', 'Germany', 'Spain', 'Portugal', 'Netherlands', 'Italy', 'Mbappe', 'Messi', 'Ronaldo', 'Neymar', 'Haaland', 'Vinicius', 'Final', 'Semi-final', 'Group Stage'];
  const text = (title + ' ' + content).toLowerCase();
  return TAG_KEYWORDS.filter((kw) => text.includes(kw.toLowerCase()));
}

// ---------- Public API ----------

export function clearNewsCache(): void { _cachedNews = null; _cacheTime = 0; }

async function resolveAllNews(): Promise<NewsItem[]> {
  const now = Date.now();
  if (_cachedNews && now - _cacheTime < CACHE_TTL) return _cachedNews;

  // Try RSS first (works on Vercel US servers)
  let items = await fetchAllRSS();

  // Fall back to local files (seed data, works everywhere)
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
