import { NextRequest, NextResponse } from 'next/server';

// Search for symbols using Yahoo Finance API
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get('q');

  if (!query) {
    return NextResponse.json({ results: [] });
  }

  try {
    // Use Yahoo Finance search API
    const response = await fetch(
      `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=10&newsCount=0&enableFuzzyQuery=false&quotesQueryId=tss_match_phrase_query`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      }
    );

    if (!response.ok) {
      throw new Error('Yahoo Finance API error');
    }

    const data = await response.json();
    
    const results = (data.quotes || []).map((quote: any) => ({
      symbol: quote.symbol,
      name: quote.shortname || quote.longname || quote.symbol,
      type: mapQuoteType(quote.quoteType),
      exchange: quote.exchange || quote.exchDisp || 'Unknown',
    }));

    return NextResponse.json({ results });
  } catch (error) {
    // Fallback to local data
    const fallbackResults = getFallbackResults(query);
    return NextResponse.json({ results: fallbackResults });
  }
}

function mapQuoteType(type: string): string {
  const typeMap: Record<string, string> = {
    EQUITY: 'Stock',
    ETF: 'ETF',
    MUTUALFUND: 'Fund',
    CRYPTOCURRENCY: 'Crypto',
    CURRENCY: 'Forex',
    INDEX: 'Index',
    FUTURE: 'Futures',
    OPTION: 'Option',
  };
  return typeMap[type] || type || 'Stock';
}

function getFallbackResults(query: string) {
  const popularSymbols = [
    { symbol: 'AAPL', name: 'Apple Inc.', type: 'Stock', exchange: 'NASDAQ' },
    { symbol: 'GOOGL', name: 'Alphabet Inc.', type: 'Stock', exchange: 'NASDAQ' },
    { symbol: 'MSFT', name: 'Microsoft Corporation', type: 'Stock', exchange: 'NASDAQ' },
    { symbol: 'AMZN', name: 'Amazon.com Inc.', type: 'Stock', exchange: 'NASDAQ' },
    { symbol: 'TSLA', name: 'Tesla Inc.', type: 'Stock', exchange: 'NASDAQ' },
    { symbol: 'NVDA', name: 'NVIDIA Corporation', type: 'Stock', exchange: 'NASDAQ' },
    { symbol: 'META', name: 'Meta Platforms Inc.', type: 'Stock', exchange: 'NASDAQ' },
    { symbol: 'BTC-USD', name: 'Bitcoin USD', type: 'Crypto', exchange: 'CCC' },
    { symbol: 'ETH-USD', name: 'Ethereum USD', type: 'Crypto', exchange: 'CCC' },
    { symbol: 'SPY', name: 'SPDR S&P 500 ETF', type: 'ETF', exchange: 'NYSE' },
    { symbol: 'QQQ', name: 'Invesco QQQ Trust', type: 'ETF', exchange: 'NASDAQ' },
    { symbol: 'EUR=X', name: 'EUR/USD', type: 'Forex', exchange: 'CCY' },
    { symbol: 'GBP=X', name: 'GBP/USD', type: 'Forex', exchange: 'CCY' },
    { symbol: 'JPY=X', name: 'USD/JPY', type: 'Forex', exchange: 'CCY' },
    { symbol: 'GC=F', name: 'Gold Futures', type: 'Futures', exchange: 'COMEX' },
    { symbol: 'CL=F', name: 'Crude Oil Futures', type: 'Futures', exchange: 'NYMEX' },
  ];

  const q = query.toLowerCase();
  return popularSymbols.filter(
    (s) =>
      s.symbol.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q)
  );
}
