import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { clearNewsCache } from '@/lib/news';
import { runHealthCheck, autoFix, logError } from '@/lib/maintenance';
import { analyzeSEO } from '@/lib/seo-auto';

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
      results.push('[自动修复] 启动修复...');
      const fix = await autoFix();
      results.push(`[自动修复] ${fix.actions.join('; ')}`);
    }

    // Step 3: SEO auto-analysis
    results.push('[SEO优化] 分析关键词覆盖率...');
    const seo = await analyzeSEO();
    results.push(`[SEO优化] 健康分: ${seo.healthScore}/100, 关键词覆盖: ${seo.keywordCoverage}%`);
    if (seo.missingKeywords.length > 0) {
      results.push(`[SEO优化] 未覆盖高优先级关键词: ${seo.missingKeywords.slice(0, 5).join(', ')}`);
    }
    if (seo.recommendations.length > 0) {
      results.push(`[SEO优化] 建议: ${seo.recommendations[0]}`);
    }

    // Step 4: Clear cache for fresh data
    clearNewsCache();
    results.push('[缓存] 已清除');

    // Step 5: Trigger ISR
    revalidatePath('/', 'layout');
    results.push('[ISR] 已触发重新验证');

    return NextResponse.json({
      success: true,
      health: { status: health.status, articleCount: health.articleCount },
      seo: { score: seo.healthScore, coverage: `${seo.keywordCoverage}%`, missingCount: seo.missingKeywords.length },
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Unknown error';
    logError(errMsg);
    return NextResponse.json(
      { success: false, error: errMsg },
      { status: 500 }
    );
  }
}
