import { SITE_NAME } from '@/lib/constants';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400 mt-12">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span>⚽</span>
            <span>{SITE_NAME} &copy; {new Date().getFullYear()}</span>
          </div>
          <div className="flex gap-4">
            <span>新闻来源: Google News</span>
            <span>|</span>
            <span>内容自动聚合，版权归原作者所有</span>
          </div>
        </div>
        <p className="text-center text-xs mt-4 text-gray-600">
          本网站为非盈利性新闻聚合平台，所有新闻内容均来自公开 RSS 源并注明原始出处。
        </p>
      </div>
    </footer>
  );
}
