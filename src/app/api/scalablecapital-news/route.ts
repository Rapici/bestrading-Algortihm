import { createGenericNewsHandler } from '@/lib/providers/genericNewsRoute';

// NOTE: Scalable Capital does not publish a public news/fundamentals API. Set
// SCALABLECAPITAL_API_URL and SCALABLECAPITAL_API_KEY once you have the real
// endpoint, and adjust the request/response mapping below to match its shape.
export const GET = createGenericNewsHandler({
  sourceName: 'Scalable Capital',
  baseUrlEnvVar: 'SCALABLECAPITAL_API_URL',
  apiKeyEnvVar: 'SCALABLECAPITAL_API_KEY',
  cacheKeyPrefix: 'scalablecapital-news',
  fetchNews: async (baseUrl, apiKey, symbol) => {
    const url = `${baseUrl}?symbol=${encodeURIComponent(symbol)}`;
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`Scalable Capital API error (${response.status})`);
    }

    const data = await response.json();
    const items: any[] = Array.isArray(data) ? data : data.items ?? data.news ?? [];

    return items.map((item, index) => ({
      id: String(item.id ?? item.url ?? `scalablecapital-${index}`),
      title: item.title ?? item.headline ?? 'Untitled',
      url: item.url ?? item.link ?? '#',
      source: 'Scalable Capital',
      publishedAt: item.publishedAt ?? item.date ?? null,
      summary: item.summary ?? item.description,
    }));
  },
});
