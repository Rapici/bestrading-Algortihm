'use client';

import React, { useEffect, useRef } from 'react';
import { createChart, IChartApi, Time } from 'lightweight-charts';
import { sanitizeTimeSeries } from '@/lib/sanitizeTimeSeries';

interface Point {
  time: number;
  value: number;
}

export default function EquityCurveChart({
  equityCurve,
  drawdown,
}: {
  equityCurve: Point[];
  drawdown: Point[];
}) {
  const equityRef = useRef<HTMLDivElement>(null);
  const drawdownRef = useRef<HTMLDivElement>(null);
  const equityChartRef = useRef<IChartApi | null>(null);
  const drawdownChartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    if (!equityRef.current || !drawdownRef.current) return;

    const sharedOptions = {
      layout: { background: { color: '#1e222d' }, textColor: '#787b86' },
      grid: { vertLines: { color: '#2a2e39' }, horzLines: { color: '#2a2e39' } },
      rightPriceScale: { borderColor: '#2a2e39' },
      timeScale: { borderColor: '#2a2e39', timeVisible: true, secondsVisible: false },
      handleScroll: false,
      handleScale: false,
    };

    const equityChart = createChart(equityRef.current, { ...sharedOptions, height: 220 });
    const equitySeries = equityChart.addAreaSeries({
      lineColor: '#26a69a',
      topColor: 'rgba(38, 166, 154, 0.3)',
      bottomColor: 'rgba(38, 166, 154, 0.02)',
      lineWidth: 2,
      priceLineVisible: false,
    });
    equitySeries.setData(
      sanitizeTimeSeries(equityCurve).map((p) => ({ time: p.time as Time, value: p.value }))
    );
    equityChart.timeScale().fitContent();

    const drawdownChart = createChart(drawdownRef.current, {
      ...sharedOptions,
      height: 120,
      timeScale: { ...sharedOptions.timeScale, visible: false },
    });
    const drawdownSeries = drawdownChart.addAreaSeries({
      lineColor: '#ef5350',
      topColor: 'rgba(239, 83, 80, 0.02)',
      bottomColor: 'rgba(239, 83, 80, 0.3)',
      lineWidth: 1,
      priceLineVisible: false,
    });
    drawdownSeries.setData(
      sanitizeTimeSeries(drawdown).map((p) => ({ time: p.time as Time, value: p.value }))
    );
    drawdownChart.timeScale().fitContent();

    equityChartRef.current = equityChart;
    drawdownChartRef.current = drawdownChart;

    const handleResize = () => {
      if (equityRef.current) equityChart.applyOptions({ width: equityRef.current.clientWidth });
      if (drawdownRef.current) drawdownChart.applyOptions({ width: drawdownRef.current.clientWidth });
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      equityChart.remove();
      drawdownChart.remove();
    };
  }, [equityCurve, drawdown]);

  return (
    <div className="space-y-2">
      <div ref={equityRef} className="w-full rounded-lg overflow-hidden" />
      <div ref={drawdownRef} className="w-full rounded-lg overflow-hidden" />
    </div>
  );
}
