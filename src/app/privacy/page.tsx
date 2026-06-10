import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: '隐私政策 | 世界杯新闻',
  description: '世界杯新闻隐私政策 — 我们如何收集和使用数据。',
};

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 py-10">
      <nav className="text-xs text-gray-400 mb-8">
        <a href="/" className="hover:text-gray-700">首页</a>
        <span className="mx-1.5">/</span>
        <span className="text-gray-500">隐私政策</span>
      </nav>

      <h1 className="text-3xl font-bold text-gray-900 mb-6">隐私政策</h1>

      <div className="prose prose-gray max-w-none space-y-6 text-[15px] leading-relaxed text-gray-700">
        <p>最后更新：2026年6月10日</p>

        <h2 className="text-xl font-bold text-gray-900 mt-8">我们收集的信息</h2>
        <p>
          本网站是一个新闻聚合平台，<strong>不收集任何个人身份信息</strong>。
          我们不使用Cookie进行用户追踪，不要求用户注册或登录，不收集电子邮件地址。
        </p>

        <h2 className="text-xl font-bold text-gray-900 mt-8">自动收集的信息</h2>
        <p>
          当您访问本网站时，Vercel（我们的托管服务商）可能会自动收集标准的服务器日志信息，
          包括IP地址、浏览器类型、引荐来源、访问时间和浏览页面。这些信息仅用于
          服务维护和安全防护，不会用于用户画像或广告定位。
        </p>

        <h2 className="text-xl font-bold text-gray-900 mt-8">第三方服务</h2>
        <p>本网站使用以下第三方服务：</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Vercel</strong>：网站托管和内容分发</li>
          <li><strong>Google News RSS</strong>：新闻内容来源</li>
          <li><strong>Google Gemini API</strong>：AI内容优化</li>
        </ul>
        <p>这些服务可能根据各自的隐私政策收集和使用数据。</p>

        <h2 className="text-xl font-bold text-gray-900 mt-8">Cookie</h2>
        <p>
          本网站不使用任何追踪Cookie。Vercel可能会设置必要的技术Cookie用于负载均衡和安全防护。
        </p>

        <h2 className="text-xl font-bold text-gray-900 mt-8">联系我们</h2>
        <p>
          如果您对隐私政策有任何疑问，请通过以下方式联系我们：
        </p>
        <p>
          📧 邮箱：请通过Vercel项目页面联系我们<br/>
          🔗 项目地址：<a href="https://github.com/samkiki/wc-news" className="text-green-600 hover:underline">GitHub</a>
        </p>
      </div>
    </div>
  );
}
