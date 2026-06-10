import Link from 'next/link';
import { SITE_NAME, CATEGORY_LIST } from '@/lib/constants';

/** 核心SEO入口 — 放在导航栏以传递最高权重 */
const TOP_SEO_LINKS = [
  { href: '/seo/shijie-bei-saicheng', label: '赛程' },
  { href: '/seo/shijie-bei-guanyun-yuce', label: '冠军预测' },
  { href: '/seo/meixi-shijie-bei', label: '梅西' },
  { href: '/seo/shijie-bei-bifen', label: '比分' },
  { href: '/seo/shijie-bei-zhibo', label: '直播' },
];

export default function Header() {
  return (
    <header className="bg-gradient-to-r from-[#0a2a14] via-[#0d3b1e] to-[#0a2a14] text-white sticky top-0 z-50 shadow-lg">
      <div className="absolute inset-0 pitch-texture pointer-events-none" />
      <div className="max-w-6xl mx-auto px-5 relative">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight hover:opacity-90 transition-opacity shrink-0">
            <span className="text-xl">⚽</span>
            <span className="hidden sm:inline">{SITE_NAME}</span>
            <span className="gold-shimmer text-[10px] font-bold text-black px-1.5 py-0.5 rounded ml-1">2026</span>
          </Link>

          {/* Nav — 主分类 */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {CATEGORY_LIST.map(cat => (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className="px-2.5 py-1.5 text-sm text-green-100 hover:text-white hover:bg-white/10 rounded-md transition-all"
              >
                {cat.name}
              </Link>
            ))}
            <span className="text-green-700 mx-1">|</span>
            {/* 高价值SEO入口 */}
            {TOP_SEO_LINKS.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className="px-2 py-1.5 text-xs text-green-300 hover:text-white hover:bg-white/10 rounded-md transition-all"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Mobile: compact nav */}
          <nav className="hidden md:flex lg:hidden items-center gap-0.5">
            {CATEGORY_LIST.slice(0, 4).map(cat => (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className="px-2 py-1.5 text-xs text-green-100 hover:text-white hover:bg-white/10 rounded-md transition-all"
              >
                {cat.name}
              </Link>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3 shrink-0">
            <Link href="/search" className="text-sm text-green-200 hover:text-white transition-colors">搜索</Link>
          </div>
        </div>
      </div>
    </header>
  );
}
