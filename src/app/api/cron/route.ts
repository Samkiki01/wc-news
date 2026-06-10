import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { clearNewsCache } from '@/lib/news';
import { runHealthCheck, autoFix, logError } from '@/lib/maintenance';
import { analyzeSEO } from '@/lib/seo-auto';
import { runAllAgents } from '@/lib/ai-agents/orchestrator';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const results: string[] = [];

  try {
    // Step 1: Health check
    results.push('[健康检查] 开始...');
    const health = await runHealthCheck();
    results.push(`[健康检查] ${health.status}, ${health.articleCount}篇`);

    // Step 2: Auto-fix
    if (health.status !== 'healthy') {
      const fix = await autoFix();
      results.push(`[自动修复] ${fix.actions.join('; ')}`);
    }

    // Step 3: Run ALL AI agents
    results.push('[AI代理] 启动全部AI代理...');
    const aiReport = await runAllAgents();
    results.push(...aiReport.summary.map(s => `[AI代理] ${s}`));

    // Step 4: SEO analysis
    const seo = await analyzeSEO();
    results.push(`[SEO] 健康分: ${seo.healthScore}, 覆盖: ${seo.keywordCoverage}%`);

    // Step 5: Clear + revalidate
    clearNewsCache();
    revalidatePath('/', 'layout');

    return NextResponse.json({
      success: true,
      health: { status: health.status, articles: health.articleCount },
      aiAgents: aiReport,
      seo: { score: seo.healthScore, coverage: `${seo.keywordCoverage}%`, missing: seo.missingKeywords.length },
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown';
    logError(msg);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
