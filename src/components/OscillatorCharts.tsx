'use client';

import React, { useEffect, useRef } from 'react';
import {
  createChart,
  IChartApi,
  ISeriesApi,
  LineData,
  HistogramData,
  Time,
} from 'lightweight-charts';
import { useAppStore } from '@/store/useAppStore';

interface OscillatorChartsProps {
  type: 'rsi' | 'macd';
}

export default function OscillatorCharts({ type }: OscillatorChartsProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Line'> | ISeriesApi<'Histogram'> | null>(null);

  const { analysisResult, indicators } = useAppStore();

  // Generate RSI data
  const generateRSI = (candles: any[], period: number = 14) => {
    const data: { time: number | string; value: number }[] = [];
    let gains = 0;
    let losses = 0;

    for (let i = 1; i < candles.length; i++) {
      const change = candles[i].close - candles[i - 1].close;
      
      if (i <= period) {
        if (change > 0) gains += change;
        else losses -= change;
        
        if (i === period) {
          const avgGain = gains / period;
          const avgLoss = losses / period;
          const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
          const rsi = 100 - (100 / (1 + rs));
          data.push({ time: candles[i].time, value: Math.round(rsi * 100) / 100 });
        }
      } else {
        const avgGain = (gains * (period - 1) + (change > 0 ? change : 0)) / period;
        const avgLoss = (losses * (period - 1) + (change < 0 ? -change : 0)) / period;
        gains = avgGain * period / (period - 1);
        losses = avgLoss * period / (period - 1);
        const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
        const rsi = 100 - (100 / (1 + rs));
        data.push({ time: candles[i].time, value: Math.round(rsi * 100) / 100 });
      }
    }

    return data;
  };

  // Generate MACD data
  const generateMACD = (candles: any[], fastPeriod: number = 12, slowPeriod: number = 26, signalPeriod: number = 9) => {
    const calculateEMA = (data: number[], period: number): number[] => {
      const k = 2 / (period + 1);
      const emaArray: number[] = [];
      let ema = data[0];
      
      for (let i = 0; i < data.length; i++) {
        if (i < period - 1) {
          ema = data.slice(0, i + 1).reduce((a, b) => a + b, 0) / (i + 1);
        } else {
          ema = data[i] * k + ema * (1 - k);
        }
        emaArray.push(ema);
      }
      
      return emaArray;
    };

    const closes = candles.map(c => c.close);
    const fastEMA = calculateEMA(closes, fastPeriod);
    const slowEMA = calculateEMA(closes, slowPeriod);
    
    const macdLine = fastEMA.map((fast, i) => fast - slowEMA[i]);
    const signalLine = calculateEMA(macdLine, signalPeriod);
    
    return {
      macd: candles.map((c, i) => ({
        time: c.time,
        value: Math.round(macdLine[i] * 100) / 100
      })),
      signal: candles.map((c, i) => ({
        time: c.time,
        value: Math.round(signalLine[i] * 100) / 100
      })),
      histogram: candles.map((c, i) => ({
        time: c.time,
        value: Math.round((macdLine[i] - signalLine[i]) * 100) / 100,
        color: macdLine[i] - signalLine[i] >= 0 ? '#26a69a' : '#ef5350'
      }))
    };
  };

  useEffect(() => {
    if (!chartContainerRef.current || !analysisResult) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: '#1e222d' },
        textColor: '#787b86',
      },
      grid: {
        vertLines: { color: '#2a2e39' },
        horzLines: { color: '#2a2e39' },
      },
      rightPriceScale: {
        borderColor: '#2a2e39',
      },
      timeScale: {
        borderColor: '#2a2e39',
        visible: false,
      },
      handleScroll: false,
      handleScale: false,
      height: 120,
    });

    chartRef.current = chart;

    if (type === 'rsi') {
      const rsiData = generateRSI(analysisResult.candles);
      
      // Add overbought/oversold lines
      const overboughtLine = chart.addLineSeries({
        color: '#ef535050',
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      overboughtLine.setData(rsiData.map(d => ({ time: d.time as Time, value: 70 })));

      const oversoldLine = chart.addLineSeries({
        color: '#26a69a50',
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      oversoldLine.setData(rsiData.map(d => ({ time: d.time as Time, value: 30 })));

      // Add RSI line
      const rsiSeries = chart.addLineSeries({
        color: '#9c27b0',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
      });
      rsiSeries.setData(rsiData.map(d => ({ time: d.time as Time, value: d.value })));
      seriesRef.current = rsiSeries;
    } else {
      const macdData = generateMACD(analysisResult.candles);
      
      // Add histogram
      const histogramSeries = chart.addHistogramSeries({
        priceLineVisible: false,
        lastValueVisible: false,
      });
      histogramSeries.setData(macdData.histogram.map(d => ({
        time: d.time as Time,
        value: d.value,
        color: d.color
      })));

      // Add MACD line
      const macdSeries = chart.addLineSeries({
        color: '#2962ff',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
      });
      macdSeries.setData(macdData.macd.map(d => ({ time: d.time as Time, value: d.value })));

      // Add Signal line
      const signalSeries = chart.addLineSeries({
        color: '#ff6d00',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: true,
      });
      signalSeries.setData(macdData.signal.map(d => ({ time: d.time as Time, value: d.value })));

      seriesRef.current = macdSeries;
    }

    chart.timeScale().fitContent();

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [analysisResult, type]);

  const isVisible = type === 'rsi' ? indicators.rsi : indicators.macd;

  if (!analysisResult || !isVisible) return null;

  return (
    <div className="mt-2">
      <div className="flex items-center justify-between px-3 py-2 bg-tv-bg-tertiary/50 rounded-t-lg">
        <span className="text-xs font-medium text-tv-text-secondary uppercase tracking-wider">
          {type === 'rsi' ? 'RSI (14)' : 'MACD (12, 26, 9)'}
        </span>
        {type === 'rsi' && (
          <div className="flex items-center gap-3 text-[10px]">
            <span className="text-tv-accent-red">Overbought: 70</span>
            <span className="text-tv-accent-green">Oversold: 30</span>
          </div>
        )}
      </div>
      <div
        ref={chartContainerRef}
        className="w-full rounded-b-lg overflow-hidden"
      />
    </div>
  );
}
