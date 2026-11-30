import { createApifyNewsHandler } from '@/lib/providers/apifyNewsRoute';

export const GET = createApifyNewsHandler({
  sourceName: 'TradingView',
  actorIdEnvVar: 'APIFY_TRADINGVIEW_ACTOR_ID',
  cacheKeyPrefix: 'tradingview-news',
  buildInput: (symbol) => ({
    // NOTE: best-effort guess. Check the "Input" tab of the actual
    // TradingView actor you pick on Apify's marketplace and adjust.
    symbol,
    search: symbol,
    maxItems: 10,
  }),
  normalizeItem: (item, index, source) => ({
    id: String(item.id ?? item.url ?? item.link ?? `tradingview-${index}`),
    title: item.title ?? item.headline ?? 'Untitled',
    url: item.url ?? item.link ?? '#',
    source,
    publishedAt: item.publishedAt ?? item.date ?? item.pubDate ?? null,
    summary: item.summary ?? item.description,
  }),
});
