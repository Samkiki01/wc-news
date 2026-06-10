import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { Category } from '@/lib/types';
import { CATEGORIES, SITE_URL } from '@/lib/constants';
import { getNewsByCategory } from '@/lib/news';
import { generateBreadcrumbJsonLd } from '@/lib/seo';
import { NewsCardSmall } from '@/components/NewsCard';
import Sidebar from '@/components/Sidebar';

export const revalidate = 3600;

export function generateStaticParams() {
  return Object.keys(CATEGORIES).map(key => ({ category: key }));
}

interface Props { params: Promise<{ category: string }>; }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const cat = CATEGORIES[category as Category];
  if (!cat) return { title: '分类未找到' };
  return { title: `${cat.name} | 世界杯新闻`, description: `${cat.name}相关世界杯新闻` };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const cat = CATEGORIES[category as Category];
  if (!cat) notFound();
  const items = await getNewsByCategory(category as Category);

  return (
    <div className="max-w-6xl mx-auto px-5 py-8">
      <div className="flex flex-col lg:flex-row gap-10">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-6">
            <span className="w-1 h-4 bg-gray-900 rounded-full" />
            <h1 className="text-base font-semibold text-gray-900">{cat.name}</h1>
            <span className="text-sm text-gray-400">({items.length})</span>
          </div>
          <div className="divide-y divide-gray-50">
            {items.length > 0
              ? items.map(item => <NewsCardSmall key={item.id} item={item} />)
              : <p className="text-sm text-gray-300 py-20 text-center">暂无{cat.name}相关新闻</p>
            }
          </div>
        </div>
        <div className="w-full lg:w-60 shrink-0"><Sidebar /></div>
      </div>

      {/* Breadcrumb Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(generateBreadcrumbJsonLd([
            { name: '首页', url: SITE_URL },
            { name: cat.name, url: `${SITE_URL}/category/${cat.slug}` },
          ])),
        }}
      />
    </div>
  );
}
