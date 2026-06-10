'use client';

import { useState, useEffect, useCallback } from 'react';

interface HealthData {
  status: string; articleCount: number; lastArticleTime: string;
  categories: Record<string, number>; rssFeedsWorking: boolean;
  recentErrors: string[]; autoFixAttempts: number; uptime: number; recommendations: string[];
  performance?: { avgFetchTimeMs: number; isFast: boolean; cacheHitRate: string; pageLoadGrade: string };
}
interface SEOData {
  healthScore: number; keywordCoverage: number; missingKeywords: string[];
  topKeywords: { term: string; count: number }[]; recommendations: string[];
}
interface DedupData {
  health: { score: number; status: string; dedupRate: string; indexSize: number; layersActive: { layer: number; name: string; hits: number; active: boolean }[] };
  stats: { totalChecked: number; exactDups: number; titleDups: number; ngramDups: number; simhashDups: number; fingerprintDups: number; sourceDups: number; totalDiscarded: number; totalMerged: number };
  summary: string;
}

function AdminDashboard() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [seo, setSeo] = useState<SEOData | null>(null);
  const [dedup, setDedup] = useState<DedupData | null>(null);
  const [message, setMessage] = useState('');

  const fetchHealth = useCallback(async () => {
    try { const r = await fetch('/api/admin?action=health'); const d = await r.json(); if (d.health) setHealth(d.health); } catch {}
  }, []);
  const fetchSEO = useCallback(async () => {
    try { const r = await fetch('/api/admin?action=seo'); const d = await r.json(); if (d.seo) setSeo(d.seo); } catch {}
  }, []);
  const fetchDedup = useCallback(async () => {
    try { const r = await fetch('/api/admin?action=dedup'); const d = await r.json(); if (d.health) setDedup(d); } catch {}
  }, []);

  const doRefresh = useCallback(async () => {
    setMessage('刷新中...');
    try {
      const r = await fetch('/api/admin?action=refresh&key=admin2026');
      const d = await r.json();
      setMessage(d.success ? `✅ ${d.message}` : `❌ ${d.error}`);
    } catch { setMessage('❌ 失败'); }
    fetchHealth(); fetchSEO();
  }, [fetchHealth, fetchSEO]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchHealth(); fetchSEO(); fetchDedup(); }, [fetchHealth, fetchSEO, fetchDedup]);

  const seoScoreColor = (seo?.healthScore || 0) >= 80 ? 'text-green-600' : (seo?.healthScore || 0) >= 60 ? 'text-yellow-600' : 'text-red-600';

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">管理面板</h1>
          <p className="text-xs text-gray-400 mt-1">AI 自动维护 · SEO 优化</p>
        </div>
        <button onClick={() => { fetchHealth(); fetchSEO(); fetchDedup(); }} className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">🔄 刷新</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center"><div className="text-2xl font-bold text-gray-900">{health?.articleCount || '-'}</div><div className="text-xs text-gray-400">文章数</div></div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center"><div className={`text-2xl font-bold ${seoScoreColor}`}>{seo?.healthScore ?? '-'}</div><div className="text-xs text-gray-400">SEO分</div></div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center"><div className="text-2xl font-bold text-gray-900">{seo?.keywordCoverage ?? '-'}%</div><div className="text-xs text-gray-400">关键词覆盖</div></div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center"><div className="text-2xl font-bold text-gray-900">{health?.autoFixAttempts ?? 0}</div><div className="text-xs text-gray-400">自动修复</div></div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center"><div className="text-2xl font-bold text-gray-900">{dedup?.stats.totalDiscarded ?? '-'}</div><div className="text-xs text-gray-400">查重过滤</div></div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center"><div className={`text-2xl font-bold ${(dedup?.health.score || 100) >= 80 ? 'text-green-600' : 'text-yellow-600'}`}>{dedup?.health.dedupRate ?? '-'}</div><div className="text-xs text-gray-400">重复率</div></div>
      </div>

      <div className="flex gap-2 mb-4">
        <button onClick={doRefresh} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">🔄 刷新数据</button>
        <a href="/api/admin?action=full-check&key=admin2026" target="_blank" className="px-4 py-2 bg-gray-600 text-white rounded-lg text-sm hover:bg-gray-700">🔍 全面检查</a>
        <a href="/api/admin?action=self-heal" target="_blank" className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700">🩺 立即巡检</a>
      </div>

      {message && <div className="p-4 bg-gray-50 border rounded-lg text-sm text-gray-700 mb-4">{message}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
        {seo && (
          <div className="border border-blue-200 bg-blue-50 rounded-xl p-4">
            <h3 className="font-bold text-blue-700 mb-2">🔍 SEO</h3>
            <p className="text-blue-700">覆盖率: {seo.keywordCoverage}% · 缺失: {seo.missingKeywords.length}个</p>
            <div className="flex flex-wrap gap-1 mt-2">{seo.topKeywords.slice(0, 8).map(k => <span key={k.term} className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">{k.term}</span>)}</div>
          </div>
        )}
        {health && (
          <div className={`border rounded-xl p-4 ${health.status === 'healthy' ? 'border-green-200 bg-green-50' : 'border-yellow-200 bg-yellow-50'}`}>
            <h3 className={`font-bold ${health.status === 'healthy' ? 'text-green-700' : 'text-yellow-700'} mb-2`}>{health.status === 'healthy' ? '✅ 健康' : '⚠️ 注意'}</h3>
            <p className="text-xs text-gray-600">运行: {Math.floor(health.uptime / 3600)}h · RSS: {health.rssFeedsWorking ? '✅' : '❌'} · 分类: {Object.keys(health.categories).length}个</p>
            {health.performance && (
              <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-200">
                <span className={`text-xs px-1.5 py-0.5 rounded font-bold ${
                  health.performance.pageLoadGrade === 'A' ? 'bg-green-100 text-green-700' :
                  health.performance.pageLoadGrade === 'B' ? 'bg-blue-100 text-blue-700' :
                  health.performance.pageLoadGrade === 'C' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-red-100 text-red-700'
                }`}>⚡{health.performance.pageLoadGrade}</span>
                <span className="text-xs text-gray-400">{health.performance.avgFetchTimeMs}ms · {health.performance.cacheHitRate}</span>
              </div>
            )}
          </div>
        )}
        {dedup && (
          <div className="border border-purple-200 bg-purple-50 rounded-xl p-4">
            <h3 className="font-bold text-purple-700 mb-2">🔍 查重引擎 (6层)</h3>
            <p className="text-xs text-purple-700 mb-2">状态: {dedup.health.status === 'good' ? '✅' : '⚠️'} {dedup.summary}</p>
            <div className="grid grid-cols-3 gap-1 text-[10px] text-purple-600">
              {dedup.health.layersActive.slice(0, 6).map(l => (
                <span key={l.layer} className="bg-purple-100 px-1.5 py-0.5 rounded">L{l.layer}: {l.hits}次</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [key, setKey] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (key === 'admin2026' || key === (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('key') : '')) {
      setAuthenticated(true);
      setError('');
    } else {
      setError('密钥错误');
    }
  };

  // Check URL param on mount (SSR-safe)
  const [initialAuth] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('key') === 'admin2026';
  });

  const isAuthed = authenticated || initialAuth;

  if (!isAuthed) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-full max-w-sm mx-auto px-4">
          <div className="text-center mb-6">
            <div className="text-4xl mb-3">🔐</div>
            <h1 className="text-xl font-bold text-gray-900">管理员登录</h1>
            <p className="text-sm text-gray-400 mt-1">输入密钥进入管理面板</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-3">
            <input type="password" value={key} onChange={e => setKey(e.target.value)}
              placeholder="管理员密钥" autoFocus
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
            <button type="submit" className="w-full py-3 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors">
              进入
            </button>
            {error && <p className="text-red-500 text-xs text-center">{error}</p>}
          </form>
          <p className="text-xs text-gray-300 text-center mt-4">或访问 /admin?key=你的密钥</p>
        </div>
      </div>
    );
  }

  return <AdminDashboard />;
}
