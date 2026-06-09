import { NextRequest, NextResponse } from 'next/server';
import { getAllNews, getNewsById, getNewsByCategory, searchNews } from '@/lib/news';
import type { Category } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const action = request.nextUrl.searchParams.get('action') || 'list';
  const page = parseInt(request.nextUrl.searchParams.get('page') || '1');
  const limit = parseInt(request.nextUrl.searchParams.get('limit') || '20');
  const id = request.nextUrl.searchParams.get('id');
  const category = request.nextUrl.searchParams.get('category');
  const query = request.nextUrl.searchParams.get('q');

  try {
    // News list (paginated)
    if (action === 'list') {
      const all = await getAllNews();
      const start = (page - 1) * limit;
      const items = all.slice(start, start + limit).map(lightweight);
      return NextResponse.json({
        success: true,
        data: {
          items,
          total: all.length,
          page,
          limit,
          hasMore: start + limit < all.length,
        },
      });
    }

    // Single article detail
    if (action === 'detail' && id) {
      const item = await getNewsById(id);
      if (!item) return NextResponse.json({ success: false, error: '文章未找到' }, { status: 404 });
      return NextResponse.json({ success: true, data: item });
    }

    // Category filter
    if (action === 'category' && category) {
      const cat = category as Category;
      if (!CATEGORIES[cat]) return NextResponse.json({ success: false, error: '无效分类' }, { status: 400 });
      const items = (await getNewsByCategory(cat)).map(lightweight);
      return NextResponse.json({ success: true, data: { category: cat, name: CATEGORIES[cat].name, items } });
    }

    // Search
    if (action === 'search' && query) {
      const items = (await searchNews(query)).slice(0, 50).map(lightweight);
      return NextResponse.json({ success: true, data: { query, items } });
    }

    // Categories list
    if (action === 'categories') {
      return NextResponse.json({
        success: true,
        data: Object.entries(CATEGORIES).map(([key, val]) => ({ key, ...val })),
      });
    }

    return NextResponse.json({ success: false, error: '无效请求' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '服务器错误' },
      { status: 500 }
    );
  }
}

function lightweight(item: { id: string; title: string; summary: string; sourceName: string; category: string; tags: string[]; publishedAt: string }) {
  return {
    id: item.id,
    title: item.title,
    summary: item.summary,
    sourceName: item.sourceName,
    category: item.category,
    tags: item.tags,
    publishedAt: item.publishedAt,
  };
}
