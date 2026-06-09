import { NextRequest, NextResponse } from 'next/server';
import { searchNews } from '@/lib/news';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q') || '';
  const trimmed = query.trim();

  if (!trimmed) {
    return NextResponse.json({ results: [] });
  }

  const results = await searchNews(trimmed);

  const lightResults = results.map((item) => ({
    id: item.id,
    title: item.title,
    slug: item.slug,
    summary: item.summary,
    sourceName: item.sourceName,
    imageUrl: item.imageUrl,
    category: item.category,
    tags: item.tags,
    publishedAt: item.publishedAt,
  }));

  return NextResponse.json({ results: lightResults });
}
