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

export default function AdminPage() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [adminKey, setAdminKey] = useState('');

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin?action=status');
      const data = await res.json();
      if (data.health) setHealth(data.health);
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  const fetchHealth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin?action=health');
      const data = await res.json();
      if (data.health) setHealth(data.health);
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  const doRefresh = useCallback(async () => {
    setMessage('刷新中...');
    try {
      const key = adminKey || 'admin2026';
      const res = await fetch(`/api/admin?action=refresh&key=${key}`);
      const data = await res.json();
      setMessage(data.success ? `✅ ${data.message} (${data.articleCount}篇)` : `❌ ${data.error}`);
    } catch { setMessage('❌ 请求失败'); }
    fetchStatus();
  }, [adminKey, fetchStatus]);

  const doFix = useCallback(async () => {
    setMessage('修复中...');
    try {
      const key = adminKey || 'admin2026';
      const res = await fetch(`/api/admin?action=fix&key=${key}`);
      const data = await res.json();
      setMessage(data.success ? `🔧 ${data.actions?.join('; ')}` : `❌ ${data.error}`);
    } catch { setMessage('❌ 请求失败'); }
    fetchStatus();
  }, [adminKey, fetchStatus]);

  useEffect(() => { fetchHealth(); }, [fetchHealth]);

  const statusColor = health?.status === 'healthy' ? 'text-green-600' : health?.status === 'degraded' ? 'text-yellow-600' : 'text-red-600';
  const statusBg = health?.status === 'healthy' ? 'bg-green-50 border-green-200' : health?.status === 'degraded' ? 'bg-yellow-50 border-yellow-200' : 'bg-red-50 border-red-200';

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">⚙️ 管理面板</h1>
          <p className="text-sm text-gray-400 mt-1">AI 自动维护系统 · 管理员控制台</p>
        </div>
        <button
          onClick={fetchHealth}
          className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
        >
          🔄 刷新
        </button>
      </div>

      {/* Status Card */}
      {health && (
        <div className={`border rounded-xl p-6 mb-6 ${statusBg}`}>
          <div className="flex items-center gap-3 mb-4">
            <span className={`text-4xl ${health.status === 'healthy' ? '' : 'animate-pulse'}`}>
              {health.status === 'healthy' ? '✅' : health.status === 'degraded' ? '⚠️' : '❌'}
            </span>
            <div>
              <h2 className={`text-lg font-bold ${statusColor}`}>
                {health.status === 'healthy' ? '系统健康' : health.status === 'degraded' ? '部分降级' : '系统异常'}
              </h2>
              <p className="text-sm text-gray-500">
                运行时间: {Math.floor(health.uptime / 3600)}时{Math.floor((health.uptime % 3600) / 60)}分
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="bg-white rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-gray-900">{health.articleCount}</div>
              <div className="text-xs text-gray-400">文章总数</div>
            </div>
            <div className="bg-white rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-gray-900">{Object.keys(health.categories).length}</div>
              <div className="text-xs text-gray-400">活跃分类</div>
            </div>
            <div className="bg-white rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-gray-900">{health.autoFixAttempts}</div>
              <div className="text-xs text-gray-400">自动修复次数</div>
            </div>
            <div className="bg-white rounded-lg p-3 text-center">
              <div className={`text-2xl font-bold ${health.rssFeedsWorking ? 'text-green-600' : 'text-red-600'}`}>
                {health.rssFeedsWorking ? '✓' : '✗'}
              </div>
              <div className="text-xs text-gray-400">RSS 连通</div>
            </div>
          </div>

          {/* Categories breakdown */}
          <div className="bg-white rounded-lg p-4 mb-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">分类分布</h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(health.categories).map(([cat, count]) => (
                <span key={cat} className="px-2.5 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">
                  {cat}: {count}
                </span>
              ))}
            </div>
          </div>

          {/* Recommendations */}
          {health.recommendations.length > 0 && (
            <div className="bg-white rounded-lg p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">建议</h3>
              <ul className="text-sm text-gray-500 space-y-1">
                {health.recommendations.map((r, i) => (
                  <li key={i}>💡 {r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="border border-gray-200 rounded-xl p-4">
          <h3 className="font-semibold text-gray-900 mb-3">🔑 管理员操作</h3>
          <input
            type="text"
            placeholder="管理员密钥 (默认: admin2026)"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-3"
          />
          <div className="flex gap-2">
            <button onClick={doRefresh} className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition-colors">
              刷新数据
            </button>
            <button onClick={doFix} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors">
              AI 修复
            </button>
          </div>
        </div>

        <div className="border border-gray-200 rounded-xl p-4">
          <h3 className="font-semibold text-gray-900 mb-3">🤖 AI 自动维护</h3>
          <ul className="text-sm text-gray-500 space-y-2">
            <li>⏰ 每小时自动健康检查</li>
            <li>🔧 发现问题自动修复</li>
            <li>🔄 首页实时抓取中文新闻</li>
            <li>📊 状态监控 + 日志记录</li>
            <li>🛡️ 管理员密钥保护敏感操作</li>
          </ul>
          <div className="mt-3 pt-3 border-t border-gray-100">
            <p className="text-xs text-gray-400">
              Cron: <code className="bg-gray-100 px-1 rounded">/api/cron</code> 每小时运行 · Vercel Dashboard
            </p>
          </div>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700">
          {message}
        </div>
      )}

      {/* Quick Links */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
        <a href="/" className="text-center px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">🏠 首页</a>
        <a href="/api/admin?action=status" target="_blank" className="text-center px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">📊 API 状态</a>
        <a href="/api/admin?action=health" target="_blank" className="text-center px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">🏥 健康检查</a>
        <a href="https://vercel.com/samkiki/wc-news" target="_blank" className="text-center px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">▲ Vercel</a>
      </div>

      <p className="text-center text-xs text-gray-300 mt-8">
        2026 世界杯新闻 · AI 自动维护系统 · 管理员专用
      </p>
    </div>
  );
}
