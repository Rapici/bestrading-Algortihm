const EXCHANGE_RATE_TTL_MS = 60 * 60 * 1000; // 1 hour
const FALLBACK_USD_EUR_RATE = 0.92;

let cachedUsdToEurRate: { rate: number; fetchedAt: number } | null = null;

// USD/EUR rate, cached for an hour so frequent polling (e.g. /api/quote's
// 500ms client loop) doesn't hammer the external exchange-rate API.
export async function getUsdToEurRate(): Promise<number> {
  if (cachedUsdToEurRate && Date.now() - cachedUsdToEurRate.fetchedAt < EXCHANGE_RATE_TTL_MS) {
    return cachedUsdToEurRate.rate;
  }

  // Primary: Frankfurter (ECB-backed, free, no API key required).
  // exchangerate.host now redirects to a paid APILayer signup, so it's not usable here.
  try {
    const response = await fetch('https://api.frankfurter.app/latest?from=USD&to=EUR', {
      cache: 'no-store',
    });
    if (response.ok) {
      const data = await response.json();
      const rate = data?.rates?.EUR;
      if (typeof rate === 'number' && rate > 0) {
        cachedUsdToEurRate = { rate, fetchedAt: Date.now() };
        return rate;
      }
    }
  } catch {
    // fall through to secondary source
  }

  // Secondary: open.er-api.com (free, no API key required).
  try {
    const response = await fetch('https://open.er-api.com/v6/latest/USD', {
      cache: 'no-store',
    });
    if (response.ok) {
      const data = await response.json();
      const rate = data?.rates?.EUR;
      if (typeof rate === 'number' && rate > 0) {
        cachedUsdToEurRate = { rate, fetchedAt: Date.now() };
        return rate;
      }
    }
  } catch {
    // fall through to fallback
  }

  // Both sources failed: reuse the last known rate even if stale, otherwise a hardcoded fallback.
  return cachedUsdToEurRate?.rate ?? FALLBACK_USD_EUR_RATE;
}

/**
 * Resolves a conversion rate between two currencies. Only USD<->EUR is
 * supported; returns null for any other pair (native currency is kept as-is).
 */
export async function resolveConversionRate(
  nativeCurrency: string,
  requestedCurrency: string
): Promise<number | null> {
  if (nativeCurrency === requestedCurrency) return 1;
  if (nativeCurrency === 'USD' && requestedCurrency === 'EUR') return getUsdToEurRate();
  if (nativeCurrency === 'EUR' && requestedCurrency === 'USD') return 1 / (await getUsdToEurRate());
  return null;
}
