import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { clearNewsCache } from '@/lib/news';
import { runHealthCheck, autoFix, logError } from '@/lib/maintenance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const results: string[] = [];

  try {
    // Step 1: Health check
    results.push('[健康检查] 开始...');
    const health = await runHealthCheck();
    results.push(`[健康检查] 状态: ${health.status}, 文章: ${health.articleCount}篇`);

    // Step 2: Auto-fix if needed
    if (health.status !== 'healthy') {
      results.push('[自动修复] 检测到问题，启动修复...');
      const fix = await autoFix();
      results.push(`[自动修复] ${fix.actions.join('; ')}`);
    }

    // Step 3: Clear cache for fresh data
    clearNewsCache();
    results.push('[缓存] 已清除');

    // Step 4: Trigger revalidation
    revalidatePath('/', 'layout');
    results.push('[ISR] 已触发页面重新验证');

    return NextResponse.json({
      success: true,
      health,
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Unknown error';
    logError(errMsg);
    return NextResponse.json(
      { success: false, error: errMsg, timestamp: new Date().toISOString() },
      { status: 500 }
    );
  }
}
