import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  SEO_PAGES,
  getSEOPageBySlug,
  getSEOContent,
  generateSEOPageMetadata,
  generateFAQJsonLd,
  generateCollectionPageJsonLd,
} from '@/lib/seo-pages';
import { getPageContent } from '@/lib/seed-content';
import { NewsCardGrid } from '@/components/NewsCard';
import Sidebar from '@/components/Sidebar';
import { SITE_URL } from '@/lib/constants';
import { generateBreadcrumbJsonLd } from '@/lib/seo';
import Link from 'next/link';

export const revalidate = 3600; // 1小时缓存
export const dynamicParams = true;

/** 预生成所有已知SEO页面 + 按需动态生成 */
export function generateStaticParams() {
  return SEO_PAGES.map(page => ({ slug: page.slug }));
}

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getSEOPageBySlug(slug);
  if (!page) return { title: '页面未找到' };
  return generateSEOPageMetadata(page);
}

export default async function SEOPage({ params }: Props) {
  const { slug } = await params;
  const page = getSEOPageBySlug(slug);

  if (!page) notFound();

  const articles = await getSEOContent(page, 24);
  const seedContent = articles.length < 6 ? await getPageContent(page) : null;
  const faqJsonLd = page.faq ? generateFAQJsonLd(page.faq) : null;
  const collectionJsonLd = generateCollectionPageJsonLd(page, articles.length);
  const breadcrumbJsonLd = generateBreadcrumbJsonLd([
    { name: '首页', url: SITE_URL },
    { name: page.title, url: `${SITE_URL}/seo/${slug}` },
  ]);

  return (
    <div className="max-w-6xl mx-auto px-5 py-8">
      {/* Breadcrumb */}
      <nav className="text-xs text-gray-400 mb-6 flex items-center gap-1.5" aria-label="面包屑导航">
        <a href="/" className="hover:text-gray-700">首页</a>
        <span className="text-gray-300">/</span>
        <span className="text-gray-500">{page.title.slice(0, 30)}…</span>
      </nav>

      <div className="flex flex-col lg:flex-row gap-10">
        {/* Main Content */}
        <div className="flex-1 min-w-0">
          {/* Hero Header */}
          <header className="mb-8">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight mb-3">
              {page.title}
            </h1>
            <p className="text-base text-gray-500 leading-relaxed max-w-2xl">
              {page.description}
            </p>

            {/* Keyword Pills */}
            <div className="flex flex-wrap gap-1.5 mt-4">
              {page.keywords.map(kw => (
                <Link
                  key={kw}
                  href={`/search?q=${encodeURIComponent(kw)}`}
                  className="px-2.5 py-1 text-xs text-green-700 bg-green-50 border border-green-200 rounded-full hover:bg-green-100 transition-colors"
                >
                  {kw}
                </Link>
              ))}
            </div>
          </header>

          {/* FAQ Section (if exists) */}
          {page.faq && page.faq.length > 0 && (
            <section className="mb-8 bg-gradient-to-br from-blue-50 to-white rounded-xl border border-blue-100 p-6">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">❓</span>
                <h2 className="text-sm font-bold text-blue-800 uppercase tracking-wider">常见问题</h2>
              </div>
              <div className="space-y-4">
                {page.faq.map((faq, i) => (
                  <details key={i} className="group">
                    <summary className="text-sm font-medium text-gray-800 cursor-pointer hover:text-blue-700 transition-colors list-none flex items-start gap-2">
                      <span className="text-blue-400 mt-0.5 text-xs group-open:rotate-90 transition-transform">▶</span>
                      <span>{faq.q}</span>
                    </summary>
                    <p className="mt-2 ml-5 text-sm text-gray-600 leading-relaxed">
                      {faq.a}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* Articles Grid */}
          <section>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-1 h-4 bg-green-600 rounded-full" />
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                相关新闻
              </h2>
              <span className="text-[10px] text-gray-400 bg-green-50 px-2 py-0.5 rounded-full">
                {articles.length} 篇
              </span>
            </div>

            {articles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {articles.map(item => (
                  <NewsCardGrid key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-gray-50 rounded-xl border border-gray-100">
                <p className="text-gray-400 text-sm">暂无相关新闻，请稍后再来</p>
                <Link href="/" className="text-green-600 text-sm mt-2 inline-block hover:underline">
                  返回首页查看更多 →
                </Link>
              </div>
            )}

            {/* 种子内容：当 RSS 新闻不足时自动填充，确保页面不空白 */}
            {seedContent?.isSeed && seedContent.html && (
              <div className="mt-6 prose prose-gray max-w-none bg-white rounded-xl border border-gray-100 p-6"
                   dangerouslySetInnerHTML={{ __html: seedContent.html }} />
            )}
          </section>

          {/* Related SEO Pages */}
          <section className="mt-10 pt-8 border-t border-gray-100">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-1 h-3 bg-gray-300 rounded-full" />
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">更多专题</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {SEO_PAGES.filter(p => p.slug !== slug).slice(0, 10).map(p => (
                <Link
                  key={p.slug}
                  href={`/seo/${p.slug}`}
                  className="px-3 py-1.5 text-xs text-gray-600 bg-white border border-gray-200 rounded-lg hover:border-green-300 hover:text-green-700 transition-all"
                >
                  {p.title.slice(0, 20)}…
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-60 shrink-0">
          <div className="lg:sticky lg:top-20">
            <Sidebar />
          </div>
        </div>
      </div>

      {/* Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
    </div>
  );
}
