import { NextRequest, NextResponse } from 'next/server';
import { runApifyActor } from './apify';
import { getCached } from './cache';
import { NewsItem, ProviderNewsResponse } from './types';

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes — Apify runs are slow and billed per run

interface ApifyNewsRouteConfig {
  sourceName: string;
  actorIdEnvVar: string;
  cacheKeyPrefix: string;
  buildInput: (symbol: string) => Record<string, unknown>;
  normalizeItem: (item: Record<string, any>, index: number, sourceName: string) => NewsItem;
}

/**
 * Builds a GET handler for a "symbol -> news" route backed by an Apify actor.
 * Add a new source by writing its input/normalize functions and registering
 * the route below — no need to duplicate the fetch/cache/error boilerplate.
 */
export function createApifyNewsHandler(config: ApifyNewsRouteConfig) {
  return async function GET(request: NextRequest) {
    const symbol = request.nextUrl.searchParams.get('symbol');

    if (!symbol) {
      return NextResponse.json({ error: 'Symbol is required' }, { status: 400 });
    }

    const token = process.env.APIFY_TOKEN;
    const actorId = process.env[config.actorIdEnvVar];

    if (!token || !actorId) {
      const response: ProviderNewsResponse = {
        configured: false,
        symbol,
        news: [],
        error: `APIFY_TOKEN and/or ${config.actorIdEnvVar} are not set on the server.`,
      };
      return NextResponse.json(response);
    }

    try {
      const items = await getCached(
        `${config.cacheKeyPrefix}:${symbol.toUpperCase()}`,
        CACHE_TTL_MS,
        () => runApifyActor<Record<string, any>>(actorId, token, config.buildInput(symbol))
      );

      const news = items.slice(0, 10).map((item, index) => config.normalizeItem(item, index, config.sourceName));

      const response: ProviderNewsResponse = { configured: true, symbol, news };
      return NextResponse.json(response);
    } catch (error: any) {
      const response: ProviderNewsResponse = {
        configured: true,
        symbol,
        news: [],
        error: error.message || `Failed to fetch ${config.sourceName} data`,
      };
      return NextResponse.json(response, { status: 502 });
    }
  };
}
