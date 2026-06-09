import { SITE_NAME } from '@/lib/constants';

export default function Footer() {
  return (
    <footer className="border-t border-gray-100 mt-12">
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-gray-400">
          <span>{SITE_NAME} &copy; {new Date().getFullYear()}</span>
          <span>新闻自动聚合 · 来源: Google News</span>
        </div>
      </div>
    </footer>
  );
}
