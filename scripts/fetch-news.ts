/**
 * 新闻抓取脚本
 * 每小时由 Vercel Cron 触发，也支持本地运行
 *
 * 流程: RSS解析 → 去重 → 分类 → 写入 Blob Storage (或本地文件)
 */

import * as fs from 'fs';
import * as path from 'path';
import { put, list, del } from '@vercel/blob';

const RSS_URL = 'https://news.google.com/rss/search?q=world+cup+2026+fifa&hl=en-US&gl=US&ceid=US:en';
const DATA_DIR = path.join(process.cwd(), 'data', 'news');
const NEWS_PREFIX = 'news/';
const INDEX_KEY = 'news-index.json';
const MAX_ARTICLES = 200; // Keep only the latest 200 articles

interface RawArticle {
  title: string;
  link: string;
  pubDate: string;
  contentSnippet: string;
  content: string;
  source: string;
}

interface NewsItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  sourceName: string;
  sourceUrl: string;
  imageUrl: string;
  category: string;
  tags: string[];
  publishedAt: string;
  fetchedAt: string;
}

const useBlob = !!process.env.BLOB_READ_WRITE_TOKEN;

// ---------- Blob Storage Helpers ----------

async function getExistingIdsBlob(): Promise<{ ids: Set<string>; items: NewsItem[] }> {
  const items: NewsItem[] = [];
  let cursor: string | undefined;

  do {
    const result = await list({ prefix: NEWS_PREFIX, cursor, limit: 100 });
    for (const blob of result.blobs) {
      if (blob.pathname.endsWith('.json') && blob.pathname !== INDEX_KEY) {
        try {
          const resp = await fetch(blob.url);
          const item = (await resp.json()) as NewsItem;
          items.push(item);
        } catch { /* skip */ }
      }
    }
    cursor = result.cursor;
  } while (cursor);

  items.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return { ids: new Set(items.map((i) => i.id)), items };
}

async function saveToBlob(item: NewsItem): Promise<void> {
  const key = `${NEWS_PREFIX}${item.id}.json`;
  await put(key, JSON.stringify(item), {
    access: 'public',
    contentType: 'application/json',
  });
}

async function saveIndexBlob(items: NewsItem[]): Promise<void> {
  const index = {
    ids: items.map((item) => item.id),
    lastUpdated: new Date().toISOString(),
  };
  await put(INDEX_KEY, JSON.stringify(index), {
    access: 'public',
    contentType: 'application/json',
  });
}

async function cleanupOldBlobs(items: NewsItem[]): Promise<void> {
  // Delete articles beyond MAX_ARTICLES
  const toDelete = items.slice(MAX_ARTICLES);
  for (const item of toDelete) {
    const key = `${NEWS_PREFIX}${item.id}.json`;
    try { await del(key); } catch { /* skip */ }
  }
}

// ---------- Filesystem Helpers (local dev fallback) ----------

function getExistingIdsFS(): { ids: Set<string>; items: NewsItem[] } {
  if (!fs.existsSync(DATA_DIR)) return { ids: new Set(), items: [] };

  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'));
  const items: NewsItem[] = [];
  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(DATA_DIR, file), 'utf-8');
      items.push(JSON.parse(raw) as NewsItem);
    } catch { /* skip */ }
  }
  items.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return { ids: new Set(items.map((i) => i.id)), items };
}

function saveToFS(item: NewsItem): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const filePath = path.join(DATA_DIR, `${item.id}.json`);
  fs.writeFileSync(filePath, JSON.stringify(item, null, 2), 'utf-8');
}

// ---------- RSS Parsing ----------

async function fetchRSS(url: string): Promise<RawArticle[]> {
  const resp = await fetch(url);
  const xml = await resp.text();

  const articles: RawArticle[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null) {
    const itemXml = match[1];
    const title = extractTag(itemXml, 'title');
    const link = extractTag(itemXml, 'link');
    const pubDate = extractTag(itemXml, 'pubDate');
    const description = extractTag(itemXml, 'description');
    const source = extractTag(itemXml, 'source');

    if (title && link) {
      articles.push({
        title: decodeHtmlEntities(stripCDATA(title)),
        link: decodeHtmlEntities(stripCDATA(link)),
        pubDate: pubDate ? decodeHtmlEntities(pubDate) : new Date().toUTCString(),
        contentSnippet: description
          ? stripHtml(decodeHtmlEntities(stripCDATA(description))).slice(0, 300)
          : '',
        content: description ? decodeHtmlEntities(stripCDATA(description)) : '',
        source: source ? decodeHtmlEntities(stripCDATA(source)) : extractDomain(link),
      });
    }
  }

  return articles;
}

function extractTag(xml: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
  const match = regex.exec(xml);
  return match ? match[1].trim() : '';
}

function stripCDATA(str: string): string {
  return str.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function stripHtml(str: string): string {
  return str.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function extractDomain(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace('www.', '');
  } catch {
    return url;
  }
}

// ---------- Slug & ID ----------

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9一-鿿]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

function generateId(date: Date, slug: string): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}-${slug.slice(0, 40)}`;
}

// ---------- Categorization ----------

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  match: ['match', 'game', 'final', 'semi-final', 'quarter', 'score', 'goal', 'win', 'defeat', 'beat', 'victory', 'draw', '比赛', '决赛', '比分', '进球', '胜利'],
  team: ['team', 'squad', 'lineup', 'coach', 'formation', '球队', '阵容', '教练', '阵型'],
  player: ['player', 'star', 'mbappe', 'messi', 'ronaldo', 'neymar', 'haaland', 'vinicius', '球星', '球员', '姆巴佩', '梅西'],
  highlight: ['highlight', 'greatest', 'amazing', 'incredible', 'top', 'best', '精彩', '最佳', '集锦'],
  analysis: ['analysis', 'tactics', 'strategy', 'preview', 'prediction', '分析', '战术', '预测', '前瞻'],
  'off-field': ['transfer', 'contract', 'injury', 'rumor', 'scandal', '转会', '伤病', '传闻', '场外'],
};

function categorizeArticle(title: string, content: string): string {
  const text = (title + ' ' + content).toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const kw of keywords) {
      if (text.includes(kw)) return category;
    }
  }
  return 'match';
}

function extractTags(title: string, content: string): string[] {
  const TAG_KEYWORDS = [
    'FIFA', 'World Cup', '2026', 'USA', 'Mexico', 'Canada',
    'Brazil', 'Argentina', 'France', 'England', 'Germany', 'Spain',
    'Portugal', 'Netherlands', 'Italy',
    'Mbappe', 'Messi', 'Ronaldo', 'Neymar', 'Haaland', 'Vinicius',
    'Final', 'Semi-final', 'Group Stage',
  ];
  const text = (title + ' ' + content).toLowerCase();
  return TAG_KEYWORDS.filter((kw) => text.includes(kw.toLowerCase()));
}

// ---------- Main ----------

async function main() {
  console.log(`[${new Date().toISOString()}] Starting news fetch... (storage: ${useBlob ? 'Blob' : 'FS'})`);

  // Load existing data
  const { ids: existingIds, items: existingItems } = useBlob
    ? await getExistingIdsBlob()
    : getExistingIdsFS();

  console.log(`Existing articles: ${existingIds.size}`);

  // Fetch RSS
  console.log('Fetching Google News RSS...');
  let articles: RawArticle[] = [];
  try {
    articles = await fetchRSS(RSS_URL);
    console.log(`Fetched ${articles.length} articles`);
  } catch (err) {
    console.error('Failed to fetch RSS:', err);
    process.exit(1);
  }

  const now = new Date();
  let allItems = [...existingItems];

  for (const article of articles) {
    const date = new Date(article.pubDate);
    if (isNaN(date.getTime())) continue;

    const slug = generateSlug(article.title);
    const id = generateId(date, slug);

    if (existingIds.has(id)) continue;

    const category = categorizeArticle(article.title, article.contentSnippet);
    const tags = extractTags(article.title, article.contentSnippet);

    const item: NewsItem = {
      id,
      title: article.title,
      slug,
      summary: article.contentSnippet,
      content: `<p>${article.contentSnippet}</p><p><em>原文来源: ${article.source} — 自动聚合世界杯新闻</em></p>`,
      sourceName: article.source,
      sourceUrl: article.link,
      imageUrl: '',
      category,
      tags,
      publishedAt: date.toISOString(),
      fetchedAt: now.toISOString(),
    };

    if (useBlob) {
      await saveToBlob(item);
    } else {
      saveToFS(item);
    }

    existingIds.add(id);
    allItems.unshift(item);
    console.log(`  + ${id}`);
  }

  // Sort and trim
  allItems.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  if (useBlob) {
    await cleanupOldBlobs(allItems);
    if (allItems.length > 0) {
      await saveIndexBlob(allItems.slice(0, MAX_ARTICLES));
    }
  }

  const newCount = existingIds.size - (useBlob ? (await getExistingIdsBlob()).items.length : getExistingIdsFS().items.length);
  console.log(`Done. Total articles: ${allItems.length}`);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
