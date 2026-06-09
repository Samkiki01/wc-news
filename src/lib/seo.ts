import type { Metadata } from 'next';
import type { NewsItem } from './types';
import { SITE_NAME, SITE_URL } from './constants';

export function generateNewsMetadata(item: NewsItem): Metadata {
  const title = `${item.title} - ${SITE_NAME}`;
  const url = `${SITE_URL}/news/${item.id}`;

  return {
    title,
    description: item.summary.slice(0, 160),
    alternates: { canonical: url },
    openGraph: {
      title, description: item.summary.slice(0, 160),
      type: 'article', url, locale: 'zh_CN', siteName: SITE_NAME,
      publishedTime: item.publishedAt,
    },
    twitter: { card: 'summary', title, description: item.summary.slice(0, 160) },
    robots: { index: true, follow: true, 'max-snippet': -1 },
    other: {
      'article:published_time': item.publishedAt,
      'article:section': item.category,
      'article:tag': item.tags.join(','),
    },
  };
}

export function generateNewsJsonLd(item: NewsItem): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: item.title,
    description: item.summary,
    datePublished: item.publishedAt,
    dateModified: item.fetchedAt,
    url: `${SITE_URL}/news/${item.id}`,
    author: { '@type': 'Organization', name: SITE_NAME },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    isAccessibleForFree: true,
    inLanguage: 'zh-CN',
  };
}

export function generateBreadcrumbJsonLd(items: { name: string; url: string }[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: item.url })),
  };
}

export function generateOrganizationJsonLd(): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    description: '2026 FIFA世界杯中文新闻聚合平台',
  };
}

export function generateWebSiteJsonLd(): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    description: '实时更新的2026世界杯中文新闻',
    inLanguage: 'zh-CN',
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}
