/**
 * 新闻抓取脚本
 * 每小时由 Vercel Cron 触发
 *
 * 流程: RSS解析 → 去重 → 分类 → 写入 JSON
 */

import * as fs from 'fs';
import * as path from 'path';

const RSS_URL = 'https://news.google.com/rss/search?q=world+cup+2026+fifa&hl=en-US&gl=US&ceid=US:en';
const DATA_DIR = path.join(process.cwd(), 'data', 'news');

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
  console.log(`[${new Date().toISOString()}] Starting news fetch...`);

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  // Load existing IDs for dedup
  const existingIds = new Set<string>();
  for (const file of fs.readdirSync(DATA_DIR)) {
    if (file.endsWith('.json')) {
      try {
        const raw = fs.readFileSync(path.join(DATA_DIR, file), 'utf-8');
        const item = JSON.parse(raw) as NewsItem;
        existingIds.add(item.id);
      } catch { /* skip */ }
    }
  }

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
  let newCount = 0;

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

    const filePath = path.join(DATA_DIR, `${id}.json`);
    fs.writeFileSync(filePath, JSON.stringify(item, null, 2), 'utf-8');
    console.log(`  + ${id}`);
    newCount++;
  }

  console.log(`Done. Added ${newCount} new articles. Total: ${existingIds.size + newCount}`);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
