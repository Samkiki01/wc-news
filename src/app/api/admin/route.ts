import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { clearNewsCache, getSiteStatus } from '@/lib/news';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const action = request.nextUrl.searchParams.get('action');

  if (action === 'refresh') {
    clearNewsCache();
    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true, message: '缓存已清除，页面将重新生成' });
  }

  if (action === 'status') {
    const status = await getSiteStatus();
    return NextResponse.json({ success: true, ...status });
  }

  return NextResponse.json({
    success: true,
    commands: {
      status: '/api/admin?action=status',
      refresh: '/api/admin?action=refresh',
      cron: '/api/cron',
    },
    maintenance: {
      local: [
        'cd wc-news',
        'npm run dev  (本地预览)',
        'npx tsx scripts/fetch-news.ts  (手动抓取新闻到本地)',
        'npx vercel deploy --prod --yes  (重新部署)',
      ],
      remote: [
        '访问 /api/admin?action=refresh 手动刷新缓存',
        'Vercel Cron 每小时自动运行 /api/cron',
        'Vercel Dashboard: https://vercel.com/samkiki/wc-news',
      ],
    },
  });
}
