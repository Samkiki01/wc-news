import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getNewsById } from '@/lib/news';
import { generateNewsMetadata, generateNewsJsonLd, generateBreadcrumbJsonLd } from '@/lib/seo';
import { SITE_URL } from '@/lib/constants';
import { CATEGORIES } from '@/lib/constants';
import RelatedNews from '@/components/RelatedNews';
import SocialShare from '@/components/SocialShare';

// ISR: 1分钟缓存，动态ID按需SSR后缓存
export const revalidate = 60;
export const dynamicParams = true;

interface Props { params: Promise<{ id: string }>; }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const item = await getNewsById(id);
  if (!item) return { title: '新闻未找到' };
  return generateNewsMetadata(item);
}

export default async function NewsDetailPage({ params }: Props) {
  const { id } = await params;
  const item = await getNewsById(id);
  if (!item) notFound();

  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
  const jsonLd = generateNewsJsonLd(item);

  // Check if we have meaningful content beyond the summary
  const hasFullContent = item.content.replace(/<[^>]*>/g, '').trim().length > item.summary.length + 50;

  return (
    <div className="max-w-3xl mx-auto px-5 py-10">
      {/* Breadcrumb */}
      <nav className="text-xs text-gray-400 mb-8 flex items-center gap-1.5">
        <a href="/" className="hover:text-gray-700">首页</a>
        <span className="text-gray-300">/</span>
        <a href={`/category/${item.category}`} className="hover:text-gray-700">{cat?.name}</a>
        <span className="text-gray-300">/</span>
        <span className="text-gray-300 truncate max-w-[240px]">{item.title.slice(0, 30)}…</span>
      </nav>

      {/* Header */}
      <header className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">{cat?.name}</span>
          <time className="text-xs text-gray-400">{date}</time>
          <span className="text-xs text-gray-300">{item.sourceName}</span>
        </div>

        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight mb-4">
          {item.title}
        </h1>

        {item.summary && (
          <p className="text-lg text-gray-500 leading-relaxed">
            {item.summary}
          </p>
        )}

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mt-5">
          {item.tags.map(tag => (
            <a key={tag} href={`/search?q=${encodeURIComponent(tag)}`}
               className="px-2 py-0.5 text-xs text-gray-400 bg-gray-50 rounded hover:bg-gray-100 hover:text-gray-600 transition-colors">
              #{tag}
            </a>
          ))}
        </div>
      </header>

      {/* Article Content */}
      <div className="prose prose-gray max-w-none">
        {hasFullContent ? (
          <div dangerouslySetInnerHTML={{ __html: item.content }}
               className="text-[15px] text-gray-700 leading-relaxed" />
        ) : (
          <div className="bg-gray-50 rounded-xl p-8 text-center">
            <p className="text-gray-400 text-sm mb-2">此新闻来自 RSS 摘要</p>
            <p className="text-gray-600 text-[15px] leading-relaxed max-w-lg mx-auto"
               dangerouslySetInnerHTML={{ __html: item.content }} />
          </div>
        )}

        {/* Social Share */}
        <div className="mt-8 pt-6 border-t border-gray-100 flex justify-center">
          <SocialShare title={item.title} url={`${SITE_URL}/news/${item.id}`} summary={item.summary} />
        </div>

        {/* Read Original CTA */}
        <div className="mt-6 pt-6 border-t border-gray-100 text-center">
          <p className="text-xs text-gray-400 mb-3">查看完整报道</p>
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors"
          >
            在 {item.sourceName} 阅读原文
            <span className="text-gray-400">→</span>
          </a>
        </div>
      </div>

      {/* Related */}
      <RelatedNews current={item} />

      {/* Structured Data */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(generateBreadcrumbJsonLd([
        { name: '首页', url: SITE_URL },
        { name: cat?.name || item.category, url: `${SITE_URL}/category/${item.category}` },
        { name: item.title.slice(0, 30), url: `${SITE_URL}/news/${item.id}` },
      ])) }} />
    </div>
  );
}
