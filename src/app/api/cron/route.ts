import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { clearNewsCache, getAllNews } from '@/lib/news';
import { runHealthCheck, autoFix, logError } from '@/lib/maintenance';
import { analyzeSEO } from '@/lib/seo-auto';
import { runAllAgents } from '@/lib/ai-agents/orchestrator';
import { runContentPipeline } from '@/lib/ai-agents/content-pipeline';
import { pingAllSearchEngines } from '@/lib/auto-ping';
import { SEO_PAGES } from '@/lib/seo-pages';
import { getPageContent } from '@/lib/seed-content';
import { getQuotaStatus, shouldRunAI } from '@/lib/ai-agents/ai-client';
import { runSelfHeal } from '@/lib/self-heal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 内容流水线每6小时运行一次（省配额）
const PIPELINE_INTERVAL = 6;
let lastPipelineRun = 0;

// 搜索引擎 ping 每3小时一次
const PING_INTERVAL = 3;
let lastPingTime = 0;

export async function GET() {
  const results: string[] = [];
  const now = Date.now();

  try {
    // ━━━━ 第0步: 全站巡检自愈 ━━━━
    results.push('🩺 全站巡检...');
    const healReport = await runSelfHeal();
    results.push(`   得分:${healReport.healthScore} · ${healReport.ok}OK ${healReport.errors}异常 ${healReport.slow}偏慢`);
    if (healReport.fixes.length > 0) {
      results.push(`   🔧 自动修复: ${healReport.fixes.join('; ')}`);
    }

    // ━━━━ 第1步: 健康检查 ━━━━
    results.push('🏥 健康检查...');
    const health = await runHealthCheck();
    results.push(`   状态: ${health.status}, 文章: ${health.articleCount}篇`);

    // ━━━━ 第2步: 自动修复 ━━━━
    if (health.status !== 'healthy') {
      const fix = await autoFix();
      results.push(`🔧 自动修复: ${fix.actions.join('; ')}`);
    }

    // ━━━━ 第3步: AI 代理（配额感知）━━━━
    const quota = getQuotaStatus();
    const hour = new Date().getUTCHours();

    // 规则引擎每次都跑（不消耗API配额）
    // Gemini深度学习: 仅在UTC 0点 + 配额充足时运行
    const canRunGemini = !!(process.env.GEMINI_API_KEY) && !quota.exhausted && quota.remaining >= 8;
    const runGemini = hour === 0 && canRunGemini;

    if (process.env.GEMINI_API_KEY) {
      results.push(`🤖 AI代理: 配额${quota.remaining}/${quota.limit} (${quota.percentUsed}%) → Gemini${runGemini ? '✅ 运行' : '⏭️ 跳过'}`);
    } else {
      results.push('🤖 AI代理: 规则引擎模式 (无API Key)');
    }

    const aiReport = await runAllAgents(runGemini);
    results.push(...aiReport.summary.map(s => `   ${s}`));

    // ━━━━ 第4步: 内容流水线（每6h + 配额充足）━━━━
    const hoursSincePipeline = (now - lastPipelineRun) / (1000 * 60 * 60);
    const canRunPipeline = !quota.exhausted && quota.remaining >= 8;

    if (hoursSincePipeline >= PIPELINE_INTERVAL && canRunPipeline) {
      results.push('📝 内容流水线启动...');
      try {
        const allNews = await getAllNews();
        const pipelineReport = await runContentPipeline(allNews);
        lastPipelineRun = now;
        results.push(`   处理${pipelineReport.processed}篇, 通过${pipelineReport.passed}, 拒绝${pipelineReport.rejected}, 用${pipelineReport.quotaUsed}次API`);
      } catch (err) {
        results.push(`   内容流水线失败: ${String(err).slice(0, 100)}`);
      }
    } else if (hoursSincePipeline < PIPELINE_INTERVAL) {
      results.push(`📝 内容流水线: 跳过 (${Math.round(hoursSincePipeline)}h前运行过)`);
    } else {
      results.push(`📝 内容流水线: 跳过 (配额不足: ${quota.remaining}次剩余, 需要≥8次)`);
    }

    // ━━━━ 第5步: SEO 分析 ━━━━
    const seo = await analyzeSEO();
    results.push(`🔍 SEO: 健康分${seo.healthScore}, 关键词覆盖${seo.keywordCoverage}%`);

    // ━━━━ 第6步: 种子内容检查（确保所有SEO页不空白）━━━━
    let seedPagesChecked = 0;
    let seedPagesNeeded = 0;
    for (const page of SEO_PAGES.slice(0, 10)) { // 每次检查前10个
      const seed = await getPageContent(page);
      seedPagesChecked++;
      if (seed.isSeed) seedPagesNeeded++;
    }
    if (seedPagesNeeded > 0) {
      results.push(`🌱 种子内容: ${seedPagesNeeded}/${seedPagesChecked}页需要补充静态内容`);
    }

    // ━━━━ 第7步: 自动通知搜索引擎（每3小时）━━━━
    const hoursSincePing = (now - lastPingTime) / (1000 * 60 * 60);
    if (hoursSincePing >= PING_INTERVAL) {
      const pingResult = await pingAllSearchEngines();
      results.push(pingResult.summary);
      lastPingTime = now;
    } else {
      results.push(`🔔 搜索引擎通知: 跳过 (${Math.round(hoursSincePing)}h前通知过)`);
    }

    // ━━━━ 第8步: 清除缓存 + 触发生成 ━━━━
    clearNewsCache();
    revalidatePath('/', 'layout');
    results.push('🚀 缓存已刷新，内容已发布');

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      summary: {
        health: { status: health.status, articles: health.articleCount },
        ai: aiReport.agents,
        seo: { score: seo.healthScore, coverage: `${seo.keywordCoverage}%` },
        pipeline: { lastRun: lastPipelineRun ? new Date(lastPipelineRun).toISOString() : null },
        seedContent: { checked: seedPagesChecked, needed: seedPagesNeeded },
        ping: { lastPing: lastPingTime ? new Date(lastPingTime).toISOString() : null },
      },
      results,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    logError(msg);
    return NextResponse.json(
      { success: false, error: msg, timestamp: new Date().toISOString() },
      { status: 500 }
    );
  }
}
