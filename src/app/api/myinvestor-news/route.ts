import { NextRequest, NextResponse } from 'next/server';
import { getCached } from '@/lib/providers/cache';
import { listMyInvestorTools, callMyInvestorTool } from '@/lib/providers/myinvestorMcp';

// Calls MyInvestor's official MCP server (https://mcp.myinvestor.es/mcp, no
// auth required) to look up a symbol in their stock catalog. Results are
// cached per symbol since the catalog doesn't change minute to minute.
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const SEARCH_TOOL_NAME = 'search_stocks';

export interface MyInvestorInstrument {
  id: string;
  name: string;
  type: string;
  isin: string | null;
}

export async function GET(request: NextRequest) {
  const symbol = request.nextUrl.searchParams.get('symbol');

  if (!symbol) {
    return NextResponse.json({ error: 'Symbol is required' }, { status: 400 });
  }

  try {
    const instruments = await getCached(
      `myinvestor-mcp:${symbol.toUpperCase()}`,
      CACHE_TTL_MS,
      () => searchMyInvestorInstruments(symbol)
    );

    return NextResponse.json({ configured: true, symbol, instruments });
  } catch (error: any) {
    return NextResponse.json(
      {
        configured: true,
        symbol,
        instruments: [],
        error: error.message || 'Failed to query MyInvestor MCP',
      },
      { status: 502 }
    );
  }
}

async function searchMyInvestorInstruments(symbol: string): Promise<MyInvestorInstrument[]> {
  // Fetch the tool catalog first, so a rename/removal on MyInvestor's side
  // fails with a clear message instead of silently calling a stale tool name.
  const tools = await listMyInvestorTools();
  const tool = tools.find((t) => t.name === SEARCH_TOOL_NAME);

  if (!tool) {
    throw new Error(`"${SEARCH_TOOL_NAME}" tool not found in MyInvestor's MCP catalog`);
  }

  const result = await callMyInvestorTool<any>(SEARCH_TOOL_NAME, { query: symbol, limit: 5 });
  const items: any[] = result?.structuredContent?.data?.instruments ?? [];

  return items.map((item) => ({
    id: item.ticker ?? item.isin ?? symbol,
    name: item.name ?? 'Unknown',
    type: item.product_type ?? 'unknown',
    isin: item.isin ?? null,
  }));
}
