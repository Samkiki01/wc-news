import Link from 'next/link';

const FOOTER_SEO_LINKS = [
  { href: '/seo/shijie-bei-saicheng', label: '世界杯赛程' },
  { href: '/seo/shijie-bei-bifen', label: '世界杯比分' },
  { href: '/seo/shijie-bei-guanyun-yuce', label: '冠军预测' },
  { href: '/seo/meixi-shijie-bei', label: '梅西世界杯' },
  { href: '/seo/c-luo-shijie-bei', label: 'C罗世界杯' },
  { href: '/seo/mubapei-shijie-bei', label: '姆巴佩' },
  { href: '/seo/shijie-bei-jiqing', label: '精彩集锦' },
  { href: '/seo/shijie-bei-zhibo', label: '世界杯直播' },
  { href: '/seo/shijie-bei-menpiao', label: '世界杯门票' },
  { href: '/seo/shijie-bei-sheshou-bang', label: '射手榜' },
  { href: '/seo/shijie-bei-jifen-bang', label: '积分榜' },
  { href: '/seo/shijie-bei-lishi', label: '世界杯历史' },
  { href: '/seo/zhongguo-dui-shijie-bei', label: '中国队' },
  { href: '/seo/shijie-bei-qiudui', label: '参赛球队' },
];

const QUICK_LINKS = [
  { href: '/category/match', label: '赛程' },
  { href: '/category/team', label: '球队' },
  { href: '/category/player', label: '球星' },
  { href: '/category/analysis', label: '分析' },
  { href: '/category/highlight', label: '集锦' },
  { href: '/category/off-field', label: '场外' },
];

export default function Footer() {
  return (
    <footer className="bg-[#0a1a10] text-green-200/60 mt-16">
      {/* SEO Link Blocks */}
      <div className="max-w-6xl mx-auto px-5 py-8 border-b border-green-900/30">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {/* Column 1: Quick Links */}
          <div>
            <h4 className="text-green-300 text-xs font-semibold uppercase tracking-wider mb-3">分类浏览</h4>
            <ul className="space-y-1.5">
              {QUICK_LINKS.map(link => (
                <li key={link.href}>
                  <Link href={link.href} className="text-xs text-green-400/70 hover:text-green-300 transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Columns 2-5: SEO Landing Pages */}
          {[0, 1, 2, 3].map(col => {
            const chunk = FOOTER_SEO_LINKS.filter((_, i) => i % 4 === col);
            return (
              <div key={col} className={col === 3 ? 'hidden lg:block' : ''}>
                <h4 className="text-green-300 text-xs font-semibold uppercase tracking-wider mb-3">
                  {col === 0 ? '热点专题' : ' '}
                </h4>
                <ul className="space-y-1.5">
                  {chunk.map(link => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-xs text-green-400/70 hover:text-green-300 transition-colors">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="max-w-6xl mx-auto px-5 py-6 flex flex-col md:flex-row items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span>⚽</span>
          <span>世界杯新闻 &copy; {new Date().getFullYear()}</span>
          <span className="text-green-200/20">·</span>
          <span>2026 FIFA World Cup 中文新闻聚合</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Google News 自动聚合</span>
          <span className="text-green-200/30">|</span>
          <span>每小时更新</span>
          <span className="text-green-200/30">|</span>
          <span>全中文</span>
          <span className="text-green-200/30">|</span>
          <span className="text-green-200/30">|</span>
          <a href="/api/rss" target="_blank" className="hover:text-green-300 transition-colors">RSS订阅</a>
          <span className="text-green-200/30">|</span>
          <Link href="/about" className="hover:text-green-300 transition-colors">关于</Link>
          <span className="text-green-200/30">|</span>
          <Link href="/privacy" className="hover:text-green-300 transition-colors">隐私</Link>
        </div>
      </div>
    </footer>
  );
}
