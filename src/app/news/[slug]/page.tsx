import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAllSlugs, getNewsBySlug } from '@/lib/news';
import { generateNewsMetadata, generateNewsJsonLd } from '@/lib/seo';
import { CATEGORIES } from '@/lib/constants';
import RelatedNews from '@/components/RelatedNews';

export const revalidate = 3600;

export async function generateStaticParams() {
  const slugs = await getAllSlugs();
  return slugs.map((slug) => ({ slug }));
}

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getNewsBySlug(slug);
  if (!item) return { title: '新闻未找到' };
  return generateNewsMetadata(item);
}

export default async function NewsDetailPage({ params }: Props) {
  const { slug } = await params;
  const item = await getNewsBySlug(slug);

  if (!item) {
    notFound();
  }

  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const jsonLd = generateNewsJsonLd(item);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <nav className="text-sm text-gray-400 mb-4">
        <a href="/" className="hover:text-green-600">首页</a>
        <span className="mx-2">/</span>
        <a href={`/category/${item.category}`} className="hover:text-green-600">
          {cat?.name || item.category}
        </a>
        <span className="mx-2">/</span>
        <span className="text-gray-600">{item.title.slice(0, 30)}...</span>
      </nav>

      <article className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-6 md:p-8 border-b border-gray-100">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs px-2.5 py-1 bg-green-100 text-green-700 rounded-full font-medium">
              {cat?.name || item.category}
            </span>
            <span className="text-xs text-gray-400">{date}</span>
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight mb-3">
            {item.title}
          </h1>

          <p className="text-lg text-gray-500 leading-relaxed">
            {item.summary}
          </p>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            {item.tags.map((tag) => (
              <a
                key={tag}
                href={`/search?q=${encodeURIComponent(tag)}`}
                className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded text-xs hover:bg-green-50 hover:text-green-600 transition-colors"
              >
                #{tag}
              </a>
            ))}
          </div>
        </div>

        <div
          className="p-6 md:p-8 prose prose-gray max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-a:text-green-600 prose-img:rounded-lg"
          dangerouslySetInnerHTML={{ __html: item.content }}
        />

        <div className="px-6 md:px-8 py-4 bg-gray-50 border-t border-gray-100">
          <p className="text-sm text-gray-400">
            原文来源:{' '}
            <a
              href={item.sourceUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="text-green-600 hover:underline"
            >
              {item.sourceName} →
            </a>
          </p>
        </div>
      </article>

      <RelatedNews current={item} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </div>
  );
}
