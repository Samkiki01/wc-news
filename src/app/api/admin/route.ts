import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { clearNewsCache, getSiteStatus, getAllNews } from '@/lib/news';
import { runHealthCheck, autoFix, getMaintenanceState } from '@/lib/maintenance';
import { analyzeSEO, getTrendingKeywords, getKeywordGapAnalysis } from '@/lib/seo-auto';
import { runAllAgents, getRunCount, getLastReport } from '@/lib/ai-agents/orchestrator';
import { getQuotaUsed } from '@/lib/ai-agents/gemini-agent';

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
    const key = process.env.GEMINI_API_KEY;
    const hasKey = !!key;

    // Live test: actually ping Gemini to confirm it works
    let liveTest: { ok: boolean; error?: string; response?: string } = { ok: false };
    if (hasKey) {
      try {
        const testRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${key}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: 'Say "Gemini OK" in Chinese' }] }],
              generationConfig: { maxOutputTokens: 10 },
            }),
            signal: AbortSignal.timeout(5000),
          }
        );
        if (testRes.ok) {
          const data = await testRes.json() as any;
          liveTest = { ok: true, response: data.candidates?.[0]?.content?.parts?.[0]?.text || 'OK' };
        } else {
          const errText = await testRes.text();
          liveTest = { ok: false, error: `HTTP ${testRes.status}: ${errText.slice(0, 100)}` };
        }
      } catch (e) {
        liveTest = { ok: false, error: String(e).slice(0, 100) };
      }
    }

    const lastReport = getLastReport();
    const quota = getQuotaUsed();

    return NextResponse.json({
      connected: liveTest.ok,
      liveTestOk: liveTest.ok,
      liveTestResponse: liveTest.response,
      liveTestError: liveTest.error || null,
      hasKey,
      keyPreview: hasKey ? `${key!.slice(0, 6)}...${key!.slice(-4)}` : '未设置',
      model: hasKey ? 'gemini-2.5-flash-lite (免费)' : '未配置',
      lastRun: lastReport?.timestamp || null,
      quotaUsed: quota,
      quotaLimit: 1500,
      quotaPercent: Math.round((quota / 1500) * 100),
      analyses: lastReport?.agents?.gemini?.configured ? { hasData: true } : null,
      pipeline: null,
      agentsSummary: lastReport?.summary || [],
      runCount: getRunCount(),
      errors: liveTest.ok ? [] : [liveTest.error || '未知错误'],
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
