import { NextRequest, NextResponse } from 'next/server';
import { resolveConversionRate } from '@/lib/exchangeRate';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const symbol = searchParams.get('symbol');
  const requestedCurrency = (searchParams.get('currency') || 'EUR').toUpperCase();

  if (!symbol) {
    return NextResponse.json({ error: 'Symbol is required' }, { status: 400 });
  }

  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1m&range=1d`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`Yahoo Finance API error: ${response.status}`);
    }

    const data = await response.json();

    if (data.chart.error) {
      throw new Error(data.chart.error.description);
    }

    const meta = data.chart.result[0].meta;
    const quotes = data.chart.result[0].indicators?.quote?.[0];

    let currentPrice = meta.regularMarketPrice;
    if (currentPrice === undefined || currentPrice === null) {
      if (quotes?.close && quotes.close.length > 0) {
        for (let i = quotes.close.length - 1; i >= 0; i--) {
          if (quotes.close[i] !== null && quotes.close[i] !== undefined) {
            currentPrice = quotes.close[i];
            break;
          }
        }
      }
    }
    if (currentPrice === undefined || currentPrice === null) {
      currentPrice = meta.previousClose || meta.chartPreviousClose || 0;
    }

    let previousClose = meta.regularMarketPreviousClose;
    if (previousClose === undefined || previousClose === null) previousClose = meta.previousClose;
    if (previousClose === undefined || previousClose === null) previousClose = meta.chartPreviousClose;
    if (previousClose === undefined || previousClose === null || previousClose === 0) {
      if (quotes?.open && quotes.open.length > 0) previousClose = quotes.open[0] || currentPrice;
      else previousClose = currentPrice;
    }

    let change = meta.regularMarketChange;
    if (change === undefined || change === null) change = currentPrice - previousClose;

    let changePercent = meta.regularMarketChangePercent;
    if (changePercent === undefined || changePercent === null) changePercent = previousClose > 0 ? ((change / previousClose) * 100) : 0;

    // Convert prices to the requested display currency. Only USD<->EUR is
    // supported; any other native currency (GBP, JPY, ...) is left as-is.
    const nativeCurrency = (meta.currency || 'USD').toUpperCase();
    let outputCurrency = nativeCurrency;

    const conversionRate = await resolveConversionRate(nativeCurrency, requestedCurrency);
    if (conversionRate !== null && conversionRate !== 1) {
      currentPrice *= conversionRate;
      previousClose *= conversionRate;
      change *= conversionRate;
      outputCurrency = requestedCurrency;
      // changePercent is a ratio and is unaffected by currency conversion.
    }

    return NextResponse.json({
      symbol: meta.symbol || symbol,
      currentPrice: roundPrice(currentPrice),
      previousClose: roundPrice(previousClose),
      change: roundPrice(change),
      changePercent: roundPrice(changePercent),
      currency: outputCurrency,
      marketState: meta.marketState || 'REGULAR',
      exchangeName: meta.exchangeName || meta.exchange,
      timestamp: Date.now(),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch quote' }, { status: 500 });
  }
}

function roundPrice(price: number): number {
  if (price === undefined || price === null || isNaN(price)) return 0;
  if (price > 1000) return Math.round(price * 10000) / 10000;
  if (price > 1) return Math.round(price * 10000) / 10000;
  return Math.round(price * 100000000) / 100000000;
}
