import type { Metadata } from 'next';
import type { NewsItem } from './types';
import { SITE_NAME, SITE_URL } from './constants';
import { optimizeMetaForKeywords } from './seo-auto';

export function generateNewsMetadata(item: NewsItem): Metadata {
  // Auto-optimize meta based on Chinese keyword database
  const { optimizedTitle, optimizedDescription, targetKeywords } = optimizeMetaForKeywords(
    item.title,
    item.summary,
    item.category,
  );

  const title = `${optimizedTitle} - ${SITE_NAME}`;
  const url = `${SITE_URL}/news/${item.slug}`;
  const description = optimizedDescription || item.summary;

  return {
    title,
    description,
    keywords: targetKeywords,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      type: 'article',
      url,
      locale: 'zh_CN',
      siteName: SITE_NAME,
      publishedTime: item.publishedAt,
      images: item.imageUrl ? [{ url: item.imageUrl, width: 1200, height: 630, alt: item.title }] : [],
      tags: targetKeywords,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: item.imageUrl ? [item.imageUrl] : [],
    },
    robots: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
    other: {
      'article:published_time': item.publishedAt,
      'article:modified_time': item.fetchedAt,
      'article:section': item.category,
      'article:tag': [...item.tags, ...targetKeywords].join(','),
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
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/favicon.ico` },
    },
    isAccessibleForFree: true,
    inLanguage: 'zh-CN',
    about: item.tags.map((tag) => ({ '@type': 'Thing', name: tag })),
  };
}

/** Generate BreadcrumbList JSON-LD */
export function generateBreadcrumbJsonLd(
  items: { name: string; url: string }[]
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** Generate Organization JSON-LD */
export function generateOrganizationJsonLd(): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/favicon.ico`,
    description: '最新最全的2026 FIFA世界杯中文新闻聚合平台',
    sameAs: [],
  };
}

/** Generate WebSite JSON-LD with SearchAction */
export function generateWebSiteJsonLd(): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    description: '2026世界杯中文新闻聚合 — 实时更新的世界杯足球新闻',
    inLanguage: 'zh-CN',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}
