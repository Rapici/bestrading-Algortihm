'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { useAppStore } from '@/store/useAppStore';
import AnalysisSummary from '@/components/AnalysisSummary';
import IndicatorPanel from '@/components/IndicatorPanel';
import QuantForecastPanel from '@/components/QuantForecastPanel';
import NewsPanel from '@/components/NewsPanel';
import AIAnalysisPanel from '@/components/AIAnalysisPanel';
import { Header, Footer } from '@/components/Layout';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  ChevronRight,
  Search,
  ArrowLeft,
  FileSearch,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Dynamic import for chart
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
  { value: '1mo', label: '1M' },
];

interface RealtimeQuote {
  currentPrice: number;
  previousClose: number;
  change: number;
  changePercent: number;
  currency: string;
  marketState: string;
}

export default function SymbolPage() {
  const t = useTranslations();
  const params = useParams();
  const router = useRouter();
  const symbol = (params.symbol as string)?.toUpperCase();
  
  const {
    analysisResult,
    setAnalysisResult,
    setIsAnalyzing,
    isAnalyzing,
    displayCurrency,
    setDisplayCurrency,
  } = useAppStore();
  const [selectedTimeframe, setSelectedTimeframe] = useState('1d');
  const [currentName, setCurrentName] = useState('');
  const [realtimeQuote, setRealtimeQuote] = useState<RealtimeQuote | null>(null);
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const quoteIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch real-time quote
  const fetchQuote = useCallback(async () => {
    if (!symbol) return;
    
    try {
      const response = await fetch(
        `/api/quote?symbol=${encodeURIComponent(symbol)}&currency=${displayCurrency}`
      );
      if (response.ok) {
        const data = await response.json();
        // Ensure all values are valid numbers
        const currentPrice = typeof data.currentPrice === 'number' && !isNaN(data.currentPrice) ? data.currentPrice : 0;
        const previousClose = typeof data.previousClose === 'number' && !isNaN(data.previousClose) ? data.previousClose : currentPrice;
        const change = typeof data.change === 'number' && !isNaN(data.change) ? data.change : 0;
        const changePercent = typeof data.changePercent === 'number' && !isNaN(data.changePercent) ? data.changePercent : 0;
        
        setRealtimeQuote({
          currentPrice,
          previousClose,
          change,
          changePercent,
          currency: data.currency || 'USD',
          marketState: data.marketState || 'REGULAR',
        });
      }
    } catch (error) {
      // ignore quote fetch errors silently
    }
  }, [symbol, displayCurrency]);

  // Fetch market data and analysis
  const fetchAnalysis = useCallback(async (timeframe: string) => {
    if (!symbol) return;
    
    setIsAnalyzing(true);
    
    try {
      const response = await fetch(
        `/api/market?symbol=${encodeURIComponent(symbol)}&interval=${timeframe}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch market data');
      }
      
      const data = await response.json();
      setAnalysisResult(data);
      
      // Also update realtime quote from the response
      if (data.metadata) {
        setRealtimeQuote({
          currentPrice: data.metadata.currentPrice,
          previousClose: data.metadata.previousClose,
          change: data.metadata.change,
          changePercent: data.metadata.changePercent,
          currency: data.metadata.currency || 'USD',
          marketState: 'REGULAR',
        });
      }
    } catch (error) {
      alert('Failed to fetch market data. Please check the symbol and try again.');
    } finally {
      setIsAnalyzing(false);
    }
  }, [symbol, setAnalysisResult, setIsAnalyzing]);

  // Initial load
  useEffect(() => {
    if (symbol) {
      fetchAnalysis(selectedTimeframe);
    }
  }, [symbol]); // Only on symbol change

  // Real-time quote polling (every 500ms for real-time updates)
  useEffect(() => {
    if (symbol) {
      // Initial fetch
      fetchQuote();
      
      // Set up interval for every 500ms
      quoteIntervalRef.current = setInterval(fetchQuote, 500);
      
      return () => {
        if (quoteIntervalRef.current) {
          clearInterval(quoteIntervalRef.current);
        }
      };
    }
  }, [symbol, fetchQuote]);

  // Handle timeframe change
  const handleTimeframeChange = useCallback((timeframe: string) => {
    setSelectedTimeframe(timeframe);
    fetchAnalysis(timeframe);
  }, [fetchAnalysis]);

  // Refresh current data
  const handleRefresh = useCallback(() => {
    fetchAnalysis(selectedTimeframe);
  }, [fetchAnalysis, selectedTimeframe]);

  // Go back to search
  const handleBack = useCallback(() => {
    setAnalysisResult(null);
    router.push('/');
  }, [router, setAnalysisResult]);

  if (!symbol) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-tv-text-secondary">{t('common.invalidSymbol')}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-tv-accent-blue/5 via-transparent to-transparent" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              {/* Analysis Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-6">
                  {/* Back button and Symbol info */}
                  <div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={handleBack}
                        className="p-2 hover:bg-tv-bg-secondary rounded-lg transition-colors"
                      >
                        <ArrowLeft className="w-5 h-5 text-tv-text-secondary" />
                      </button>
                      <h2 className="text-2xl font-bold text-tv-text-primary">
                        {symbol}
                      </h2>
                      {analysisResult?.summary?.bias && (
                        <span className={cn(
                          "text-sm px-2 py-1 rounded",
                          analysisResult.summary.bias === 'bullish' && "bg-tv-positive/20 text-tv-positive",
                          analysisResult.summary.bias === 'bearish' && "bg-tv-negative/20 text-tv-negative",
                          analysisResult.summary.bias === 'neutral' && "bg-tv-text-muted/20 text-tv-text-muted"
                        )}>
                          {analysisResult.summary.bias === 'bullish'
                            ? t('market.bullish').toUpperCase()
                            : analysisResult.summary.bias === 'bearish'
                            ? t('market.bearish').toUpperCase()
                            : t('market.neutral').toUpperCase()}
                        </span>
                      )}
                    </div>
                    <p className="text-tv-text-secondary ml-12">
                      {currentName || analysisResult?.metadata?.exchange || symbol}
                    </p>
                  </div>
                  
                  {/* Real-time Price Display */}
                  {realtimeQuote && (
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
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-bold text-tv-text-primary">
                          {realtimeQuote.currency === 'EUR' ? '€' : realtimeQuote.currency === 'USD' ? '$' : ''}
                          {realtimeQuote.currentPrice?.toLocaleString(undefined, {
                            minimumFractionDigits: 4,
                            maximumFractionDigits: realtimeQuote.currentPrice < 1 ? 8 : 4
                          })}
                        </span>
                        {realtimeQuote.currency && realtimeQuote.currency !== 'EUR' && realtimeQuote.currency !== 'USD' && (
                          <span className="text-sm text-tv-text-muted">{realtimeQuote.currency}</span>
                        )}
                        {(realtimeQuote.change ?? 0) >= 0 ? (
                          <TrendingUp className="w-5 h-5 text-tv-positive" />
                        ) : (
                          <TrendingDown className="w-5 h-5 text-tv-negative" />
                        )}
                      </div>
                      <div className={cn(
                        "text-sm font-medium flex items-center justify-end gap-2",
                        (realtimeQuote.change ?? 0) >= 0 ? "text-tv-positive" : "text-tv-negative"
                      )}>
                        <span>
                          {(realtimeQuote.change ?? 0) >= 0 ? '+' : ''}
                          {(realtimeQuote.change ?? 0).toLocaleString(undefined, { 
                            minimumFractionDigits: 4, 
                            maximumFractionDigits: 4 
                          })}
                        </span>
                        <span className={cn(
                          "px-1.5 py-0.5 rounded text-xs",
                          (realtimeQuote.change ?? 0) >= 0 ? "bg-tv-positive/20" : "bg-tv-negative/20"
                        )}>
                          {(realtimeQuote.change ?? 0) >= 0 ? '+' : ''}
                          {(realtimeQuote.changePercent ?? 0).toFixed(2)}%
                        </span>
                        <span className="text-tv-text-muted text-xs">
                          {realtimeQuote.marketState === 'PRE' && t('market.statePre')}
                          {realtimeQuote.marketState === 'POST' && t('market.statePost')}
                          {realtimeQuote.marketState === 'CLOSED' && t('market.stateClosed')}
                        </span>
                      </div>
                    </div>
                  )}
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

                  {/* Research Report Button */}
                  <button
                    onClick={() => router.push(`/${symbol}/research`)}
                    className="btn-secondary flex items-center gap-2"
                  >
                    <FileSearch className="w-4 h-4" />
                    {t('research.title')}
                  </button>

                  {/* New Search Button */}
                  <button
                    onClick={handleBack}
                    className="btn-primary flex items-center gap-2"
                  >
                    <Search className="w-4 h-4" />
                    {t('header.search')}
                  </button>
                </div>
              </div>

              {/* Loading State */}
              {isAnalyzing && !analysisResult && (
                <div className="flex items-center justify-center h-[600px]">
                  <div className="text-center">
                    <RefreshCw className="w-12 h-12 text-tv-accent-blue animate-spin mx-auto mb-4" />
                    <p className="text-tv-text-secondary">{t('common.loadingSymbol', { symbol })}</p>
                  </div>
                </div>
              )}

              {/* Main Content Grid */}
              {analysisResult && (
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
              )}

              {/* AI Analysis */}
              {analysisResult && <AIAnalysisPanel symbol={symbol} />}

              {/* News & Fundamentals */}
              {analysisResult && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-tv-text-primary">
                    {t('news.title')}
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <NewsPanel title="Investing.com" endpoint="/api/investing-news" symbol={symbol} />
                    <NewsPanel title="MyInvestor" endpoint="/api/myinvestor-news" symbol={symbol} />
                    <NewsPanel
                      title="Scalable Capital"
                      endpoint="/api/scalablecapital-news"
                      symbol={symbol}
                    />
                    <NewsPanel title="TradingView" endpoint="/api/tradingview-news" symbol={symbol} />
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
