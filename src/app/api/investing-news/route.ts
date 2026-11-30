import { createApifyNewsHandler } from '@/lib/providers/apifyNewsRoute';

export const GET = createApifyNewsHandler({
  sourceName: 'Investing.com',
  actorIdEnvVar: 'APIFY_INVESTING_ACTOR_ID',
  cacheKeyPrefix: 'investing-news',
  buildInput: (symbol) => ({
    // NOTE: best-effort guess. Check the "Input" tab of the actual
    // Investing.com actor you pick on Apify's marketplace and adjust.
    symbol,
    search: symbol,
    maxItems: 10,
  }),
  normalizeItem: (item, index, source) => ({
    id: String(item.id ?? item.url ?? item.link ?? `investing-${index}`),
    title: item.title ?? item.headline ?? 'Untitled',
    url: item.url ?? item.link ?? '#',
    source,
    publishedAt: item.publishedAt ?? item.date ?? item.pubDate ?? null,
    summary: item.summary ?? item.description,
  }),
});
