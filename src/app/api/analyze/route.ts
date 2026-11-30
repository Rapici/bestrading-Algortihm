import { NextRequest, NextResponse } from 'next/server';
import { aiProviders } from '@/lib/ai/registry';
import { AIProviderResult } from '@/lib/ai/types';
import { getCached } from '@/lib/providers/cache';

const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes — AI calls are slow/costly, avoid re-running on rapid re-clicks

const LANGUAGE_NAMES: Record<string, string> = {
  ca: 'català',
  es: 'español',
  en: 'English',
};

export async function GET(request: NextRequest) {
  const symbol = request.nextUrl.searchParams.get('symbol');
  const lang = (request.nextUrl.searchParams.get('lang') || 'ca').toLowerCase();

  if (!symbol) {
    return NextResponse.json({ error: 'Symbol is required' }, { status: 400 });
  }

  try {
    const technicals = await fetchTechnicals(request, symbol);
    const prompt = buildPrompt(symbol, technicals, lang);

    const results = await getCached(`ai-analysis:${symbol.toUpperCase()}:${lang}`, CACHE_TTL_MS, () =>
      runAllProviders(prompt)
    );

    return NextResponse.json({ symbol, language: lang, results });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to analyze symbol' }, { status: 500 });
  }
}

// Pulls price + indicators from the app's own existing routes rather than
// recomputing them, so /api/analyze always reflects the same numbers the
// chart and the quote panel are showing.
async function fetchTechnicals(request: NextRequest, symbol: string) {
  const origin = request.nextUrl.origin;

  const [quoteRes, marketRes] = await Promise.all([
    fetch(`${origin}/api/quote?symbol=${encodeURIComponent(symbol)}`, { cache: 'no-store' }),
    fetch(`${origin}/api/market?symbol=${encodeURIComponent(symbol)}&interval=1d&range=3mo`, {
      cache: 'no-store',
    }),
  ]);

  const quote = quoteRes.ok ? await quoteRes.json() : null;
  const market = marketRes.ok ? await marketRes.json() : null;

  return { quote, market };
}

function buildPrompt(symbol: string, technicals: { quote: any; market: any }, lang: string): string {
  const { quote, market } = technicals;
  const summary = market?.summary;
  const metadata = market?.metadata;
  const lastRsi = market?.rsi?.[market.rsi.length - 1]?.value;
  const lastMacd = market?.macd?.[market.macd.length - 1];

  const languageName = LANGUAGE_NAMES[lang] || LANGUAGE_NAMES.ca;
  const currentPrice = quote?.currentPrice ?? metadata?.currentPrice;
  const currency = quote?.currency ?? metadata?.currency ?? '';
  const change = quote?.change ?? metadata?.change;
  const changePercent = quote?.changePercent ?? metadata?.changePercent;

  const lines = [
    `Ets un analista financer. Analitza breument l'actiu "${symbol}" amb aquestes dades tècniques:`,
    `- Preu actual: ${currentPrice ?? 'N/D'} ${currency}`,
    `- Variació: ${change ?? 'N/D'} (${changePercent ?? 'N/D'}%)`,
    `- RSI (14): ${lastRsi ?? 'N/D'}`,
    `- MACD: línia=${lastMacd?.macd ?? 'N/D'}, senyal=${lastMacd?.signal ?? 'N/D'}, histograma=${lastMacd?.histogram ?? 'N/D'}`,
    `- Biaix tècnic calculat: ${summary?.bias ?? 'N/D'} (confiança ${summary?.confidence ?? 'N/D'}%)`,
    `- Suport immediat: ${summary?.keyLevels?.immediateSupport ?? 'N/D'}, resistència immediata: ${summary?.keyLevels?.immediateResistance ?? 'N/D'}`,
    `- Recomanació del sistema: ${summary?.recommendation ?? 'N/D'}`,
    '',
    `Escriu una anàlisi breu (màxim 4-5 frases) en ${languageName}, directa i útil per a un inversor particular.`,
    'No és consell financer personalitzat ni una garantia de resultats; deixa-ho clar de forma breu al final.',
  ];

  return lines.join('\n');
}

async function runAllProviders(prompt: string): Promise<AIProviderResult[]> {
  const settled = await Promise.allSettled(
    aiProviders.map(async (provider): Promise<AIProviderResult> => {
      if (!provider.isConfigured()) {
        return { provider: provider.id, name: provider.name, configured: false };
      }
      const text = await provider.generate(prompt);
      return { provider: provider.id, name: provider.name, configured: true, text };
    })
  );

  return settled.map((result, index) => {
    if (result.status === 'fulfilled') return result.value;
    const provider = aiProviders[index];
    return {
      provider: provider.id,
      name: provider.name,
      configured: true,
      error: (result.reason as Error)?.message || 'Unknown error',
    };
  });
}
