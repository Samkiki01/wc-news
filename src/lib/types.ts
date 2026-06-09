export type Category = 'match' | 'team' | 'player' | 'highlight' | 'analysis' | 'off-field';

export interface NewsItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  sourceName: string;
  sourceUrl: string;
  imageUrl: string;
  category: Category;
  tags: string[];
  publishedAt: string;
  fetchedAt: string;
}
