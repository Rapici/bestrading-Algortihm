import { NextRequest, NextResponse } from 'next/server';
import { getCached } from './cache';
import { NewsItem, ProviderNewsResponse } from './types';

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

interface GenericNewsRouteConfig {
  sourceName: string;
  baseUrlEnvVar: string;
  apiKeyEnvVar: string;
  cacheKeyPrefix: string;
  fetchNews: (baseUrl: string, apiKey: string, symbol: string) => Promise<NewsItem[]>;
}

/**
 * Builds a GET handler for a "symbol -> news" route backed by a direct REST
 * API (as opposed to an Apify actor). Used for sources without a public
 * scraping actor, where you plug in the real endpoint/auth once known.
 */
export function createGenericNewsHandler(config: GenericNewsRouteConfig) {
  return async function GET(request: NextRequest) {
    const symbol = request.nextUrl.searchParams.get('symbol');

    if (!symbol) {
      return NextResponse.json({ error: 'Symbol is required' }, { status: 400 });
    }

    const baseUrl = process.env[config.baseUrlEnvVar];
    const apiKey = process.env[config.apiKeyEnvVar];

    if (!baseUrl || !apiKey) {
      const response: ProviderNewsResponse = {
        configured: false,
        symbol,
        news: [],
        error: `${config.baseUrlEnvVar} and/or ${config.apiKeyEnvVar} are not set on the server.`,
      };
      return NextResponse.json(response);
    }

    try {
      const news = await getCached(
        `${config.cacheKeyPrefix}:${symbol.toUpperCase()}`,
        CACHE_TTL_MS,
        () => config.fetchNews(baseUrl, apiKey, symbol)
      );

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
