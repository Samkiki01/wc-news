'use client';

import { useState, useEffect, useCallback } from 'react';

interface HealthData {
  status: string;
  articleCount: number;
  lastArticleTime: string;
  categories: Record<string, number>;
  rssFeedsWorking: boolean;
  recentErrors: string[];
  autoFixAttempts: number;
  uptime: number;
  recommendations: string[];
}

interface SEOData {
  healthScore: number;
  keywordCoverage: number;
  missingKeywords: string[];
  topKeywords: { term: string; count: number }[];
  recommendations: string[];
}

export default function AdminPage() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [seo, setSeo] = useState<SEOData | null>(null);
  const [loading, setLoading] = useState(true);
  const [seoLoading, setSeoLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [adminKey, setAdminKey] = useState('');

  const fetchHealth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin?action=health');
      const data = await res.json();
      if (data.health) setHealth(data.health);
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  const fetchSEO = useCallback(async () => {
    setSeoLoading(true);
    try {
      const res = await fetch('/api/admin?action=seo');
      const data = await res.json();
      if (data.seo) setSeo(data.seo);
    } catch { /* ignore */ }
    setSeoLoading(false);
  }, []);

  const doRefresh = useCallback(async () => {
    setMessage('刷新中...');
    try {
      const key = adminKey || 'admin2026';
      const res = await fetch(`/api/admin?action=refresh&key=${key}`);
      const data = await res.json();
      setMessage(data.success ? `✅ ${data.message}` : `❌ ${data.error}`);
    } catch { setMessage('❌ 请求失败'); }
    fetchHealth();
    fetchSEO();
  }, [adminKey, fetchHealth, fetchSEO]);

  const doFix = useCallback(async () => {
    setMessage('修复中...');
    try {
      const key = adminKey || 'admin2026';
      const res = await fetch(`/api/admin?action=fix&key=${key}`);
      const data = await res.json();
      setMessage(data.success ? `🔧 ${data.actions?.join('; ')}` : `❌ ${data.error}`);
    } catch { setMessage('❌ 请求失败'); }
    fetchHealth();
  }, [adminKey, fetchHealth]);

  useEffect(() => { fetchHealth(); fetchSEO(); }, [fetchHealth, fetchSEO]);

  const statusColor = health?.status === 'healthy' ? 'text-green-600' : health?.status === 'degraded' ? 'text-yellow-600' : 'text-red-600';
  const statusBg = health?.status === 'healthy' ? 'bg-green-50 border-green-200' : health?.status === 'degraded' ? 'bg-yellow-50 border-yellow-200' : 'bg-red-50 border-red-200';
  const seoScoreColor = (seo?.healthScore || 0) >= 80 ? 'text-green-600' : (seo?.healthScore || 0) >= 60 ? 'text-yellow-600' : 'text-red-600';

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">⚙️ 管理面板</h1>
          <p className="text-sm text-gray-400 mt-1">AI 自动维护 · SEO 优化 · 管理员控制台</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { fetchHealth(); fetchSEO(); }} className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">
            🔄 刷新全部
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-gray-900">{health?.articleCount || '-'}</div>
          <div className="text-xs text-gray-400">文章总数</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
          <div className={`text-2xl font-bold ${seoScoreColor}`}>{seo?.healthScore ?? '-'}</div>
          <div className="text-xs text-gray-400">SEO 健康分</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-gray-900">{seo?.keywordCoverage ?? '-'}%</div>
          <div className="text-xs text-gray-400">关键词覆盖</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-gray-900">{health?.autoFixAttempts ?? 0}</div>
          <div className="text-xs text-gray-400">自动修复</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Health Card */}
        {health && (
          <div className={`border rounded-xl p-5 ${statusBg}`}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">{health.status === 'healthy' ? '✅' : health.status === 'degraded' ? '⚠️' : '❌'}</span>
              <h2 className={`font-bold ${statusColor}`}>
                {health.status === 'healthy' ? '系统健康' : health.status === 'degraded' ? '部分降级' : '系统异常'}
              </h2>
            </div>
            <div className="text-sm text-gray-500 space-y-1">
              <p>运行: {Math.floor(health.uptime / 3600)}h {Math.floor((health.uptime % 3600) / 60)}m</p>
              <p>RSS: {health.rssFeedsWorking ? '✅ 连通' : '❌ 断开'}</p>
              <p>分类: {Object.keys(health.categories).length} 个活跃</p>
            </div>
            {health.recommendations.length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-200">
                <p className="text-xs font-medium text-gray-600 mb-1">建议:</p>
                {health.recommendations.map((r, i) => (
                  <p key={i} className="text-xs text-gray-500">💡 {r}</p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SEO Card */}
        {seo && (
          <div className="border border-blue-200 bg-blue-50 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">🔍</span>
              <h2 className="font-bold text-blue-700">SEO 分析</h2>
            </div>
            <div className="text-sm text-gray-600 space-y-1 mb-3">
              <p>关键词覆盖率: <strong>{seo.keywordCoverage}%</strong></p>
              <p>未覆盖高优先级词: <strong>{seo.missingKeywords.length} 个</strong></p>
            </div>

            {/* Top Keywords */}
            {seo.topKeywords.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-medium text-gray-600 mb-1">热门关键词:</p>
                <div className="flex flex-wrap gap-1">
                  {seo.topKeywords.slice(0, 10).map((kw) => (
                    <span key={kw.term} className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">
                      {kw.term} <span className="text-blue-400">({kw.count})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Missing Keywords */}
            {seo.missingKeywords.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-medium text-red-600 mb-1">缺失关键词:</p>
                <div className="flex flex-wrap gap-1">
                  {seo.missingKeywords.slice(0, 8).map((kw) => (
                    <span key={kw} className="px-2 py-0.5 bg-red-100 text-red-600 rounded text-xs">{kw}</span>
                  ))}
                </div>
              </div>
            )}

            {seo.recommendations.length > 0 && (
              <div className="pt-3 border-t border-blue-200">
                {seo.recommendations.map((r, i) => (
                  <p key={i} className="text-xs text-blue-700">💡 {r}</p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="border border-gray-200 rounded-xl p-4">
          <h3 className="font-semibold text-gray-900 mb-3">🔑 管理员操作</h3>
          <input
            type="text" placeholder="管理员密钥 (默认: admin2026)"
            value={adminKey} onChange={(e) => setAdminKey(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-3"
          />
          <div className="grid grid-cols-2 gap-2">
            <button onClick={doRefresh} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition-colors">
              🔄 刷新数据
            </button>
            <button onClick={doFix} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors">
              🔧 AI 修复
            </button>
            <button onClick={fetchSEO} className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 transition-colors">
              📊 SEO 分析
            </button>
            <a href="/api/admin?action=full-check&key=admin2026" target="_blank" className="px-4 py-2 bg-gray-600 text-white rounded-lg text-sm hover:bg-gray-700 transition-colors text-center">
              🔍 全面检查
            </a>
          </div>
        </div>

        <div className="border border-gray-200 rounded-xl p-4">
          <h3 className="font-semibold text-gray-900 mb-3">🤖 自动化任务 (每小时)</h3>
          <ul className="text-sm text-gray-500 space-y-1.5">
            <li>✅ 健康检查 — 文章数/分类/RSS连通</li>
            <li>✅ 自动修复 — 清缓存/重试/恢复</li>
            <li>✅ SEO 分析 — 关键词覆盖/缺失/建议</li>
            <li>✅ 关键词优化 — 动态 meta/OG/twitter</li>
            <li>✅ 结构化数据 — JSON-LD NewsArticle</li>
            <li>✅ Sitemap 更新 — 自动包含所有文章</li>
          </ul>
          <p className="text-xs text-gray-400 mt-3 pt-3 border-t border-gray-100">
            Cron: <code className="bg-gray-100 px-1 rounded">/api/cron</code> · 每小时 · Vercel 自动执行
          </p>
        </div>
      </div>

      {message && (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 mb-6">
          {message}
        </div>
      )}

      {/* Quick Links */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
        <a href="/" className="text-center px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">🏠 首页</a>
        <a href="/api/admin?action=status" target="_blank" className="text-center px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">📊 状态</a>
        <a href="/api/admin?action=seo" target="_blank" className="text-center px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">🔍 SEO</a>
        <a href="/sitemap.xml" target="_blank" className="text-center px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">🗺️ Sitemap</a>
        <a href="https://vercel.com/samkiki/wc-news" target="_blank" className="text-center px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">▲ Vercel</a>
      </div>

      <p className="text-center text-xs text-gray-300 mt-8">
        2026 世界杯新闻 · AI SEO 自动化 · 管理员专用
      </p>
    </div>
  );
}
