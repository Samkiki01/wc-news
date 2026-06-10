'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';

interface GeminiStatus {
  // 新状态字段
  state: 'no_key' | 'quota_exhausted' | 'auth_error' | 'connected' | 'unknown_error';
  stateLabel: string;
  stateIcon: string;
  stateDescription: string;
  // 旧兼容字段
  connected: boolean;
  liveTestOk: boolean;
  liveTestResponse: string | null;
  liveTestError: string | null;
  hasKey: boolean;
  authType: string;
  model: string;
  lastRun: string | null;
  quotaUsed: number;
  quotaLimit: number;
  quotaRemaining: number;
  quotaPercent: number;
  quotaExhausted: boolean;
  quotaResetsAt: string;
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
      const d = await r.json();
      setStatus(d);
    } catch { /* network error */ }
    setLoading(false);
  }, []);

  const testNow = useCallback(async () => {
    setTesting(true);
    setMessage('正在检测...');
    await fetchStatus();
    setTesting(false);
    if (status?.state === 'connected') {
      setMessage('✅ 连接成功！');
    } else if (status?.state === 'quota_exhausted') {
      setMessage('⏳ 密钥有效，但今日配额已用完');
    } else if (status?.state === 'auth_error') {
      setMessage('🚫 密钥验证失败');
    } else {
      setMessage('⚠️ 未检测到密钥');
    }
  }, [fetchStatus, status?.state]);

  useEffect(() => { fetchStatus(); }, [fetchStatus]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#f7f8f5]"><p className="text-gray-400">加载中...</p></div>;
  }

  if (!status) {
    return <div className="min-h-screen flex items-center justify-center bg-[#f7f8f5]"><p className="text-gray-400">无法获取状态</p></div>;
  }

  // 状态配置
  const stateConfig: Record<string, { bg: string; border: string; text: string; icon: string }> = {
    connected:      { bg: 'bg-green-50',  border: 'border-green-300',  text: 'text-green-800',  icon: '✅' },
    quota_exhausted:{ bg: 'bg-amber-50',  border: 'border-amber-300',  text: 'text-amber-800',  icon: '⏳' },
    auth_error:     { bg: 'bg-red-50',    border: 'border-red-300',    text: 'text-red-800',    icon: '🚫' },
    no_key:         { bg: 'bg-gray-50',   border: 'border-gray-300',   text: 'text-gray-700',   icon: '🔑' },
    unknown_error:  { bg: 'bg-orange-50', border: 'border-orange-300', text: 'text-orange-800', icon: '⚠️' },
  };
  const cfg = stateConfig[status.state] || stateConfig.unknown_error;

  return (
    <div className="max-w-4xl mx-auto px-5 py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">🤖 Gemini AI 状态</h1>
          <p className="text-sm text-gray-400 mt-1">配额: {status.quotaLimit}次/天 · 认证: {status.authType || '未知'}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={testNow}
            disabled={testing}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {testing ? '检测中...' : '🔍 重新检测'}
          </button>
          <Link href="/admin" className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition-colors">
            管理面板
          </Link>
        </div>
      </div>

      {message && (
        <div className="p-4 rounded-lg text-sm mb-4 border border-gray-200 bg-gray-50 text-gray-700">
          {message}
        </div>
      )}

      {/* ━━━ 主状态卡片 ━━━ */}
      <div className={`border-2 rounded-xl p-6 mb-6 ${cfg.bg} ${cfg.border}`}>
        <div className="flex items-center gap-4 mb-3">
          <span className="text-4xl">{cfg.icon}</span>
          <div>
            <p className={`font-bold text-xl ${cfg.text}`}>{status.stateLabel}</p>
            <p className="text-sm mt-1 opacity-80">{status.stateDescription}</p>
          </div>
        </div>

        {/* 配额详情 */}
        {status.hasKey && (
          <div className="mt-4 pt-4 border-t border-black/10">
            <div className="flex items-center gap-2 text-sm">
              <span>今日已用: <strong>{status.quotaUsed}</strong> / {status.quotaLimit}</span>
              <span className="text-gray-300">|</span>
              <span>剩余: <strong>{status.quotaRemaining}</strong></span>
              <span className="text-gray-300">|</span>
              <span>重置: {new Date(status.quotaResetsAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div className="w-full h-2 bg-black/10 rounded-full mt-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${status.quotaPercent > 90 ? 'bg-red-500' : status.quotaPercent > 60 ? 'bg-amber-500' : 'bg-green-500'}`}
                style={{ width: `${Math.min(status.quotaPercent, 100)}%` }}
              />
            </div>
            <p className="text-xs mt-1 opacity-60">
              {status.quotaExhausted ? '⛔ 配额已耗尽，暂停所有AI调用直到重置' : `还可调用 ${status.quotaRemaining} 次`}
            </p>
          </div>
        )}
      </div>

      {/* ━━━ 不同状态的说明 ━━━ */}

      {/* 未配置密钥 */}
      {status.state === 'no_key' && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
          <h2 className="font-semibold text-gray-900 mb-4">📋 如何添加密钥</h2>
          <ol className="text-sm text-gray-600 space-y-2 list-decimal list-inside">
            <li>打开 <a href="https://vercel.com/samkiki/wc-news/settings/environment-variables" target="_blank" rel="noopener" className="text-blue-600 underline">Vercel 环境变量设置</a></li>
            <li>添加 Key: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">GEMINI_API_KEY</code></li>
            <li>Value 填写你的 Gemini OAuth Token (AQ... 开头)</li>
            <li>勾选 Production + Preview，点击 Save</li>
            <li>点击 Redeploy 重新部署</li>
          </ol>
        </div>
      )}

      {/* 配额用完 */}
      {status.state === 'quota_exhausted' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 mb-6">
          <h2 className="font-semibold text-amber-900 mb-2">⏳ 好消息：密钥有效！</h2>
          <p className="text-sm text-amber-700 mb-3">
            你的 Gemini OAuth Token <strong>验证通过</strong>，只是今日的 50 次调用配额已经用完。
          </p>
          <ul className="text-sm text-amber-700 space-y-1 list-disc list-inside">
            <li>配额将在凌晨自动重置（约 {status.quotaResetsAt ? new Date(status.quotaResetsAt).toLocaleString('zh-CN') : '明天'}）</li>
            <li>重置后，Cron 会自动恢复 AI 功能</li>
            <li>规则引擎（SEO分析/策展/质量）不受影响，继续正常工作</li>
          </ul>
        </div>
      )}

      {/* 认证失败 */}
      {status.state === 'auth_error' && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 mb-6">
          <h2 className="font-semibold text-red-900 mb-2">🚫 密钥验证失败</h2>
          <p className="text-sm text-red-700 mb-3">
            OAuth Token 可能已过期或无效。请重新生成 Token。
          </p>
          {status.errors.length > 0 && (
            <div className="bg-red-100 rounded-lg p-3 text-xs font-mono text-red-800 break-all">
              {status.errors[0]}
            </div>
          )}
        </div>
      )}

      {/* 已连接 — 显示统计 */}
      {status.state === 'connected' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{status.quotaRemaining}</div>
              <div className="text-xs text-gray-400">剩余配额</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-gray-900">{status.quotaUsed}</div>
              <div className="text-xs text-gray-400">今日已用</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-gray-900">{status.runCount}</div>
              <div className="text-xs text-gray-400">AI运行次数</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
              <div className="text-sm font-bold text-gray-900 truncate px-2">
                {status.lastRun ? new Date(status.lastRun).toLocaleString('zh-CN') : '从未'}
              </div>
              <div className="text-xs text-gray-400">上次运行</div>
            </div>
          </div>

          {status.agentsSummary.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl p-5">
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

      {/* 错误详情 */}
      {status.errors.length > 0 && status.state !== 'auth_error' && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 mt-4">
          <h3 className="font-bold text-red-700 mb-2">⚠️ 错误详情</h3>
          <ul className="space-y-1">
            {status.errors.map((e, i) => (
              <li key={i} className="text-sm text-red-600 font-mono break-all">{e}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 mt-6">
        <button onClick={fetchStatus} className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">🔄 刷新状态</button>
        {status.connected && (
          <a href="/api/admin?action=gemini-run-now&key=admin2026" className="px-4 py-2 text-sm bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors">▶️ 立即运行 AI</a>
        )}
      </div>

      <p className="text-xs text-gray-300 mt-8 text-center">
        Vercel Cron 每小时运行 · 规则引擎免费无限次 · Gemini 50次/天自动调度
      </p>
    </div>
  );
}
