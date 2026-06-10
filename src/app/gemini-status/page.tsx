'use client';

import { useState, useEffect } from 'react';

export default function GeminiStatusPage() {
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/admin?action=gemini-status');
      setStatus(await r.json());
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchStatus(); }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-[#f7f8f5]"><p className="text-gray-400">加载中...</p></div>;
  if (!status) return null;

  return (
    <div className="max-w-3xl mx-auto px-5 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">🧠 AI 状态</h1>

      {/* Status Card */}
      <div className={`border rounded-xl p-6 mb-6 ${status.liveTestOk ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
        <div className="flex items-center gap-3 mb-3">
          <span className="text-3xl">{status.liveTestOk ? '✅' : '❌'}</span>
          <div>
            <p className="font-semibold text-lg">{status.liveTestOk ? '已连接' : '未连接'}</p>
            <p className="text-sm text-gray-500">模型: {status.model}</p>
          </div>
        </div>
        {status.liveTestError && <p className="text-sm text-red-600 mt-2">错误: {status.liveTestError}</p>}
        {status.liveTestResponse && <p className="text-sm text-green-600 mt-2">✅ "{status.liveTestResponse}"</p>}
      </div>

      {/* Setup Guide — shown when not connected */}
      {!status.liveTestOk && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
          <h2 className="font-semibold text-gray-900 mb-4">📋 如何获取正确的 API Key</h2>

          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <span className="w-7 h-7 bg-gray-900 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">1</span>
              <div>
                <p className="font-medium text-gray-900">打开 Google AI Studio</p>
                <a href="https://aistudio.google.com/apikey" target="_blank" className="text-green-600 hover:underline">https://aistudio.google.com/apikey</a>
                <p className="text-gray-400 text-xs mt-1">⚠️ 不是 Google Cloud Console，是 AI Studio</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="w-7 h-7 bg-gray-900 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">2</span>
              <div>
                <p className="font-medium text-gray-900">点击蓝色 "Create API Key" 按钮</p>
                <p className="text-gray-400 text-xs">会弹出一个窗口显示密钥</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="w-7 h-7 bg-gray-900 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">3</span>
              <div>
                <p className="font-medium text-gray-900">复制密钥</p>
                <p className="text-gray-400 text-xs">正确的密钥格式: <code className="bg-yellow-100 px-1 rounded">AIzaSy...</code> 开头</p>
                <p className="text-red-400 text-xs mt-1">⚠️ 如果是 <code className="bg-red-50 px-1 rounded">AQ.Ab8...</code> 开头就是错的</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="w-7 h-7 bg-gray-900 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">4</span>
              <div>
                <p className="font-medium text-gray-900">把密钥发给我</p>
                <p className="text-gray-400 text-xs">我帮你加到网站里</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats when connected */}
      {status.liveTestOk && (
        <>
          <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">今日 API 用量</span>
              <span className="font-medium">{status.quotaUsed} / {status.quotaLimit}</span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-green-500 rounded-full" style={{ width: `${Math.min(status.quotaPercent, 100)}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <p className="text-xs text-gray-400">趋势分析</p>
              <p className="text-sm text-gray-700 mt-1">{status.analyses?.trends || '等待 Cron...'}</p>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <p className="text-xs text-gray-400">安全扫描</p>
              <p className="text-sm text-gray-700 mt-1">{status.analyses?.security?.aiVerdict || '等待 Cron...'}</p>
            </div>
          </div>
        </>
      )}

      <div className="flex gap-3">
        <button onClick={fetchStatus} className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">🔄 刷新</button>
        {status.liveTestOk && (
          <a href="/api/admin?action=gemini-run-now&key=admin2026" className="px-4 py-2 text-sm bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors">▶️ 立即运行</a>
        )}
      </div>

      <p className="text-xs text-gray-300 mt-8 text-center">Cron 每小时整点自动运行 · 无需手动操作</p>
    </div>
  );
}
