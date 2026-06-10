/**
 * 🔔 全自动搜索引擎通知
 *
 * 每当网站内容更新时，自动 ping Google 和 Bing 通知它们重新抓取。
 * 不需要 Google Search Console 手动提交 — 完全自动化。
 *
 * 工作原理:
 * - 每次 Cron 运行时自动 ping 搜索引擎
 * - Google: 通过 sitemap ping URL
 * - Bing: 通过 IndexNow 协议
 * - 自动记录 ping 历史
 */

import { SITE_URL } from './constants';

interface PingResult {
  engine: string;
  success: boolean;
  status?: number;
  error?: string;
  time: string;
}

let pingHistory: PingResult[] = [];

/** Ping Google — 通过 sitemap 提交 */
async function pingGoogle(): Promise<PingResult> {
  const sitemapUrl = encodeURIComponent(`${SITE_URL}/sitemap.xml`);
  const pingUrl = `https://www.google.com/ping?sitemap=${sitemapUrl}`;

  try {
    const res = await fetch(pingUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(10000),
    });
    return {
      engine: 'Google',
      success: res.ok,
      status: res.status,
      time: new Date().toISOString(),
    };
  } catch (err) {
    return {
      engine: 'Google',
      success: false,
      error: String(err).slice(0, 100),
      time: new Date().toISOString(),
    };
  }
}

/** Ping Bing — 通过 IndexNow 协议 */
async function pingBing(): Promise<PingResult> {
  // IndexNow — Bing + Yandex 支持的即时索引协议
  const indexNowUrl = 'https://www.bing.com/indexnow';
  const key = 'wcnews2026indexnowkey';
  const keyLocation = `${SITE_URL}/${key}.txt`;

  try {
    // Submit key URLs for indexing
    const urls = [
      SITE_URL,
      ...['saicheng', 'bifen', 'guanyun-yuce', 'meixi', 'c-luo', 'mubapei', 'zhongguo-dui', 'zhibo', 'jiqing', 'kaishi-shijian']
        .map(s => `${SITE_URL}/seo/shijie-bei-${s}`),
    ];

    const res = await fetch(indexNowUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        host: new URL(SITE_URL).host,
        key,
        keyLocation,
        urlList: urls.slice(0, 10), // Max 10 per submission
      }),
      signal: AbortSignal.timeout(10000),
    });

    return {
      engine: 'Bing (IndexNow)',
      success: res.ok,
      status: res.status,
      time: new Date().toISOString(),
    };
  } catch (err) {
    return {
      engine: 'Bing (IndexNow)',
      success: false,
      error: String(err).slice(0, 100),
      time: new Date().toISOString(),
    };
  }
}

/** 执行所有搜索引擎 ping（并发） */
export async function pingAllSearchEngines(): Promise<{
  results: PingResult[];
  summary: string;
}> {
  const results = await Promise.allSettled([
    pingGoogle(),
    pingBing(),
    // 额外：ping 百度（如果有的话）
    pingBaidu(),
  ]);

  const flatResults = results
    .filter((r): r is PromiseFulfilledResult<PingResult> => r.status === 'fulfilled')
    .map(r => r.value);

  // Keep last 100 ping records
  pingHistory = [...pingHistory, ...flatResults].slice(-100);

  const successCount = flatResults.filter(r => r.success).length;
  const summary = flatResults.length > 0
    ? `🔔 搜索引擎通知: ${successCount}/${flatResults.length} 成功 (${flatResults.map(r => r.engine).join(', ')})`
    : '🔔 搜索引擎通知: 全部失败';

  return { results: flatResults, summary };
}

/** Ping 百度（如果可用） */
async function pingBaidu(): Promise<PingResult> {
  try {
    const sitemapUrl = encodeURIComponent(`${SITE_URL}/sitemap.xml`);
    const res = await fetch(`https://ping.baidu.com/sitemap?site=${new URL(SITE_URL).host}&resource_name=sitemap&resource_value=${sitemapUrl}`, {
      method: 'GET',
      signal: AbortSignal.timeout(10000),
    });
    return {
      engine: '百度',
      success: res.ok,
      status: res.status,
      time: new Date().toISOString(),
    };
  } catch {
    return {
      engine: '百度',
      success: false,
      error: '百度 ping 不可用（可能需要百度站长平台验证）',
      time: new Date().toISOString(),
    };
  }
}

/** 获取 ping 历史 */
export function getPingHistory(): PingResult[] {
  return pingHistory.slice(-20); // Last 20
}

/** 生成 IndexNow key 文件内容 */
export function getIndexNowKeyFile(): string {
  return 'wcnews2026indexnowkey';
}
