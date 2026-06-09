import type { Metadata } from 'next';
import type { NewsItem } from './types';
import { SITE_NAME, SITE_URL } from './constants';

export function generateNewsMetadata(item: NewsItem): Metadata {
  const title = `${item.title} - ${SITE_NAME}`;
  const url = `${SITE_URL}/news/${item.slug}`;

  return {
    title,
    description: item.summary,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: item.summary,
      type: 'article',
      url,
      locale: 'zh_CN',
      siteName: SITE_NAME,
      publishedTime: item.publishedAt,
      images: item.imageUrl ? [{ url: item.imageUrl }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: item.summary,
    },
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
    url: `${SITE_URL}/news/${item.slug}`,
    image: item.imageUrl || undefined,
    author: {
      '@type': 'Organization',
      name: SITE_NAME,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
    },
    isAccessibleForFree: true,
  };
}
