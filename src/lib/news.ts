import fs from 'fs';
import path from 'path';
import type { NewsItem, Category } from './types';
import { dedupBatch, reindexAll, getDedupStats } from './dedup';

const DATA_DIR = path.join(process.cwd(), 'data', 'news');

// Core feeds — broad coverage
const CORE_FEEDS = [
  'https://news.google.com/rss/search?q=世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=2026世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=足球世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯赛程&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯比分&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯决赛&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯小组赛&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
];

// Keyword-targeted feeds — guarantee SEO keyword coverage on every fetch
const KEYWORD_FEEDS = [
  // Star players
  'https://news.google.com/rss/search?q=梅西+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=C罗+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=姆巴佩+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=内马尔+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=哈兰德+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=维尼修斯+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=贝林厄姆+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=孙兴慜+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  // Top teams
  'https://news.google.com/rss/search?q=阿根廷+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=巴西+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=法国+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=英格兰+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=德国+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=西班牙+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=葡萄牙+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=中国足球+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=日本+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=韩国+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  // Analysis & predictions
  'https://news.google.com/rss/search?q=世界杯预测&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯赔率&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯分析&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯前瞻&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  // Events & highlights
  'https://news.google.com/rss/search?q=世界杯直播&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯集锦&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯开幕式&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯进球&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  // Off-field
  'https://news.google.com/rss/search?q=世界杯转会&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯伤病&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯门票&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯场馆&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  // Rankings & stats
  'https://news.google.com/rss/search?q=世界杯射手榜&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯积分榜&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯大名单&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  // Long-tail question keywords
  'https://news.google.com/rss/search?q=世界杯+什么时候开始&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=中国队+世界杯&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
  'https://news.google.com/rss/search?q=世界杯+冠军&hl=zh-CN&gl=CN&ceid=CN:zh-hans',
];

// All feeds combined
const RUNTIME_FEEDS = [...CORE_FEEDS, ...KEYWORD_FEEDS];

let _cached: NewsItem[] | null = null;
let _cacheTime = 0;
let _pending: Promise<NewsItem[]> | null = null;

// Smart cache: 5min default (matches ISR), extends when stable
let _lastArticleCount = 0;
let _cacheTTL = 300_000; // 5 min default

/** Smart cache clearing based on article volume */
export function clearNewsCache(): void {
  _cached = null;
  _cacheTime = 0;
  _pending = null;
  // Reset TTL when manually cleared (cron or admin action)
  _cacheTTL = 60_000;
}

/** Smart cache invalidation — auto-adjusts based on freshness need */
function smartCacheTTL(currentCount: number): number {
  const delta = Math.abs(currentCount - _lastArticleCount);
  _lastArticleCount = currentCount;

  if (delta > 500) {
    // Massive influx of new articles → aggressive clearing
    _cacheTTL = 15_000;  // 15 seconds
  } else if (delta > 100) {
    // Significant change → fast refresh
    _cacheTTL = 30_000;  // 30 seconds
  } else if (delta > 20) {
    // Moderate update → normal refresh
    _cacheTTL = 60_000;  // 1 minute
  } else if (delta > 5) {
    // Small update → relaxed
    _cacheTTL = 120_000; // 2 minutes
  } else {
    // Stable → long cache
    _cacheTTL = Math.min(_cacheTTL + 10_000, 300_000); // Gradually extend up to 5 min
  }

  return _cacheTTL;
}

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
  const raw: NewsItem[] = [];
  const seen = new Set<string>();
  const BATCH = 5; // Fetch 5 feeds in parallel

  console.log(`[News] Fetching ${urls.length} feeds in batches of ${BATCH}...`);

  for (let i = 0; i < urls.length; i += BATCH) {
    const batch = urls.slice(i, i + BATCH);
    const results = await Promise.allSettled(
      batch.map(async (url) => {
        const resp = await fetch(url, { signal: AbortSignal.timeout(2000) });
        if (!resp.ok) return [];
        return parseRSS(await resp.text());
      })
    );

    for (const r of results) {
      if (r.status === 'fulfilled') {
        for (const a of r.value) {
          // 第1层快速预检: 精确ID去重（避免相同RSS源交叉重复）
          if (!seen.has(a.id)) { seen.add(a.id); raw.push(a); }
        }
      }
    }

    // Small gap between batches
    if (i + BATCH < urls.length) await new Promise(r => setTimeout(r, 20));
  }

  // ━━━ 多层查重: 对初始去重后的文章运行完整6层检测 ━━━
  const dedupResult = dedupBatch(raw);
  const all = dedupResult.unique;

  // 记录查重结果
  const totalDups = dedupResult.duplicates.length + dedupResult.replaced.length;
  if (totalDups > 0) {
    console.log(`[News] 🔍 查重引擎: ${raw.length}篇原始 → ${all.length}篇唯一, 剔除${totalDups}篇重复 (${dedupResult.stats.totalDiscarded}累计丢弃)`);
    for (const dup of dedupResult.duplicates.slice(0, 5)) {
      console.log(`  ❌ 重复: "${dup.item.title.slice(0, 60)}" — ${dup.reason}`);
    }
    for (const rep of dedupResult.replaced.slice(0, 3)) {
      console.log(`  🔄 替换: ${rep.oldId.slice(0, 30)} → "${rep.newItem.title.slice(0, 40)}" — ${rep.reason}`);
    }
  }

  all.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  console.log(`[News] ${all.length} articles from ${urls.length} feeds (${totalDups} duplicates filtered)`);

  if (all.length === 0) return fsNews();

  // 构建查重索引（首次或缓存刷新后重建）
  if (getDedupStats().totalChecked < raw.length) {
    reindexAll(all);
  }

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

async function resolve(): Promise<NewsItem[]> {
  const ttl = smartCacheTTL(_cached?.length || 0);
  // 缓存新鲜 → 秒返
  if (_cached && Date.now() - _cacheTime < ttl) return _cached;
  // 正在抓取 → 等结果
  if (_pending) return _pending;
  // 有旧缓存 → 先返回旧的，后台异步更新
  if (_cached) {
    doFetch(RUNTIME_FEEDS).then(items => {
      smartCacheTTL(items.length);
      _cached = items; _cacheTime = Date.now();
    }).catch(() => {}); // 失败保留旧缓存
    return _cached;
  }

  // 无缓存 → 抓取，8秒超时
  _pending = Promise.race([
    doFetch(RUNTIME_FEEDS),
    new Promise<NewsItem[]>((_, reject) => setTimeout(() => reject(new Error('timeout')), 8000)),
  ]).then(items => {
    smartCacheTTL(items.length);
    _cached = items; _cacheTime = Date.now(); _pending = null; return items;
  }).catch(() => {
    _pending = null;
    return fsNews(); // 超时→降级到本地文件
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
