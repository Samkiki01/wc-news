/**
 * SEO 关键词专题页 — 为高价值中文搜索词创建专属落地页
 *
 * 策略:
 * 1. 每个高价值关键词一个独立页面 (URL含关键词)
 * 2. 动态聚合相关新闻内容
 * 3. FAQ结构化数据覆盖问句关键词
 * 4. 内链优化, 权重传递
 */

import type { Metadata } from 'next';
import { SITE_NAME, SITE_URL } from '@/lib/constants';
import { getAllNews } from '@/lib/news';
import type { NewsItem } from '@/lib/types';

// ============================================================
// 高价值SEO关键词页面配置
// ============================================================

export interface SEOLandingPage {
  slug: string;           // URL path: /seo/[slug]
  title: string;           // H1 + meta title
  description: string;     // meta description
  keywords: string[];       // 目标关键词
  searchTerms: string[];    // 用于匹配新闻的搜索词
  faq?: { q: string; a: string }[];  // FAQ结构化数据
  category?: string;
}

// 20个核心高价值关键词落地页
export const SEO_PAGES: SEOLandingPage[] = [
  {
    slug: 'shijie-bei-saicheng',
    title: '2026世界杯赛程 — 完整比赛时间表与对阵图',
    description: '2026美加墨世界杯完整赛程表，包括小组赛、淘汰赛、半决赛和决赛时间。48支球队的详细对阵安排，每日比赛时间表实时更新。',
    keywords: ['世界杯赛程', '世界杯赛程表', '世界杯比赛时间', '世界杯对阵', '2026世界杯赛程'],
    searchTerms: ['赛程', '比赛时间', '小组赛', '淘汰赛', '半决赛', '决赛', '对阵', '揭幕战'],
    category: 'match',
    faq: [
      { q: '2026世界杯什么时候开始？', a: '2026年FIFA世界杯将于2026年6月11日开幕，揭幕战在墨西哥城阿兹特克体育场举行。这是历史上首次由美国、加拿大、墨西哥三国联合主办的世界杯。' },
      { q: '世界杯决赛什么时候？', a: '2026世界杯决赛将于2026年7月19日在美国新泽西州的大都会人寿体育场举行。' },
      { q: '2026世界杯有多少支球队？', a: '2026世界杯扩军至48支球队，比往届32支增加了16支，意味着更多的比赛和更激烈的竞争。' },
    ],
  },
  {
    slug: 'shijie-bei-bifen',
    title: '世界杯比分 — 实时比分直播与最新战报',
    description: '2026世界杯实时比分更新，所有比赛的最新战报、进球详情、积分榜排名。阿根廷、巴西、法国等强队比分追踪。',
    keywords: ['世界杯比分', '世界杯最新比分', '世界杯战报', '世界杯结果'],
    searchTerms: ['比分', '战报', '结果', '进球', '积分榜'],
    category: 'match',
    faq: [
      { q: '怎么看世界杯实时比分？', a: '通过各大体育平台和新闻网站可以查看世界杯实时比分更新。本页面聚合所有世界杯比赛的最新比分和战报信息。' },
    ],
  },
  {
    slug: 'shijie-bei-guanyun-yuce',
    title: '世界杯冠军预测 2026 — 夺冠赔率与深度分析',
    description: '2026世界杯冠军预测分析：阿根廷、巴西、法国、英格兰、德国夺冠赔率对比。专家深度分析各队实力、赛程和夺冠可能性。',
    keywords: ['世界杯预测', '世界杯冠军预测', '世界杯赔率', '世界杯夺冠赔率'],
    searchTerms: ['预测', '赔率', '冠军', '夺冠', '分析'],
    category: 'analysis',
    faq: [
      { q: '2026世界杯谁是冠军热门？', a: '根据最新赔率和分析，阿根廷（卫冕冠军）、巴西、法国、英格兰被视为2026世界杯的夺冠热门。阿根廷拥有梅西等顶级球星，但面临48支球队的激烈竞争。' },
      { q: '世界杯哪个队最强？', a: '2026世界杯实力最强的球队包括阿根廷（卫冕冠军）、法国（2022亚军）、巴西（永远的热门）、英格兰和德国。各队在阵容深度、球星质量和战术体系上各有优势。' },
    ],
  },
  {
    slug: 'meixi-shijie-bei',
    title: '梅西世界杯 2026 — 梅西世界杯进球与最新动态',
    description: '梅西2026世界杯专题：梅西最新比赛动态、进球数据、阿根廷国家队表现。梅西能否带领阿根廷卫冕世界杯冠军？全程追踪。',
    keywords: ['梅西', '梅西世界杯', '梅西进球', '阿根廷国家队'],
    searchTerms: ['梅西', '阿根廷', 'Messi', '进球'],
    category: 'player',
    faq: [
      { q: '梅西拿过世界杯冠军吗？', a: '是的！梅西带领阿根廷夺得2022年卡塔尔世界杯冠军，这是他职业生涯中最重要的荣誉。2026年他将继续带领阿根廷力争卫冕。' },
    ],
  },
  {
    slug: 'c-luo-shijie-bei',
    title: 'C罗世界杯 2026 — C罗世界杯进球与最新动态',
    description: 'C罗2026世界杯专题：C罗最新比赛动态、进球数据、葡萄牙国家队表现。C罗的最后一次世界杯征程，能否圆梦？',
    keywords: ['C罗', 'C罗世界杯', 'C罗进球', '葡萄牙国家队'],
    searchTerms: ['C罗', '葡萄牙', 'Ronaldo', '进球'],
    category: 'player',
    faq: [
      { q: 'C罗拿过世界杯冠军吗？', a: 'C罗尚未获得过世界杯冠军。2026年很可能是他职业生涯最后一次世界杯机会，他与葡萄牙队将力争夺冠。' },
    ],
  },
  {
    slug: 'mubapei-shijie-bei',
    title: '姆巴佩世界杯 2026 — 法国超巨姆巴佩最新动态',
    description: '姆巴佩2026世界杯专题：追踪法国超级球星姆巴佩的最新比赛表现、进球数据和世界杯动态。新科世界冠军能否再度称王？',
    keywords: ['姆巴佩', '姆巴佩世界杯', '法国国家队'],
    searchTerms: ['姆巴佩', '法国', 'Mbappe'],
    category: 'player',
  },
  {
    slug: 'zhongguo-dui-shijie-bei',
    title: '中国队世界杯 — 中国足球世界杯最新动态',
    description: '中国队世界杯专题：中国国家足球队世界杯预选赛动态、出线形势分析、中国足球发展最新消息。持续关注中国足球的世界杯之路。',
    keywords: ['中国国家队', '中国足球', '国足', '中国队进世界杯了吗'],
    searchTerms: ['中国', '国足', '中国队'],
    category: 'team',
    faq: [
      { q: '中国队进世界杯了吗？', a: '中国国家足球队目前正在为世界杯资格而努力。中国足球正在持续发展，2026年扩军至48支球队也增加了亚洲区的出线名额。' },
    ],
  },
  {
    slug: 'shijie-bei-jiqing',
    title: '世界杯集锦 — 精彩进球与比赛回放',
    description: '2026世界杯精彩集锦：最佳进球、十佳球、比赛回放、绝杀瞬间。每天更新世界杯最精彩的高光时刻回顾。',
    keywords: ['世界杯集锦', '世界杯精彩集锦', '世界杯回放', '世界杯十佳球', '世界杯进球集锦'],
    searchTerms: ['集锦', '精彩', '回放', '进球', '十佳'],
    category: 'highlight',
  },
  {
    slug: 'shijie-bei-zhibo',
    title: '世界杯直播 — 免费在线直播与观看指南',
    description: '2026世界杯直播指南：免费在线直播平台、观看方式、比赛时间表。了解如何在中国在线观看世界杯所有比赛的直播和回放。',
    keywords: ['世界杯直播', '世界杯免费直播', '世界杯在线直播'],
    searchTerms: ['直播', '在线', '观看'],
    category: 'match',
  },
  {
    slug: 'shijie-bei-menpiao',
    title: '世界杯门票 2026 — 购票攻略与票价信息',
    description: '2026美加墨世界杯门票购买指南：购票渠道、票价信息、比赛场馆座位图。了解如何购买世界杯门票和旅行签证信息。',
    keywords: ['世界杯门票', '世界杯购票', '世界杯票价'],
    searchTerms: ['门票', '购票', '票价'],
    category: 'off-field',
  },
  {
    slug: 'shijie-bei-qiudui',
    title: '世界杯球队 — 2026全部参赛国家队分析',
    description: '2026世界杯48支参赛球队完整分析：阿根廷、巴西、法国、英格兰、德国、西班牙、葡萄牙等强队阵容与实力对比。',
    keywords: ['世界杯球队', '世界杯大名单', '世界杯阵容'],
    searchTerms: ['球队', '国家队', '大名单', '阵容'],
    category: 'team',
  },
  {
    slug: 'shijie-bei-sheshou-bang',
    title: '世界杯射手榜 2026 — 金靴奖争夺最新排名',
    description: '2026世界杯射手榜实时更新：金靴奖争夺者的进球数据排名。梅西、姆巴佩、C罗、哈兰德等顶级射手谁能夺得金靴？',
    keywords: ['世界杯射手榜', '世界杯金靴', '世界杯金球奖'],
    searchTerms: ['射手榜', '金靴', '进球', '射手'],
    category: 'player',
  },
  {
    slug: 'shijie-bei-jifen-bang',
    title: '世界杯积分榜 2026 — 小组赛实时积分排名',
    description: '2026世界杯小组赛积分榜实时更新：各小组积分排名、出线形势分析。48支球队的晋级之路一目了然。',
    keywords: ['世界杯积分榜', '世界杯排名', '世界杯小组赛'],
    searchTerms: ['积分榜', '排名', '小组', '出线'],
    category: 'match',
  },
  {
    slug: 'shijie-bei-lishi',
    title: '世界杯历史 — 历届冠军与经典回顾',
    description: '世界杯历史完整回顾：历届冠军、经典比赛、传奇球星、纪录保持者。从1930年到2026年的世界杯发展历程。',
    keywords: ['世界杯历史', '世界杯历届冠军', '世界杯纪录', '世界杯经典比赛'],
    searchTerms: ['历史', '冠军', '历届', '纪录', '经典'],
    category: 'analysis',
  },
  {
    slug: 'shijie-bei-changguan',
    title: '世界杯场馆 2026 — 16个主办城市球场介绍',
    description: '2026世界杯场馆全览：美国、加拿大、墨西哥16个主办城市的比赛场馆介绍。包括阿兹特克体育场、大都会人寿体育场等标志性球场。',
    keywords: ['世界杯场馆', '世界杯球场', '世界杯举办城市', '世界杯决赛场地'],
    searchTerms: ['场馆', '球场', '城市', '体育场'],
    category: 'off-field',
  },
  {
    slug: 'shijie-bei-xinwen',
    title: '世界杯新闻 — 2026世界杯中文新闻实时更新',
    description: '2026世界杯中文新闻聚合平台：最新世界杯消息、赛事动态、球队新闻、转会信息。每天24小时实时更新。',
    keywords: ['世界杯新闻', '世界杯最新消息', '世界杯中文新闻', '世界杯快讯'],
    searchTerms: ['新闻', '最新', '消息', '动态'],
    category: 'match',
  },
  {
    slug: 'shijie-bei-zhuanhui',
    title: '世界杯转会 — 球员转会市场最新动态',
    description: '2026世界杯转会市场最新动态：球员转会传闻、确认转会、合同更新。追踪梅西、C罗、姆巴佩等球星的转会信息。',
    keywords: ['世界杯转会', '球员转会', '转会传闻'],
    searchTerms: ['转会', '传闻', '合同'],
    category: 'off-field',
  },
  {
    slug: 'shijie-bei-shangbing',
    title: '世界杯伤病 — 球员伤病更新与恢复情况',
    description: '2026世界杯球员伤病更新：各队主力球员的伤病情况、恢复进展、能否出战等最新信息。关注关键球员的伤停状态。',
    keywords: ['世界杯伤病', '球员伤病'],
    searchTerms: ['伤病', '受伤', '恢复', '缺席'],
    category: 'off-field',
  },
  {
    slug: 'shijie-bei-kaishi-shijian',
    title: '世界杯什么时候开始 — 2026世界杯开幕倒计时',
    description: '2026世界杯将于6月11日开始！详细解答世界杯开始时间、揭幕战信息、举办国家、赛制变化等常见问题。',
    keywords: ['世界杯什么时候开始', '世界杯在哪里举办', '世界杯开幕', '2026世界杯'],
    searchTerms: ['开始', '开幕', '时间', '举办'],
    category: 'match',
    faq: [
      { q: '2026世界杯在哪里举办？', a: '2026世界杯由美国、加拿大和墨西哥三国联合主办，这是世界杯历史上首次由三个国家共同举办。比赛在16个主办城市进行。' },
      { q: '2026世界杯48队怎么分组？', a: '2026世界杯48支球队将分为12个小组，每组4支球队。小组前两名和8个成绩最好的小组第三名晋级32强淘汰赛。' },
      { q: '世界杯有多少支球队？', a: '2026年世界杯扩军至48支球队，比以往的32支球队赛制增加了16支参赛队伍。' },
    ],
  },
  {
    slug: 'yaxing-qiumi-shijie-bei',
    title: '亚洲球星世界杯 — 孙兴慜、三笘薰等亚洲之光',
    description: '2026世界杯亚洲球星专题：孙兴慜(韩国)、三笘薰(日本)、金玟哉(韩国)等亚洲顶级球员的世界杯表现与动态追踪。',
    keywords: ['孙兴慜', '三笘薰', '久保建英', '金玟哉', '日本国家队', '韩国国家队'],
    searchTerms: ['孙兴慜', '三笘薰', '日本', '韩国', '亚洲'],
    category: 'player',
  },
];

// ============================================================
// 辅助函数
// ============================================================

/** 根据落地页配置搜索匹配的新闻 */
export async function getSEOContent(page: SEOLandingPage, limit = 30): Promise<NewsItem[]> {
  const allNews = await getAllNews();
  const matches = allNews.filter(item => {
    const text = `${item.title} ${item.summary} ${item.tags.join(' ')}`.toLowerCase();
    return page.searchTerms.some(term => text.includes(term.toLowerCase()));
  });
  return matches.slice(0, limit);
}

/** 生成SEO落地页的元数据 */
export function generateSEOPageMetadata(page: SEOLandingPage): Metadata {
  const url = `${SITE_URL}/seo/${page.slug}`;
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url },
    keywords: page.keywords,
    openGraph: {
      title: page.title,
      description: page.description,
      type: 'article',
      url,
      locale: 'zh_CN',
      siteName: SITE_NAME,
    },
    twitter: {
      card: 'summary',
      title: page.title,
      description: page.description,
    },
    robots: { index: true, follow: true, 'max-snippet': -1 },
  };
}

/** 生成FAQ结构化数据 */
export function generateFAQJsonLd(faqs: { q: string; a: string }[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.a,
      },
    })),
  };
}

/** 生成专题页结构化数据 */
export function generateCollectionPageJsonLd(page: SEOLandingPage, itemCount: number): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: page.title,
    description: page.description,
    url: `${SITE_URL}/seo/${page.slug}`,
    about: {
      '@type': 'Thing',
      name: page.keywords[0],
    },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: itemCount,
    },
  };
}

/** 获取所有SEO页面的slug列表 (用于sitemap) */
export function getAllSEOSlugs(): string[] {
  return SEO_PAGES.map(p => p.slug);
}

/** 根据slug获取落地页配置 */
export function getSEOPageBySlug(slug: string): SEOLandingPage | undefined {
  return SEO_PAGES.find(p => p.slug === slug);
}
