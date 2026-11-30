'use client';

import React, { useState, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { useAppStore } from '@/store/useAppStore';
import SymbolSearch from '@/components/SymbolSearch';
import AnalysisSummary from '@/components/AnalysisSummary';
import IndicatorPanel from '@/components/IndicatorPanel';
import QuantForecastPanel from '@/components/QuantForecastPanel';
import { Header, Footer } from '@/components/Layout';
import {
  BarChart3,
  TrendingUp,
  RefreshCw,
  Search,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Dynamic import for chart (uses canvas, needs client-side only)
const TradingChart = dynamic(() => import('@/components/TradingChart'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[500px] bg-tv-bg-secondary rounded-lg animate-pulse flex items-center justify-center">
      <BarChart3 className="w-12 h-12 text-tv-text-muted animate-pulse" />
    </div>
  ),
});

const OscillatorCharts = dynamic(() => import('@/components/OscillatorCharts'), {
  ssr: false,
});

// Timeframe options
const TIMEFRAMES = [
  { value: '1m', label: '1m' },
  { value: '5m', label: '5m' },
  { value: '15m', label: '15m' },
  { value: '30m', label: '30m' },
  { value: '1h', label: '1H' },
  { value: '4h', label: '4H' },
  { value: '1d', label: '1D' },
  { value: '1wk', label: '1W' },
];

export default function Home() {
  const t = useTranslations();
  const {
    analysisResult,
    setAnalysisResult,
    setIsAnalyzing,
    isAnalyzing,
    displayCurrency,
    setDisplayCurrency,
  } = useAppStore();
  const [selectedTimeframe, setSelectedTimeframe] = useState('1d');
  const [currentSymbol, setCurrentSymbol] = useState('');
  const [currentName, setCurrentName] = useState('');

  // Fetch market data and analysis
  const fetchAnalysis = useCallback(async (symbol: string, name: string, timeframe: string) => {
    setIsAnalyzing(true);
    setCurrentSymbol(symbol);
    setCurrentName(name);
    
    try {
      const response = await fetch(
        `/api/market?symbol=${encodeURIComponent(symbol)}&interval=${timeframe}&currency=${displayCurrency}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch market data');
      }

      const data = await response.json();
      setAnalysisResult(data);
    } catch (error) {
      alert('Failed to fetch market data. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  }, [setAnalysisResult, setIsAnalyzing, displayCurrency]);

  // Re-fetch with the new currency when the user toggles EUR/USD
  useEffect(() => {
    if (currentSymbol) {
      fetchAnalysis(currentSymbol, currentName, selectedTimeframe);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayCurrency]);

  // Handle symbol selection - navigate to symbol page
  const handleSymbolSelect = useCallback((symbol: string, name: string) => {
    // Clean the symbol and navigate to the symbol page
    const cleanSymbol = symbol.trim().toUpperCase();
    if (cleanSymbol) {
      window.location.href = `/${cleanSymbol}`;
    }
  }, []);

  // Handle timeframe change
  const handleTimeframeChange = useCallback((timeframe: string) => {
    setSelectedTimeframe(timeframe);
    if (currentSymbol) {
      fetchAnalysis(currentSymbol, currentName, timeframe);
    }
  }, [currentSymbol, currentName, fetchAnalysis]);

  // Refresh current data
  const handleRefresh = useCallback(() => {
    if (currentSymbol) {
      fetchAnalysis(currentSymbol, currentName, selectedTimeframe);
    }
  }, [currentSymbol, currentName, selectedTimeframe, fetchAnalysis]);

  // New search
  const handleNewSearch = useCallback(() => {
    setAnalysisResult(null);
    setCurrentSymbol('');
    setCurrentName('');
  }, [setAnalysisResult]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          {/* Background gradient */}
          <div className="absolute inset-0 bg-gradient-to-b from-tv-accent-blue/5 via-transparent to-transparent" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-tv-accent-blue/10 rounded-full blur-3xl" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-20">
            {/* Main Content */}
            <AnimatePresence mode="wait">
              {!analysisResult ? (
                <motion.div
                  key="search"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {/* Hero Text */}
                  <div className="text-center max-w-3xl mx-auto mb-12">
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-tv-accent-blue/10 border border-tv-accent-blue/30 text-tv-accent-blue text-sm mb-6"
                    >
                      <TrendingUp className="w-4 h-4" />
                      {t('hero.badge')}
                    </motion.div>

                    <motion.h1
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="text-4xl md:text-5xl lg:text-6xl font-bold text-tv-text-primary mb-6"
                    >
                      {t('hero.titlePrefix')}{' '}
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-tv-accent-blue to-tv-accent-purple">
                        {t('hero.titleHighlight')}
                      </span>
                    </motion.h1>

                    <motion.p
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                      className="text-lg text-tv-text-secondary max-w-2xl mx-auto"
                    >
                      {t('hero.subtitle')}
                    </motion.p>
                  </div>

                  {/* Search Area */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="max-w-2xl mx-auto mb-16"
                  >
                    <SymbolSearch onSelect={handleSymbolSelect} isLoading={isAnalyzing} />
                  </motion.div>

                  {/* Features removed */}
                </motion.div>
              ) : (
                <motion.div
                  key="results"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-6"
                >
                  {/* Analysis Header */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-6">
                      <div>
                        <div className="flex items-center gap-3">
                          <h2 className="text-2xl font-bold text-tv-text-primary">
                            {analysisResult.metadata.symbol}
                          </h2>
                          <span className={cn(
                            "text-sm px-2 py-1 rounded",
                            analysisResult.summary?.bias === 'bullish' && "bg-tv-positive/20 text-tv-positive",
                            analysisResult.summary?.bias === 'bearish' && "bg-tv-negative/20 text-tv-negative",
                            analysisResult.summary?.bias === 'neutral' && "bg-tv-text-muted/20 text-tv-text-muted"
                          )}>
                            {analysisResult.summary?.bias === 'bullish'
                              ? t('market.bullish').toUpperCase()
                              : analysisResult.summary?.bias === 'bearish'
                              ? t('market.bearish').toUpperCase()
                              : analysisResult.summary?.bias === 'neutral'
                              ? t('market.neutral').toUpperCase()
                              : t('market.analyzing').toUpperCase()}
                          </span>
                        </div>
                        <p className="text-tv-text-secondary">
                          {currentName || analysisResult.metadata.symbol}
                        </p>
                      </div>
                      
                      {/* Real-time Price Display */}
                      <div className="text-right border-l border-tv-border pl-6">
                        {/* Currency toggle */}
                        <div className="flex items-center justify-end gap-1 mb-1">
                          {(['EUR', 'USD'] as const).map((currencyOption) => (
                            <button
                              key={currencyOption}
                              onClick={() => setDisplayCurrency(currencyOption)}
                              className={cn(
                                "px-1.5 py-0.5 text-xs rounded transition-colors",
                                displayCurrency === currencyOption
                                  ? "bg-tv-accent-blue text-white"
                                  : "text-tv-text-muted hover:text-tv-text-primary"
                              )}
                            >
                              {currencyOption === 'EUR'
                                ? `€ ${t('currency.eur')}`
                                : `$ ${t('currency.usd')}`}
                            </button>
                          ))}
                        </div>
                        <div className="text-2xl font-bold text-tv-text-primary">
                          {analysisResult.metadata.currency === 'EUR' ? '€' : analysisResult.metadata.currency === 'USD' ? '$' : ''}
                          {analysisResult.metadata.currentPrice?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: analysisResult.metadata.currentPrice < 1 ? 6 : 2 })}
                          {analysisResult.metadata.currency && analysisResult.metadata.currency !== 'EUR' && analysisResult.metadata.currency !== 'USD' && (
                            <span className="text-sm text-tv-text-muted ml-1">{analysisResult.metadata.currency}</span>
                          )}
                        </div>
                        <div className={cn(
                          "text-sm font-medium flex items-center justify-end gap-2",
                          analysisResult.metadata.change >= 0 ? "text-tv-positive" : "text-tv-negative"
                        )}>
                          <span>
                            {analysisResult.metadata.change >= 0 ? '+' : ''}
                            {analysisResult.metadata.change?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                          <span className={cn(
                            "px-1.5 py-0.5 rounded text-xs",
                            analysisResult.metadata.change >= 0 ? "bg-tv-positive/20" : "bg-tv-negative/20"
                          )}>
                            {analysisResult.metadata.change >= 0 ? '+' : ''}
                            {analysisResult.metadata.changePercent?.toFixed(2)}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      {/* Timeframe Selector */}
                      <div className="flex items-center bg-tv-bg-secondary rounded-lg p-1">
                        {TIMEFRAMES.map((tf) => (
                          <button
                            key={tf.value}
                            onClick={() => handleTimeframeChange(tf.value)}
                            disabled={isAnalyzing}
                            className={cn(
                              "px-3 py-1.5 text-sm rounded transition-all",
                              selectedTimeframe === tf.value
                                ? "bg-tv-accent-blue text-white"
                                : "text-tv-text-secondary hover:text-tv-text-primary"
                            )}
                          >
                            {tf.label}
                          </button>
                        ))}
                      </div>

                      {/* Refresh Button */}
                      <button
                        onClick={handleRefresh}
                        disabled={isAnalyzing}
                        className="btn-secondary flex items-center gap-2"
                      >
                        <RefreshCw className={cn("w-4 h-4", isAnalyzing && "animate-spin")} />
                        {t('common.refresh')}
                      </button>

                      {/* New Search Button */}
                      <button
                        onClick={handleNewSearch}
                        className="btn-primary flex items-center gap-2"
                      >
                        <Search className="w-4 h-4" />
                        {t('header.search')}
                      </button>
                    </div>
                  </div>

                  {/* Main Content Grid */}
                  <div className="grid lg:grid-cols-3 gap-6">
                    {/* Chart Area */}
                    <div className="lg:col-span-2 space-y-4">
                      <div className="chart-container h-[500px] lg:h-[600px]">
                        <TradingChart />
                      </div>

                      {/* Oscillator Charts */}
                      <OscillatorCharts type="rsi" />
                      <OscillatorCharts type="macd" />

                      {/* Indicator Panel */}
                      <IndicatorPanel />
                    </div>

                    {/* Analysis Sidebar */}
                    <div className="space-y-4 max-h-[1200px] overflow-y-auto custom-scrollbar">
                      <QuantForecastPanel />
                      <AnalysisSummary />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* 'How It Works' removed */}
      </main>

      <Footer />
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="p-6 rounded-xl bg-tv-bg-secondary/50 border border-tv-border hover:border-tv-accent-blue/30 transition-colors">
      <div className="w-12 h-12 rounded-lg bg-tv-accent-blue/10 flex items-center justify-center text-tv-accent-blue mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-tv-text-primary mb-2">{title}</h3>
      <p className="text-sm text-tv-text-secondary">{description}</p>
    </div>
  );
}

function StepCard({
  step,
  title,
  description,
}: {
  step: number;
  title: string;
  description: string;
}) {
  return (
    <div className="relative p-6 rounded-xl bg-tv-bg-secondary border border-tv-border">
      <div className="w-10 h-10 rounded-full bg-tv-accent-blue flex items-center justify-center text-white font-bold mb-4">
        {step}
      </div>
      <h3 className="text-lg font-semibold text-tv-text-primary mb-2">{title}</h3>
      <p className="text-sm text-tv-text-secondary">{description}</p>

      {step < 3 && (
        <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2">
          {/* arrow removed */}
        </div>
      )}
    </div>
  );
}

