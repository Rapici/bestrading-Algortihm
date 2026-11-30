import { LanguageCode } from '@/store/useAppStore';

type Builder = (match: RegExpMatchArray) => string;

interface Rule {
  pattern: RegExp;
  ca: Builder;
  es: Builder;
}

// Mirrors the exact English sentence templates produced by generateSummary()
// and detectPatterns() in src/app/api/market/route.ts (see the comment
// there). Matched in order; the first pattern that matches wins.
const RULES: Rule[] = [
  {
    pattern: /^Price \(\$([\d,.]+)\) is above EMA 20 \(\$([\d,.]+)\)$/,
    ca: (m) => `El preu ($${m[1]}) és per sobre de l'EMA 20 ($${m[2]})`,
    es: (m) => `El precio ($${m[1]}) está por encima de la EMA 20 ($${m[2]})`,
  },
  {
    pattern: /^Price \(\$([\d,.]+)\) is below EMA 20 \(\$([\d,.]+)\)$/,
    ca: (m) => `El preu ($${m[1]}) és per sota de l'EMA 20 ($${m[2]})`,
    es: (m) => `El precio ($${m[1]}) está por debajo de la EMA 20 ($${m[2]})`,
  },
  {
    pattern: /^EMA 20 is above EMA 50 \(bullish alignment\)$/,
    ca: () => `EMA 20 per sobre de l'EMA 50 (alineació alcista)`,
    es: () => `EMA 20 por encima de la EMA 50 (alineación alcista)`,
  },
  {
    pattern: /^EMA 20 is below EMA 50 \(bearish alignment\)$/,
    ca: () => `EMA 20 per sota de l'EMA 50 (alineació baixista)`,
    es: () => `EMA 20 por debajo de la EMA 50 (alineación bajista)`,
  },
  {
    pattern: /^RSI at ([\d.]+) - Overbought territory$/,
    ca: (m) => `RSI a ${m[1]} - Zona de sobrecompra`,
    es: (m) => `RSI en ${m[1]} - Zona de sobrecompra`,
  },
  {
    pattern: /^RSI at ([\d.]+) - Oversold territory$/,
    ca: (m) => `RSI a ${m[1]} - Zona de sobrevenda`,
    es: (m) => `RSI en ${m[1]} - Zona de sobreventa`,
  },
  {
    pattern: /^RSI at ([\d.]+) - Bullish momentum$/,
    ca: (m) => `RSI a ${m[1]} - Impuls alcista`,
    es: (m) => `RSI en ${m[1]} - Impulso alcista`,
  },
  {
    pattern: /^RSI at ([\d.]+) - Bearish momentum$/,
    ca: (m) => `RSI a ${m[1]} - Impuls baixista`,
    es: (m) => `RSI en ${m[1]} - Impulso bajista`,
  },
  {
    pattern: /^MACD histogram is positive \(bullish momentum\)$/,
    ca: () => `L'histograma del MACD és positiu (impuls alcista)`,
    es: () => `El histograma del MACD es positivo (impulso alcista)`,
  },
  {
    pattern: /^MACD histogram is negative \(bearish momentum\)$/,
    ca: () => `L'histograma del MACD és negatiu (impuls baixista)`,
    es: () => `El histograma del MACD es negativo (impulso bajista)`,
  },
  {
    pattern: /^Price is above 200 SMA \(long-term bullish\)$/,
    ca: () => `El preu és per sobre de la SMA 200 (alcista a llarg termini)`,
    es: () => `El precio está por encima de la SMA 200 (alcista a largo plazo)`,
  },
  {
    pattern: /^Price is below 200 SMA \(long-term bearish\)$/,
    ca: () => `El preu és per sota de la SMA 200 (baixista a llarg termini)`,
    es: () => `El precio está por debajo de la SMA 200 (bajista a largo plazo)`,
  },
  {
    pattern: /^Bullish structure with (\d+) buy signals\. Watch resistance at \$([\d,.]+)\.$/,
    ca: (m) => `Estructura alcista amb ${m[1]} senyals de compra. Vigila la resistència a $${m[2]}.`,
    es: (m) => `Estructura alcista con ${m[1]} señales de compra. Vigila la resistencia en $${m[2]}.`,
  },
  {
    pattern: /^Bearish structure with (\d+) sell signals\. Watch support at \$([\d,.]+)\.$/,
    ca: (m) => `Estructura baixista amb ${m[1]} senyals de venda. Vigila el suport a $${m[2]}.`,
    es: (m) => `Estructura bajista con ${m[1]} señales de venta. Vigila el soporte en $${m[2]}.`,
  },
  {
    pattern: /^Neutral\/consolidating\. Range between \$([\d,.]+) and \$([\d,.]+)\.$/,
    ca: (m) => `Neutral/en consolidació. Rang entre $${m[1]} i $${m[2]}.`,
    es: (m) => `Neutral/en consolidación. Rango entre $${m[1]} y $${m[2]}.`,
  },
  {
    pattern: /^Consider long positions with stops below \$([\d,.]+)\. Target: \$([\d,.]+) \(([\d.]+)% upside\)\.$/,
    ca: (m) =>
      `Considera posicions llargues amb stop per sota de $${m[1]}. Objectiu: $${m[2]} (${m[3]}% de potencial a l'alça).`,
    es: (m) =>
      `Considera posiciones largas con stop por debajo de $${m[1]}. Objetivo: $${m[2]} (${m[3]}% de potencial al alza).`,
  },
  {
    pattern: /^Consider short positions or reducing exposure\. Stop above \$([\d,.]+)\. Support target: \$([\d,.]+)\.$/,
    ca: (m) =>
      `Considera posicions curtes o reduir l'exposició. Stop per sobre de $${m[1]}. Objectiu de suport: $${m[2]}.`,
    es: (m) =>
      `Considera posiciones cortas o reducir la exposición. Stop por encima de $${m[1]}. Objetivo de soporte: $${m[2]}.`,
  },
  {
    pattern: /^Wait for breakout confirmation\. Buy above \$([\d,.]+) or sell below \$([\d,.]+)\.$/,
    ca: (m) => `Espera confirmació de ruptura. Compra per sobre de $${m[1]} o ven per sota de $${m[2]}.`,
    es: (m) => `Espera confirmación de ruptura. Compra por encima de $${m[1]} o vende por debajo de $${m[2]}.`,
  },
  {
    pattern: /^Price is making higher highs, indicating bullish momentum\.$/,
    ca: () => `El preu fa màxims més alts, indicant impuls alcista.`,
    es: () => `El precio marca máximos más altos, indicando impulso alcista.`,
  },
  {
    pattern: /^Price is making lower lows, indicating bearish momentum\.$/,
    ca: () => `El preu fa mínims més baixos, indicant impuls baixista.`,
    es: () => `El precio marca mínimos más bajos, indicando impulso bajista.`,
  },
  {
    pattern: /^Price is consolidating in a tight ([\d.]+)% range\.$/,
    ca: (m) => `El preu es consolida en un rang ajustat del ${m[1]}%.`,
    es: (m) => `El precio se consolida en un rango ajustado del ${m[1]}%.`,
  },
  {
    pattern: /^EMA 20 crossed above EMA 50, signaling potential bullish trend\.$/,
    ca: () => `L'EMA 20 ha creuat per sobre de l'EMA 50, assenyalant una possible tendència alcista.`,
    es: () => `La EMA 20 ha cruzado por encima de la EMA 50, señalando una posible tendencia alcista.`,
  },
  {
    pattern: /^EMA 20 crossed below EMA 50, signaling potential bearish trend\.$/,
    ca: () => `L'EMA 20 ha creuat per sota de l'EMA 50, assenyalant una possible tendència baixista.`,
    es: () => `La EMA 20 ha cruzado por debajo de la EMA 50, señalando una posible tendencia bajista.`,
  },
];

/**
 * Best-effort translation of the fixed English sentence templates that
 * /api/market's generateSummary()/detectPatterns() return (signal messages,
 * shortTermOutlook, recommendation, pattern descriptions). Matches the text
 * against the known templates and re-renders it in the active language,
 * preserving the interpolated numbers. Text that doesn't match any known
 * template (API wording changed, or an unexpected value) is returned
 * unchanged rather than shown broken.
 */
export function translateMarketText(text: string | undefined | null, locale: LanguageCode): string {
  if (!text) return '';
  if (locale === 'en') return text;

  for (const rule of RULES) {
    const match = text.match(rule.pattern);
    if (match) return (locale === 'ca' ? rule.ca : rule.es)(match);
  }

  return text;
}
