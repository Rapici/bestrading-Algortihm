export interface NewsItem {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string | null;
  summary?: string;
}

export interface ProviderNewsResponse {
  configured: boolean;
  symbol: string;
  news: NewsItem[];
  fundamentals?: Record<string, unknown> | null;
  error?: string;
}
