'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';

interface GeminiStatus {
  connected: boolean;
  liveTestOk: boolean;
  liveTestResponse: string | null;
  liveTestError: string | null;
  hasKey: boolean;
  keyPreview: string;
  model: string;
  lastRun: string | null;
  quotaUsed: number;
  quotaLimit: number;
  quotaPercent: number;
  runCount: number;
  errors: string[];
  agentsSummary: string[];
  analyses?: { trends?: string; security?: { aiVerdict?: string } };
}

export default function GeminiStatusPage() {
  const [status, setStatus] = useState<GeminiStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState('');

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/admin?action=gemini-status');
      setStatus(await r.json());
    } catch { /* network error */ }
    setLoading(false);
  }, []);

  const testConnection = useCallback(async () => {
    setTesting(true);
    setMessage('正在测试...');
    await fetchStatus();
    setTesting(false);
    if (status?.connected) {
      setMessage('✅ Gemini 连接正常！');
    } else {
      setMessage('❌ 连接失败，请检查 API Key');
    }
  }, [fetchStatus, status?.connected]);

  useEffect(() => { fetchStatus(); }, [fetchStatus]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#f7f8f5]"><p className="text-gray-400">加载中...</p></div>;
  }

  if (!status) {
    return <div className="min-h-screen flex items-center justify-center bg-[#f7f8f5]"><p className="text-gray-400">无法获取状态</p></div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-5 py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">🤖 Gemini AI 状态</h1>
          <p className="text-sm text-gray-400 mt-1">模型: {status.model} · 免费: {status.quotaLimit}次/天</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={testConnection}
            disabled={testing}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {testing ? '测试中...' : '🔍 测试连接'}
          </button>
          <Link href="/admin" className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition-colors">
            管理面板
          </Link>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-lg text-sm mb-4 ${
          message.includes('✅') ? 'bg-green-50 text-green-700 border border-green-200' :
          message.includes('❌') ? 'bg-red-50 text-red-700 border border-red-200' :
          'bg-gray-50 text-gray-700 border border-gray-200'
        }`}>
          {message}
        </div>
      )}

      {/* Main Status Card */}
      <div className={`border rounded-xl p-6 mb-6 ${status.connected ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
        <div className="flex items-center gap-3 mb-3">
          <span className="text-3xl">{status.connected ? '✅' : '❌'}</span>
          <div>
            <p className="font-semibold text-lg">{status.connected ? '已连接' : '未连接'}</p>
            <p className="text-sm text-gray-500">模型: {status.model} · API Key: {status.hasKey ? '已配置' : '未配置'}</p>
          </div>
        </div>
        {status.liveTestError && <p className="text-sm text-red-600 mt-2">错误: {status.liveTestError}</p>}
        {status.liveTestResponse && <p className="text-sm text-green-600 mt-2">✅ 实时响应: &quot;{status.liveTestResponse}&quot;</p>}
      </div>

      {/* Stats */}
      {status.connected && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-gray-900">{status.quotaUsed}</div>
              <div className="text-xs text-gray-400">今日已用</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-gray-900">{status.quotaPercent}%</div>
              <div className="text-xs text-gray-400">配额使用率</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-gray-900">{status.runCount}</div>
              <div className="text-xs text-gray-400">运行次数</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
              <div className="text-sm font-bold text-gray-900 truncate px-2">
                {status.lastRun ? new Date(status.lastRun).toLocaleString('zh-CN') : '从未'}
              </div>
              <div className="text-xs text-gray-400">上次运行</div>
            </div>
          </div>

          {/* AI Agent Summary */}
          {status.agentsSummary.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
              <h3 className="font-bold text-gray-800 mb-3">📊 AI 代理摘要</h3>
              <ul className="space-y-1">
                {status.agentsSummary.map((s, i) => (
                  <li key={i} className="text-sm text-gray-600">{s}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {/* Setup Guide — when not connected */}
      {!status.connected && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
          <h2 className="font-semibold text-gray-900 mb-4">📋 如何启用 Gemini AI (2分钟)</h2>

          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <span className="w-7 h-7 bg-gray-900 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">1</span>
              <div>
                <p className="font-medium text-gray-900">打开 Google AI Studio</p>
                <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="text-green-600 hover:underline">https://aistudio.google.com/apikey</a>
                <p className="text-gray-400 text-xs mt-1">免费注册，无需信用卡</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="w-7 h-7 bg-gray-900 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">2</span>
              <div>
                <p className="font-medium text-gray-900">点击 &quot;Create API Key&quot; 获取密钥</p>
                <p className="text-gray-400 text-xs">密钥格式: <code className="bg-yellow-100 px-1 rounded">AIzaSy...</code> 开头</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="w-7 h-7 bg-gray-900 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">3</span>
              <div>
                <p className="font-medium text-gray-900">在 Vercel 项目设置中添加环境变量</p>
                <code className="bg-gray-100 px-2 py-0.5 rounded text-xs block mt-1">GEMINI_API_KEY=AIzaSy你的密钥</code>
                <p className="text-gray-400 text-xs mt-1">Settings → Environment Variables → 添加 → Redeploy</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="w-7 h-7 bg-gray-900 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">4</span>
              <div>
                <p className="font-medium text-gray-900">重新部署即可自动启用</p>
                <p className="text-gray-400 text-xs">部署后访问本页面验证连接状态</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <button onClick={fetchStatus} className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">🔄 刷新状态</button>
        {status.connected && (
          <a href="/api/admin?action=gemini-run-now&key=admin2026" className="px-4 py-2 text-sm bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors">▶️ 立即运行 AI 代理</a>
        )}
      </div>

      <p className="text-xs text-gray-300 mt-8 text-center">
        Vercel Cron 每小时运行 · Gemini 深度学习每天凌晨自动执行 · 无需手动操作
      </p>
    </div>
  );
}
