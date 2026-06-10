import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { clearNewsCache, getSiteStatus, getAllNews } from '@/lib/news';
import { runHealthCheck, autoFix, getMaintenanceState } from '@/lib/maintenance';
import { analyzeSEO, getTrendingKeywords, getKeywordGapAnalysis } from '@/lib/seo-auto';
import { runAllAgents, getRunCount, getLastReport } from '@/lib/ai-agents/orchestrator';
import { getQuotaUsed } from '@/lib/ai-agents/gemini-agent';
import { getAIProvider, testConnection, getConnectionState, getQuotaStatus } from '@/lib/ai-agents/ai-client';
import { getPingHistory } from '@/lib/auto-ping';
import { getDedupStats, getDedupHealthReport } from '@/lib/dedup';
import { runSelfHeal, getLastSelfHealReport, getSelfHealStats } from '@/lib/self-heal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Simple admin key (set via env var, defaults to 'admin2026' for demo)
const ADMIN_KEY = process.env.ADMIN_KEY || 'admin2026';

function isAdmin(request: NextRequest): boolean {
  const key = request.nextUrl.searchParams.get('key') || request.headers.get('x-admin-key') || '';
  return key === ADMIN_KEY;
}

export async function GET(request: NextRequest) {
  const action = request.nextUrl.searchParams.get('action');

  // Public actions (no auth needed)
  if (action === 'status') {
    const status = await getSiteStatus();
    const maintenance = getMaintenanceState();
    return NextResponse.json({ success: true, ...status, maintenance });
  }

  if (action === 'health') {
    const health = await runHealthCheck();
    return NextResponse.json({ success: true, health });
  }

  if (action === 'ping') {
    const history = getPingHistory();
    return NextResponse.json({
      success: true,
      history,
      lastPing: history[0] || null,
      totalPings: history.length,
    });
  }

  if (action === 'dedup') {
    const dedupStats = getDedupStats();
    const health = getDedupHealthReport();
    return NextResponse.json({
      success: true,
      engine: '6层查重引擎',
      stats: dedupStats,
      health,
      summary: `查重率: ${health.dedupRate}, 索引: ${health.indexSize}篇, 状态: ${health.status}`,
    });
  }

  if (action === 'self-heal') {
    const report = await runSelfHeal();
    const healStats = getSelfHealStats();
    return NextResponse.json({
      success: true,
      report,
      stats: healStats,
      summary: `巡检: ${report.totalChecked}页 · ${report.ok}OK · ${report.errors}异常 · 修复${report.fixes.length}项 · 健康分${report.healthScore}`,
    });
  }

  if (action === 'self-heal-status') {
    const lastReport = getLastSelfHealReport();
    const stats = getSelfHealStats();
    return NextResponse.json({
      success: true,
      lastReport,
      stats,
    });
  }

  if (action === 'seo') {
    const seo = await analyzeSEO();
    const trending = await getTrendingKeywords();
    const gaps = getKeywordGapAnalysis(seo.keywordDensity);
    return NextResponse.json({
      success: true,
      seo: {
        healthScore: seo.healthScore,
        keywordCoverage: seo.keywordCoverage,
        missingKeywords: seo.missingKeywords,
        topKeywords: seo.topKeywords,
        recommendations: seo.recommendations,
        trending,
        gaps,
      },
    });
  }

  if (action === 'ai') {
    const report = await runAllAgents();
    return NextResponse.json({ success: true, aiAgents: report, runCount: getRunCount() });
  }

  if (action === 'gemini-status') {
    const provider = getAIProvider();
    const connResult = await testConnection();
    const connState = getConnectionState();
    const quota = getQuotaStatus();
    const lastReport = getLastReport();

    return NextResponse.json({
      // 新状态字段 — 区分密钥问题 vs 配额问题
      state: connState.state,
      stateLabel: connState.label,
      stateIcon: connState.icon,
      stateDescription: connState.description,
      connected: connResult.ok,
      liveTestOk: connResult.ok,
      liveTestResponse: connResult.ok ? 'OK' : null,
      liveTestError: connResult.error || null,
      hasKey: provider.configured,
      keyPreview: provider.provider,
      authType: provider.authType,
      model: provider.model,
      lastRun: lastReport?.timestamp || null,
      quotaUsed: quota.used,
      quotaLimit: quota.limit,
      quotaRemaining: quota.remaining,
      quotaPercent: quota.percentUsed,
      quotaExhausted: quota.exhausted,
      quotaResetsAt: quota.resetsAt,
      analyses: lastReport?.agents?.gemini?.configured ? { hasData: true } : null,
      pipeline: null,
      agentsSummary: lastReport?.summary || [],
      runCount: getRunCount(),
      errors: connResult.error ? [connResult.error] : [],
    });
  }

  if (action === 'gemini-run-now') {
    if (!isAdmin(request)) {
      return NextResponse.json({ success: false, error: '需要管理员密钥' }, { status: 401 });
    }
    clearNewsCache();
    const report = await runAllAgents();
    const seo = await analyzeSEO();
    revalidatePath('/', 'layout');
    return NextResponse.json({
      success: true,
      message: 'Gemini 已运行完成',
      gemini: report.agents.gemini,
      seo: { score: seo.healthScore, coverage: seo.keywordCoverage },
      summary: report.summary,
    });
  }

  // Admin-only actions
  if (!isAdmin(request)) {
    return NextResponse.json({
      success: false,
      error: '需要管理员密钥。使用 ?key=admin2026 或在请求头设置 x-admin-key',
      hint: '你仍然可以查看公开状态: /api/admin?action=status | /api/admin?action=seo | /api/admin?action=ai',
    }, { status: 401 });
  }

  if (action === 'refresh') {
    clearNewsCache();
    revalidatePath('/', 'layout');
    const news = await getAllNews();
    return NextResponse.json({
      success: true,
      message: '缓存已清除，页面已刷新',
      articleCount: news.length,
    });
  }

  if (action === 'fix') {
    const result = await autoFix();
    return NextResponse.json({ success: true, ...result });
  }

  if (action === 'full-check') {
    const health = await runHealthCheck();
    const fix = health.status !== 'healthy' ? await autoFix() : null;
    const status = await getSiteStatus();
    return NextResponse.json({
      success: true,
      health,
      autoFix: fix,
      status,
      maintenance: getMaintenanceState(),
    });
  }

  // Default: show available commands
  return NextResponse.json({
    admin: true,
    publicEndpoints: {
      status: '/api/admin?action=status',
      health: '/api/admin?action=health',
    },
    adminEndpoints: {
      refresh: '/api/admin?action=refresh&key=ADMIN_KEY',
      fix: '/api/admin?action=fix&key=ADMIN_KEY',
      fullCheck: '/api/admin?action=full-check&key=ADMIN_KEY',
    },
    maintenance: getMaintenanceState(),
    tips: [
      'Cron 每小时自动运行健康检查 + 修复',
      '首页实时抓取最新中文新闻（无缓存）',
      '访问 /admin 查看管理面板',
    ],
  });
}
