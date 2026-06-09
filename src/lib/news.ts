import fs from 'fs';
import path from 'path';
import type { NewsItem, Category } from './types';

const DATA_DIR = path.join(process.cwd(), 'data', 'news');

// Fast feeds for runtime (7 feeds, ~3s, fits Vercel Hobby 10s limit)
const RUNTIME_FEEDS = [
  'https://news.google.com/rss/search?q=世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=2026世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=足球世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯赛程&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯比分&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=梅西+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=C罗+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
];

let _cached: NewsItem[] | null = null;
let _cacheTime = 0;
let _pending: Promise<NewsItem[]> | null = null;

// ---------- Filesystem fallback ----------

function fsNews(): NewsItem[] {
  if (!fs.existsSync(DATA_DIR)) return [];
  const items: NewsItem[] = [];
  for (const f of fs.readdirSync(DATA_DIR).filter(x => x.endsWith('.json'))) {
    try { items.push(JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf-8')) as NewsItem); } catch {}
  }
  items.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return items;
}

// ---------- RSS Fetch ----------

async function doFetch(urls: string[]): Promise<NewsItem[]> {
  const all: NewsItem[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < urls.length; i++) {
    try {
      if (i > 0) await new Promise(r => setTimeout(r, 30));
      const resp = await fetch(urls[i], { signal: AbortSignal.timeout(6000) });
      if (!resp.ok) continue;
      for (const a of parseRSS(await resp.text())) {
        if (!seen.has(a.id)) { seen.add(a.id); all.push(a); }
      }
    } catch {}
  }

  all.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  if (all.length === 0) return fsNews();
  return all;
}

function parseRSS(xml: string): NewsItem[] {
  const items: NewsItem[] = [];
  const re = /<item>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;

  while ((m = re.exec(xml)) !== null) {
    const x = m[1];
    const title = tag(x, 'title');
    const link = tag(x, 'link');
    if (!title || !link) continue;

    const cleanTitle = d(clean(title));
    const cleanLink = d(clean(link));
    const dateStr = tag(x, 'pubDate');
    const date = dateStr ? new Date(d(dateStr)) : new Date();
    const desc = tag(x, 'description');
    // Google News wraps description in CDATA with HTML (links, images, text)
    const rawContent = desc ? d(clean(desc)) : '';
    const snippet = desc ? strip(rawContent).slice(0, 350) : title;
    const sourceName = tag(x, 'source') ? d(clean(tag(x, 'source'))) : domain(cleanLink);
    // Build clean HTML content — remove img/link cruft, keep text structure
    const content = rawContent
      ? `<div>${rawContent
          .replace(/<img[^>]*>/gi, '')
          .replace(/<a\s+href="[^"]*"\s+target="_blank">([^<]*)<\/a>/gi, '$1')
          .replace(/<\/?(font|span|div)[^>]*>/gi, '')
        }</div>`
      : `<p>${snippet}</p>`;

    const id = asciiId(date, cleanTitle);
    if (!id) continue;

    items.push({
      id,
      title: cleanTitle,
      slug: id,
      summary: snippet,
      content: `<p>${content || snippet}</p><p><em>来源: ${sourceName}</em></p>`,
      sourceName,
      sourceUrl: cleanLink,
      imageUrl: '',
      category: cat(cleanTitle, snippet),
      tags: extractTags(cleanTitle, snippet),
      publishedAt: date.toISOString(),
      fetchedAt: new Date().toISOString(),
    });
  }
  return items;
}

// ---------- Helpers ----------

function tag(x: string, t: string): string { const m = new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i').exec(x); return m ? m[1].trim() : ''; }
function clean(s: string): string { return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'); }
function d(s: string): string { return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'"); }
function strip(s: string): string { return s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
function domain(url: string): string { try { return new URL(url).hostname.replace('www.', ''); } catch { return url; } }

/** Generate pure ASCII ID — NO Chinese characters in URL */
function asciiId(date: Date, title: string): string {
  // Try to extract English/ASCII words from the title
  const ascii = title.replace(/[^\x00-\x7F]/g, ' ').replace(/\s+/g, ' ').trim();
  let words = ascii.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!words || words.length < 3) {
    // Fallback: hash based on the full title
    words = simpleHash(title);
  }
  const d = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  return `${d}-${words.slice(0, 50)}`;
}

function simpleHash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h) + s.charCodeAt(i) | 0;
  return 'n' + Math.abs(h).toString(36);
}

// ---------- Categorization ----------

const KW: Record<string, string[]> = {
  match: ['match', 'game', 'final', 'goal', 'win', 'victory', '比赛', '决赛', '半决赛', '比分', '进球', '获胜', '击败', '胜利', '开幕', '揭幕战', '小组赛', '淘汰赛', '晋级'],
  team: ['team', 'squad', 'lineup', 'coach', '球队', '阵容', '教练', '国家队', '大名单', '首发'],
  player: ['player', 'star', 'mbappe', 'messi', 'ronaldo', 'neymar', 'haaland', '球星', '球员', '姆巴佩', '梅西', 'C罗', '内马尔'],
  highlight: ['highlight', 'greatest', 'amazing', 'top', 'best', '精彩', '最佳', '集锦', '十佳', '绝杀', '破门'],
  analysis: ['analysis', 'tactics', 'strategy', 'preview', 'prediction', '分析', '战术', '预测', '前瞻', '赔率'],
  'off-field': ['transfer', 'contract', 'injury', 'rumor', '转会', '伤病', '传闻', '场外', '花絮', '门票'],
};

function cat(title: string, content: string): Category {
  const t = (title + ' ' + content).toLowerCase();
  for (const [c, ks] of Object.entries(KW)) for (const k of ks) if (t.includes(k)) return c as Category;
  return 'match';
}

function extractTags(title: string, content: string): string[] {
  const T = ['FIFA', 'World Cup', '2026', '世界杯', '美国', '墨西哥', '加拿大', '巴西', '阿根廷', '法国', '英格兰', '德国', '西班牙', '葡萄牙', '梅西', 'C罗', '姆巴佩', '内马尔', '决赛', '半决赛', '小组赛', '揭幕战'];
  const t = (title + ' ' + content).toLowerCase();
  return T.filter(k => t.includes(k.toLowerCase()));
}

// ---------- Public API ----------

export function clearNewsCache(): void { _cached = null; _cacheTime = 0; _pending = null; }

async function resolve(): Promise<NewsItem[]> {
  if (_cached && Date.now() - _cacheTime < 120_000) return _cached;
  if (_pending) return _pending;

  _pending = doFetch(RUNTIME_FEEDS).then(items => {
    _cached = items; _cacheTime = Date.now(); _pending = null; return items;
  });
  return _pending;
}

export async function getAllNews(): Promise<NewsItem[]> { return resolve(); }
export async function getNewsById(id: string): Promise<NewsItem | null> { return (await resolve()).find(i => i.id === id) || null; }
export async function getNewsByCategory(cat: Category): Promise<NewsItem[]> { return (await resolve()).filter(i => i.category === cat); }
export async function getRelatedNews(item: NewsItem, limit = 4): Promise<NewsItem[]> { return (await resolve()).filter(n => n.id !== item.id && (n.category === item.category || n.tags.some(t => item.tags.includes(t)))).slice(0, limit); }
export async function getLatestNews(limit = 20): Promise<NewsItem[]> { return (await resolve()).slice(0, limit); }
export async function getAllTags(): Promise<{ tag: string; count: number }[]> { const m = new Map<string, number>(); for (const i of await resolve()) for (const t of i.tags) m.set(t, (m.get(t) || 0) + 1); return [...m.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count); }
export async function searchNews(q: string): Promise<NewsItem[]> { const lq = q.toLowerCase(); return (await resolve()).filter(i => i.title.toLowerCase().includes(lq) || i.summary.toLowerCase().includes(lq) || i.tags.some(t => t.toLowerCase().includes(lq))); }
export async function getAllIds(): Promise<string[]> { return (await resolve()).map(i => i.id); }

export async function getSiteStatus() {
  const items = await resolve();
  const cats: Record<string, number> = {};
  for (const i of items) cats[i.category] = (cats[i.category] || 0) + 1;
  return { totalArticles: items.length, lastUpdated: items[0]?.fetchedAt || new Date().toISOString(), categories: cats, sourceStats: { rss: 'Google News 中文 (7 feeds)', working: items.length > 0 } };
}

// Deep fetch for sitemap (build-time only)
export async function getAllNewsDeep(): Promise<NewsItem[]> {
  const ALL = [...RUNTIME_FEEDS,
    'https://news.google.com/rss/search?q=姆巴佩+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
    'https://news.google.com/rss/search?q=阿根廷+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
    'https://news.google.com/rss/search?q=巴西+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
    'https://news.google.com/rss/search?q=法国+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
    'https://news.google.com/rss/search?q=世界杯预测&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
    'https://news.google.com/rss/search?q=世界杯转会&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
    'https://news.google.com/rss/search?q=世界杯精彩进球&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  ];
  return doFetch(ALL);
}
