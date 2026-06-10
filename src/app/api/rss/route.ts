import { NextResponse } from 'next/server';
import { getAllNews } from '@/lib/news';
import { SITE_NAME, SITE_DESCRIPTION, SITE_URL } from '@/lib/constants';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const items = await getAllNews();
  const latest = items.slice(0, 50);

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE_NAME}</title>
    <link>${SITE_URL}</link>
    <description>${SITE_DESCRIPTION}</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/api/rss" rel="self" type="application/rss+xml"/>
    <image>
      <url>${SITE_URL}/og-image.png</url>
      <title>${SITE_NAME}</title>
      <link>${SITE_URL}</link>
    </image>
    ${latest.map(item => `
    <item>
      <title><![CDATA[${item.title}]]></title>
      <link>${SITE_URL}/news/${item.id}</link>
      <guid isPermaLink="true">${SITE_URL}/news/${item.id}</guid>
      <description><![CDATA[${item.summary}]]></description>
      <category>${item.category}</category>
      <pubDate>${new Date(item.publishedAt).toUTCString()}</pubDate>
      <source url="${item.sourceUrl}">${item.sourceName}</source>
    </item>`).join('')}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=600',
    },
  });
}
