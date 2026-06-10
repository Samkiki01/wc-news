import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { clearNewsCache, getAllNews } from '@/lib/news';
import { runHealthCheck, autoFix, logError } from '@/lib/maintenance';
import { analyzeSEO } from '@/lib/seo-auto';
import { runAllAgents } from '@/lib/ai-agents/orchestrator';
import { runContentPipeline } from '@/lib/ai-agents/content-pipeline';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Run content pipeline every 6 hours (not every cron run to conserve quota)
const PIPELINE_INTERVAL = 6; // hours
let lastPipelineRun = 0;

export async function GET() {
  const results: string[] = [];
  const now = Date.now();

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
    // Gemini only runs once per day (at 00:00 UTC) to stay within 20-50 quota
    const hour = new Date().getUTCHours();
    const runGemini = hour === 0 && !!(process.env.GEMINI_API_KEY);
    results.push(`[AI代理] 启动代理 (Gemini: ${runGemini ? '是' : '跳过，仅规则引擎'})...`);
    const aiReport = await runAllAgents(runGemini);
    results.push(...aiReport.summary.map(s => `[AI代理] ${s}`));

    // Step 4: Content pipeline (every 6 hours)
    const hoursSinceLast = (now - lastPipelineRun) / (1000 * 60 * 60);
    if (hoursSinceLast >= PIPELINE_INTERVAL) {
      results.push('[内容流水线] 启动Gemini洗稿+SEO优化+审核...');
      try {
        const allNews = await getAllNews();
        const pipelineReport = await runContentPipeline(allNews);
        lastPipelineRun = now;
        results.push(`[内容流水线] 处理${pipelineReport.processed}篇, 通过${pipelineReport.passed}, 拒绝${pipelineReport.rejected}, 用${pipelineReport.quotaUsed}次API`);
        // Clear cache so homepage shows rewritten articles
        clearNewsCache();
      } catch (err) {
        results.push(`[内容流水线] 失败: ${String(err)}`);
      }
    } else {
      results.push(`[内容流水线] 跳过 (${Math.round(hoursSinceLast)}h前刚运行)`);
    }

    // Step 5: SEO analysis
    const seo = await analyzeSEO();
    results.push(`[SEO] 健康分: ${seo.healthScore}, 覆盖: ${seo.keywordCoverage}%`);

    // Step 6: Clear + revalidate (triggers auto-publish on Vercel)
    clearNewsCache();
    revalidatePath('/', 'layout');
    results.push('[发布] 已触发Vercel自动部署更新');

    return NextResponse.json({
      success: true,
      health: { status: health.status, articles: health.articleCount },
      aiAgents: aiReport,
      seo: { score: seo.healthScore, coverage: `${seo.keywordCoverage}%`, missing: seo.missingKeywords.length },
      pipeline: { lastRun: lastPipelineRun ? new Date(lastPipelineRun).toISOString() : null, interval: `${PIPELINE_INTERVAL}h` },
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown';
    logError(msg);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
