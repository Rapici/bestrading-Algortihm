'use client';

import React, { useEffect, useRef, useCallback, useState } from 'react';
import {
  createChart,
  IChartApi,
  ISeriesApi,
  CandlestickData,
  LineData,
  HistogramData,
  Time,
} from 'lightweight-charts';
import { useTranslations } from 'next-intl';
import { Calendar, GitCompareArrows, X } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CandleData } from '@/types';
import { sanitizeTimeSeries } from '@/lib/sanitizeTimeSeries';
import { cn, formatPrice } from '@/lib/utils';

interface ComparePoint {
  time: number;
  price: number;
}

export default function TradingChart() {
  const t = useTranslations();
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const ema20SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const ema50SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const sma200SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const supportLinesRef = useRef<ISeriesApi<'Line'>[]>([]);
  const resistanceLinesRef = useRef<ISeriesApi<'Line'>[]>([]);
  const forecastSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const forecastSeparatorRef = useRef<ISeriesApi<'Line'> | null>(null);

  const { analysisResult, indicators, chartSettings } = useAppStore();
  const [rangeFrom, setRangeFrom] = useState('');
  const [rangeTo, setRangeTo] = useState('');
  const [compareMode, setCompareMode] = useState(false);
  const [comparePoints, setComparePoints] = useState<ComparePoint[]>([]);

  const applyDateRange = useCallback(() => {
    if (!chartRef.current || !rangeFrom || !rangeTo) return;
    const from = Math.floor(new Date(rangeFrom).getTime() / 1000) as Time;
    const to = Math.floor(new Date(rangeTo).getTime() / 1000) as Time;
    if (!from || !to || from >= to) return;
    chartRef.current.timeScale().setVisibleRange({ from, to });
  }, [rangeFrom, rangeTo]);

  const toggleCompareMode = useCallback(() => {
    setCompareMode((prev) => !prev);
    setComparePoints([]);
  }, []);

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: '#131722' },
        textColor: '#d1d4dc',
      },
      grid: {
        vertLines: { color: chartSettings.showGrid ? '#1e222d' : 'transparent' },
        horzLines: { color: chartSettings.showGrid ? '#1e222d' : 'transparent' },
      },
      crosshair: {
        mode: chartSettings.showCrosshair ? 1 : 0,
        vertLine: {
          color: '#758696',
          width: 1,
          style: 2,
          labelBackgroundColor: '#2a2e39',
        },
        horzLine: {
          color: '#758696',
          width: 1,
          style: 2,
          labelBackgroundColor: '#2a2e39',
        },
      },
      rightPriceScale: {
        borderColor: '#2a2e39',
        visible: chartSettings.showPriceScale,
      },
      timeScale: {
        borderColor: '#2a2e39',
        visible: chartSettings.showTimeScale,
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: true,
      handleScale: true,
    });

    // Candlestick series
    const candleSeries = chart.addCandlestickSeries({
      upColor: chartSettings.candleUpColor,
      downColor: chartSettings.candleDownColor,
      borderUpColor: chartSettings.candleUpColor,
      borderDownColor: chartSettings.candleDownColor,
      wickUpColor: chartSettings.candleUpColor,
      wickDownColor: chartSettings.candleDownColor,
    });

    // Volume series
    const volumeSeries = chart.addHistogramSeries({
      color: '#26a69a',
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.85, bottom: 0 },
    });

    // EMA 20
    const ema20Series = chart.addLineSeries({
      color: '#f7931a',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    // EMA 50
    const ema50Series = chart.addLineSeries({
      color: '#00bcd4',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    // SMA 200
    const sma200Series = chart.addLineSeries({
      color: '#e91e63',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    // Quant forecast candles: synthetic OHLC (open/close = expected path,
    // high/low = 80% confidence band), styled distinctly from real candles.
    const forecastSeries = chart.addCandlestickSeries({
      upColor: 'rgba(139, 92, 246, 0.35)',
      downColor: 'rgba(139, 92, 246, 0.35)',
      borderUpColor: '#8b5cf6',
      borderDownColor: '#8b5cf6',
      wickUpColor: 'rgba(139, 92, 246, 0.6)',
      wickDownColor: 'rgba(139, 92, 246, 0.6)',
      priceLineVisible: false,
      lastValueVisible: false,
    });

    // Dashed vertical-ish separator marking where history ends and the
    // forecast begins (two points one second apart at the boundary time).
    const forecastSeparator = chart.addLineSeries({
      color: '#787b86',
      lineWidth: 1,
      lineStyle: 3, // LargeDashed
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;
    ema20SeriesRef.current = ema20Series;
    ema50SeriesRef.current = ema50Series;
    sma200SeriesRef.current = sma200Series;
    forecastSeriesRef.current = forecastSeries;
    forecastSeparatorRef.current = forecastSeparator;

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
        });
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [chartSettings]);

  // Update chart data
  useEffect(() => {
    if (!analysisResult || !candleSeriesRef.current) return;

    const { candles, movingAverages, priceLevels, volume, forecast } = analysisResult;

    // Set candle data (defensive guard: sanitize again here even though the
    // API already does, since lightweight-charts throws at render time on
    // any non-ascending/duplicate `time`).
    const candleData: CandlestickData<Time>[] = sanitizeTimeSeries(
      candles.map((c: CandleData) => ({
        time: c.time as number,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    ).map((c) => ({ ...c, time: c.time as Time }));
    candleSeriesRef.current.setData(candleData);

    // Set volume data
    if (volumeSeriesRef.current && volume) {
      const volumeData: HistogramData<Time>[] = sanitizeTimeSeries(
        volume.map((v) => ({ time: v.time as number, value: v.value, color: v.color }))
      ).map((v) => ({ ...v, time: v.time as Time }));
      volumeSeriesRef.current.setData(volumeData);
    }

    // Set moving averages
    const ema20 = movingAverages.find((ma) => ma.type === 'EMA' && ma.period === 20);
    const ema50 = movingAverages.find((ma) => ma.type === 'EMA' && ma.period === 50);
    const sma200 = movingAverages.find((ma) => ma.type === 'SMA' && ma.period === 200);

    if (ema20SeriesRef.current && ema20) {
      const ema20Data: LineData<Time>[] = sanitizeTimeSeries(
        ema20.data.map((d) => ({ time: d.time as number, value: d.value }))
      ).map((d) => ({ ...d, time: d.time as Time }));
      ema20SeriesRef.current.setData(ema20Data);
    }

    if (ema50SeriesRef.current && ema50) {
      const ema50Data: LineData<Time>[] = sanitizeTimeSeries(
        ema50.data.map((d) => ({ time: d.time as number, value: d.value }))
      ).map((d) => ({ ...d, time: d.time as Time }));
      ema50SeriesRef.current.setData(ema50Data);
    }

    if (sma200SeriesRef.current && sma200) {
      const sma200Data: LineData<Time>[] = sanitizeTimeSeries(
        sma200.data.map((d) => ({ time: d.time as number, value: d.value }))
      ).map((d) => ({ ...d, time: d.time as Time }));
      sma200SeriesRef.current.setData(sma200Data);
    }

    // Add support/resistance price lines
    if (chartRef.current) {
      // Clear existing lines
      supportLinesRef.current.forEach((line) => {
        try {
          chartRef.current?.removeSeries(line);
        } catch (e) {
          // Series might already be removed
        }
      });
      resistanceLinesRef.current.forEach((line) => {
        try {
          chartRef.current?.removeSeries(line);
        } catch (e) {
          // Series might already be removed
        }
      });
      supportLinesRef.current = [];
      resistanceLinesRef.current = [];

      // Add new price level lines
      priceLevels.forEach((level) => {
        if (!chartRef.current || !candles.length) return;
        
        const lineSeries = chartRef.current.addLineSeries({
          color: level.type === 'support' ? '#26a69a' : '#ef5350',
          lineWidth: level.strength === 'strong' ? 2 : 1,
          lineStyle: 2, // Dashed
          priceLineVisible: false,
          lastValueVisible: true,
          crosshairMarkerVisible: false,
        });

        const lineData: LineData<Time>[] = [
          { time: candles[0].time as Time, value: level.price },
          { time: candles[candles.length - 1].time as Time, value: level.price },
        ];
        lineSeries.setData(lineData);

        if (level.type === 'support') {
          supportLinesRef.current.push(lineSeries);
        } else {
          resistanceLinesRef.current.push(lineSeries);
        }
      });
    }

    // Quant forecast overlay: synthetic candles (open/close = expected path,
    // high/low = 80% band) plus a dashed separator at the history/forecast
    // boundary.
    if (forecastSeriesRef.current && forecastSeparatorRef.current && candles.length > 0) {
      if (forecast && forecast.points.length > 0) {
        const lastClose = candles[candles.length - 1].close;
        let previousExpected = lastClose;

        const forecastCandles: CandlestickData<Time>[] = sanitizeTimeSeries(
          forecast.points.map((p) => {
            const candle = {
              time: p.time as number,
              open: previousExpected,
              close: p.expected,
              high: Math.max(p.upper80, previousExpected, p.expected),
              low: Math.min(p.lower80, previousExpected, p.expected),
            };
            previousExpected = p.expected;
            return candle;
          })
        ).map((c) => ({ ...c, time: c.time as Time }));

        forecastSeriesRef.current.setData(forecastCandles);

        const boundaryTime = candles[candles.length - 1].time as number;
        const allPrices = [
          ...candles.map((c) => c.low),
          ...candles.map((c) => c.high),
          ...forecast.points.map((p) => p.lower80),
          ...forecast.points.map((p) => p.upper80),
        ];
        const separatorData: LineData<Time>[] = [
          { time: boundaryTime as Time, value: Math.min(...allPrices) },
          { time: (boundaryTime + 1) as Time, value: Math.max(...allPrices) },
        ];
        forecastSeparatorRef.current.setData(separatorData);
      } else {
        forecastSeriesRef.current.setData([]);
        forecastSeparatorRef.current.setData([]);
      }
    }

    // Fit content
    chartRef.current?.timeScale().fitContent();
  }, [analysisResult]);

  // Toggle indicator visibility
  useEffect(() => {
    if (ema20SeriesRef.current) {
      ema20SeriesRef.current.applyOptions({
        visible: indicators.ema20,
      });
    }
    if (ema50SeriesRef.current) {
      ema50SeriesRef.current.applyOptions({
        visible: indicators.ema50,
      });
    }
    if (sma200SeriesRef.current) {
      sma200SeriesRef.current.applyOptions({
        visible: indicators.sma200,
      });
    }
    if (volumeSeriesRef.current) {
      volumeSeriesRef.current.applyOptions({
        visible: indicators.volume,
      });
    }
    
    // Toggle support/resistance lines
    supportLinesRef.current.forEach((line) => {
      line.applyOptions({ visible: indicators.supportResistance });
    });
    resistanceLinesRef.current.forEach((line) => {
      line.applyOptions({ visible: indicators.supportResistance });
    });
  }, [indicators]);

  // Compare mode: clicking two points on the chart shows the price/time
  // delta between them (like a broker's "Comparar" chart tool).
  useEffect(() => {
    if (!compareMode || !chartRef.current || !candleSeriesRef.current) return;

    const chart = chartRef.current;
    const candleSeries = candleSeriesRef.current;

    const handleClick = (param: { time?: Time; seriesData: Map<unknown, unknown> }) => {
      if (!param.time) return;
      const bar = param.seriesData.get(candleSeries) as { close?: number } | undefined;
      if (!bar || typeof bar.close !== 'number') return;

      const point: ComparePoint = { time: param.time as unknown as number, price: bar.close };
      setComparePoints((prev) => (prev.length >= 2 ? [point] : [...prev, point]));
    };

    chart.subscribeClick(handleClick);
    return () => chart.unsubscribeClick(handleClick);
  }, [compareMode]);

  // Draw/clear the two comparison markers on the candle series.
  useEffect(() => {
    if (!candleSeriesRef.current) return;

    if (comparePoints.length === 0) {
      candleSeriesRef.current.setMarkers([]);
      return;
    }

    candleSeriesRef.current.setMarkers(
      comparePoints.map((p, idx) => ({
        time: p.time as Time,
        position: 'aboveBar' as const,
        shape: 'circle' as const,
        color: idx === 0 ? '#2962ff' : '#9c27b0',
        text: idx === 0 ? 'A' : 'B',
      }))
    );
  }, [comparePoints]);

  const compareResult =
    comparePoints.length === 2
      ? (() => {
          const [a, b] = [...comparePoints].sort((x, y) => x.time - y.time);
          const changePercent = ((b.price - a.price) / a.price) * 100;
          return { a, b, changeAbsolute: b.price - a.price, changePercent };
        })()
      : null;

  return (
    <div className="w-full h-full relative">
      <div
        ref={chartContainerRef}
        className="w-full h-full min-h-[500px]"
      />
      
      {/* Chart legend */}
      <div className="absolute top-3 left-3 flex flex-wrap gap-3 text-xs">
        {indicators.ema20 && (
          <div className="flex items-center gap-1.5 bg-tv-bg-secondary/80 px-2 py-1 rounded">
            <div className="w-3 h-0.5 bg-[#f7931a]" />
            <span className="text-tv-text-secondary">EMA 20</span>
          </div>
        )}
        {indicators.ema50 && (
          <div className="flex items-center gap-1.5 bg-tv-bg-secondary/80 px-2 py-1 rounded">
            <div className="w-3 h-0.5 bg-[#00bcd4]" />
            <span className="text-tv-text-secondary">EMA 50</span>
          </div>
        )}
        {indicators.sma200 && (
          <div className="flex items-center gap-1.5 bg-tv-bg-secondary/80 px-2 py-1 rounded">
            <div className="w-3 h-0.5 bg-[#e91e63]" />
            <span className="text-tv-text-secondary">SMA 200</span>
          </div>
        )}
        {indicators.supportResistance && (
          <>
            <div className="flex items-center gap-1.5 bg-tv-bg-secondary/80 px-2 py-1 rounded">
              <div className="w-3 h-0.5 bg-tv-accent-green" style={{ borderBottom: '1px dashed' }} />
              <span className="text-tv-text-secondary">{t('price.support')}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-tv-bg-secondary/80 px-2 py-1 rounded">
              <div className="w-3 h-0.5 bg-tv-accent-red" style={{ borderBottom: '1px dashed' }} />
              <span className="text-tv-text-secondary">{t('price.resistance')}</span>
            </div>
          </>
        )}
        {analysisResult?.forecast && (
          <div className="flex items-center gap-1.5 bg-tv-bg-secondary/80 px-2 py-1 rounded">
            <div className="w-3 h-0.5 bg-[#8b5cf6]" />
            <span className="text-tv-text-secondary">{t('forecast.title')}</span>
          </div>
        )}
      </div>

      {/* Date range controls */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-tv-bg-secondary/90 px-2 py-1.5 rounded-lg text-xs">
        <Calendar className="w-3.5 h-3.5 text-tv-text-muted" />
        <input
          type="date"
          value={rangeFrom}
          onChange={(e) => setRangeFrom(e.target.value)}
          aria-label={t('chart.dateFrom')}
          className="bg-tv-bg-tertiary border border-tv-border rounded px-1.5 py-1 text-tv-text-secondary"
        />
        <span className="text-tv-text-muted">→</span>
        <input
          type="date"
          value={rangeTo}
          onChange={(e) => setRangeTo(e.target.value)}
          aria-label={t('chart.dateTo')}
          className="bg-tv-bg-tertiary border border-tv-border rounded px-1.5 py-1 text-tv-text-secondary"
        />
        <button
          onClick={applyDateRange}
          disabled={!rangeFrom || !rangeTo}
          className="px-2 py-1 rounded bg-tv-accent-blue text-white disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {t('chart.applyRange')}
        </button>
        <button
          onClick={toggleCompareMode}
          className={cn(
            'flex items-center gap-1 px-2 py-1 rounded transition-colors',
            compareMode ? 'bg-tv-accent-purple text-white' : 'bg-tv-bg-tertiary text-tv-text-secondary hover:text-tv-text-primary'
          )}
        >
          <GitCompareArrows className="w-3.5 h-3.5" />
          {t('chart.compare')}
        </button>
      </div>

      {/* Compare mode hint / result */}
      {compareMode && (
        <div className="absolute top-14 right-3 bg-tv-bg-secondary/95 border border-tv-border rounded-lg px-3 py-2 text-xs max-w-[260px]">
          {!compareResult ? (
            <p className="text-tv-text-muted">{t('chart.compareHint')}</p>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-3">
                <span className="text-tv-text-muted">
                  {new Date(compareResult.a.time * 1000).toLocaleString()}
                </span>
                <span className="font-mono text-tv-text-primary">
                  {formatPrice(compareResult.a.price)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-tv-text-muted">
                  {new Date(compareResult.b.time * 1000).toLocaleString()}
                </span>
                <span className="font-mono text-tv-text-primary">
                  {formatPrice(compareResult.b.price)}
                </span>
              </div>
              <div
                className={cn(
                  'flex items-center justify-between gap-3 pt-1 border-t border-tv-border font-semibold',
                  compareResult.changePercent >= 0 ? 'text-tv-positive' : 'text-tv-negative'
                )}
              >
                <span>
                  {compareResult.changePercent >= 0 ? '+' : ''}
                  {compareResult.changePercent.toFixed(2)}%
                </span>
                <span className="font-mono">
                  {compareResult.changeAbsolute >= 0 ? '+' : ''}
                  {formatPrice(compareResult.changeAbsolute)}
                </span>
              </div>
            </div>
          )}
          <button
            onClick={() => setComparePoints([])}
            className="mt-2 flex items-center gap-1 text-tv-text-muted hover:text-tv-text-primary"
          >
            <X className="w-3 h-3" />
            {t('chart.compareReset')}
          </button>
        </div>
      )}
    </div>
  );
}
