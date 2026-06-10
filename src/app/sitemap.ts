import type { MetadataRoute } from 'next';
import { getAllNews } from '@/lib/news';
import { CATEGORY_LIST, SITE_URL } from '@/lib/constants';
import { SEO_PAGES } from '@/lib/seo-pages';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;
  const now = new Date().toISOString();

  // 核心页面
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/search`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.2,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.1,
    },
  ];

  // 分类页
  const categoryPages: MetadataRoute.Sitemap = CATEGORY_LIST.map((cat) => ({
    url: `${baseUrl}/category/${cat.slug}`,
    lastModified: now,
    changeFrequency: 'hourly' as const,
    priority: 0.8,
  }));

  // SEO关键词专题页 (高优先级)
  const seoPages: MetadataRoute.Sitemap = SEO_PAGES.map((page) => ({
    url: `${baseUrl}/seo/${page.slug}`,
    lastModified: now,
    changeFrequency: 'daily' as const,
    priority: 0.9,
  }));

  // 新闻详情页
  const allNews = await getAllNews();
  const newsPages: MetadataRoute.Sitemap = allNews.map((item) => ({
    url: `${baseUrl}/news/${item.id}`,
    lastModified: item.fetchedAt,
    changeFrequency: 'daily' as const,
    priority: 0.85,
  }));

  return [...staticPages, ...seoPages, ...categoryPages, ...newsPages];
}
