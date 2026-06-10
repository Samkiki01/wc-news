'use client';

import { useState, useEffect, useCallback } from 'react';

interface GeminiStatus {
  connected: boolean;
  liveTestOk: boolean;
  liveTestResponse: string;
  liveTestError: string | null;
  hasKey: boolean;
  keyPreview: string;
  model: string;
  lastRun: string | null;
  quotaUsed: number;
  quotaLimit: number;
  quotaPercent: number;
  analyses: {
    trends: string;
    seoStrategy: string[];
    qualityFindings: { good: number; improve: number; poor: number };
    categoryInsights: Record<string, string>;
    security: { threatsFound: number; riskLevel: string; aiVerdict: string };
  } | null;
  pipeline: {
    lastRun: string | null;
    processed: number;
    passed: number;
    rejected: number;
    details: { title: string; passed: boolean; score: number }[];
  } | null;
  agentsSummary: string[];
  errors: string[];
}

export default function GeminiStatusPage() {
  const [status, setStatus] = useState<GeminiStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin?action=gemini-status');
      if (!res.ok) throw new Error('API 请求失败');
      const data = await res.json();
      setStatus(data);
    } catch (e) {
      setError(String(e));
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchStatus(); }, [fetchStatus]);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="text-center"><div className="animate-spin text-4xl mb-4">⚽</div><p className="text-gray-400">加载中...</p></div></div>;
  if (error) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="text-center text-red-500">{error}</div></div>;
  if (!status) return null;

  const quotaColor = status.quotaPercent > 80 ? 'text-red-500' : status.quotaPercent > 50 ? 'text-yellow-500' : 'text-green-500';

  return (
    <div className="max-w-4xl mx-auto px-5 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            🧠 Gemini 状态
            {status.liveTestOk ? (
              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-normal">已连接</span>
            ) : status.hasKey ? (
              <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-normal">密钥错误</span>
            ) : (
              <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-normal">未配置</span>
            )}
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            {status.model} · 密钥: {status.keyPreview} · 最后运行: {status.lastRun ? new Date(status.lastRun).toLocaleString('zh-CN') : '等待整点触发...'}
          </p>
          {status.liveTestResponse && (
            <p className="text-xs text-green-600 mt-1">✅ 实时测试: "{status.liveTestResponse}"</p>
          )}
          {status.liveTestError && (
            <p className="text-xs text-red-500 mt-1">❌ 实时测试失败: {status.liveTestError}</p>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={fetchStatus} className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">🔄 刷新</button>
          <button onClick={async () => { setLoading(true); try { const r = await fetch('/api/admin?action=gemini-run-now&key=admin2026'); const d = await r.json(); if (d.success) { setTimeout(fetchStatus, 3000); } else { setError(d.error); } } catch(e) { setError(String(e)); } setLoading(false); }} className="px-4 py-2 text-sm bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors">▶️ 立即运行</button>
          <a href="/admin?key=admin2026" className="px-4 py-2 text-sm text-gray-400 hover:text-gray-600 rounded-lg transition-colors">🔑 管理</a>
        </div>
      </div>

      {/* Quota Bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">今日 API 用量</span>
          <span className={`text-sm font-bold ${quotaColor}`}>{status.quotaUsed} / {status.quotaLimit}</span>
        </div>
        <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${status.quotaPercent > 80 ? 'bg-red-500' : status.quotaPercent > 50 ? 'bg-yellow-500' : 'bg-green-500'}`}
            style={{ width: `${Math.min(status.quotaPercent, 100)}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-2">{status.quotaPercent}% 已使用 (每天 0:00 重置)</p>
      </div>

      {/* Analysis Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Trend Analysis */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-900 mb-2">🔥 趋势分析</h3>
          <p className="text-xs text-gray-500 leading-relaxed">{status.analyses?.trends || '等待首次运行...'}</p>
        </div>

        {/* Security */}
        <div className={`border rounded-xl p-4 ${status.analyses?.security?.riskLevel === 'high' ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'}`}>
          <h3 className="text-sm font-semibold text-gray-900 mb-2">🛡️ 安全扫描</h3>
          <p className="text-xs leading-relaxed">
            {status.analyses?.security?.aiVerdict || '等待首次运行...'}
          </p>
          {status.analyses?.security && (
            <div className="flex gap-3 mt-2 text-xs text-gray-500">
              <span>威胁: {status.analyses.security.threatsFound}</span>
              <span>风险: {status.analyses.security.riskLevel}</span>
            </div>
          )}
        </div>

        {/* Quality */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-900 mb-2">⭐ 文章质量评分</h3>
          {status.analyses?.qualityFindings ? (
            <div className="flex gap-4 text-xs">
              <span className="text-green-600">✅ 好: {status.analyses.qualityFindings.good}</span>
              <span className="text-yellow-600">⚠️ 需改进: {status.analyses.qualityFindings.improve}</span>
              <span className="text-red-600">❌ 差: {status.analyses.qualityFindings.poor}</span>
            </div>
          ) : <p className="text-xs text-gray-400">等待首次运行...</p>}
        </div>

        {/* SEO Strategy */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-900 mb-2">📈 SEO 建议</h3>
          {status.analyses?.seoStrategy?.length ? (
            <ul className="text-xs text-gray-500 space-y-1">
              {status.analyses.seoStrategy.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          ) : <p className="text-xs text-gray-400">等待首次运行...</p>}
        </div>
      </div>

      {/* Category Insights */}
      {status.analyses?.categoryInsights && Object.keys(status.analyses.categoryInsights).length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">📂 分类洞察</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {Object.entries(status.analyses.categoryInsights).map(([cat, insight]) => (
              <div key={cat} className="bg-gray-50 rounded-lg p-2.5">
                <span className="text-[10px] font-medium text-gray-500 uppercase">{cat}</span>
                <p className="text-xs text-gray-600 mt-0.5">{insight}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Content Pipeline */}
      {status.pipeline && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">✍️ 内容流水线 (洗稿+SEO+审核)</h3>
          <div className="flex gap-4 text-sm mb-3">
            <span className="text-green-600">✅ 通过: {status.pipeline.passed}</span>
            <span className="text-red-600">❌ 拒绝: {status.pipeline.rejected}</span>
            <span className="text-gray-400">处理: {status.pipeline.processed}</span>
          </div>
          {status.pipeline.details.length > 0 && (
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {status.pipeline.details.slice(0, 15).map((d, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span>{d.passed ? '✅' : '❌'}</span>
                  <span className="text-gray-600 truncate">{d.title}</span>
                  <span className="text-gray-400 ml-auto">{d.score}分</span>
                </div>
              ))}
            </div>
          )}
          {status.pipeline.lastRun && (
            <p className="text-xs text-gray-400 mt-3">上次运行: {new Date(status.pipeline.lastRun).toLocaleString('zh-CN')}</p>
          )}
        </div>
      )}

      {/* Agents Summary */}
      {status.agentsSummary.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-2">🤖 代理运行摘要</h3>
          <ul className="text-xs text-gray-500 space-y-0.5">
            {status.agentsSummary.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
      )}

      <p className="text-center text-xs text-gray-300 mt-8">数据每小时自动更新 · Gemini 2.5 Flash-Lite · 免费额度 1500次/天</p>
    </div>
  );
}
