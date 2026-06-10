import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: '关于我们 | 世界杯新闻',
  description: '2026世界杯中文新闻聚合平台 — 全自动AI驱动，实时更新，完全免费。',
};

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 py-10">
      <nav className="text-xs text-gray-400 mb-8">
        <a href="/" className="hover:text-gray-700">首页</a>
        <span className="mx-1.5">/</span>
        <span className="text-gray-500">关于</span>
      </nav>

      <h1 className="text-3xl font-bold text-gray-900 mb-6">关于世界杯新闻</h1>

      <div className="prose prose-gray max-w-none space-y-6 text-[15px] leading-relaxed text-gray-700">
        <p>
          <strong>世界杯新闻</strong> 是一个专注于2026年FIFA世界杯的中文新闻聚合平台。
          我们通过Google News中文源实时抓取世界杯相关新闻，覆盖赛程、球队、球星、集锦、分析和场外等全方位内容。
        </p>

        <h2 className="text-xl font-bold text-gray-900 mt-8">我们的特点</h2>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>全自动运行</strong>：AI驱动的内容聚合和优化，每小时自动更新</li>
          <li><strong>完全免费</strong>：无广告，无付费墙，所有内容免费阅读</li>
          <li><strong>全中文</strong>：专为中文读者优化的世界杯新闻体验</li>
          <li><strong>AI优化</strong>：使用Google Gemini进行内容质量分析和SEO优化</li>
          <li><strong>实时更新</strong>：每小时从43个RSS源抓取最新新闻</li>
        </ul>

        <h2 className="text-xl font-bold text-gray-900 mt-8">内容来源</h2>
        <p>
          所有新闻内容来自Google News授权的新闻源，包括新华社、央视、新浪、搜狐、腾讯、
          澎湃新闻等主流中文媒体。我们仅聚合和优化内容展示，不生产原创新闻。
        </p>

        <h2 className="text-xl font-bold text-gray-900 mt-8">技术栈</h2>
        <p>
          本网站使用Next.js 16构建，部署在Vercel平台。AI引擎使用Google Gemini 2.5 Flash。
          通过多层中文查重算法确保内容质量，使用6层去重引擎过滤重复新闻。
        </p>

        <div className="bg-green-50 border border-green-200 rounded-xl p-6 mt-8">
          <p className="text-green-800 font-medium">⚽ 2026年6月11日-7月19日，美加墨世界杯，48支球队，104场比赛。</p>
        </div>
      </div>
    </div>
  );
}
