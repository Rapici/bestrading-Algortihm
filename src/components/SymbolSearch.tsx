'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { Search, TrendingUp, Loader2, X, Star, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SymbolSearchProps {
  onSelect: (symbol: string, name: string) => void;
  isLoading?: boolean;
}

interface SearchResult {
  symbol: string;
  name: string;
  type: string;
  exchange: string;
}

// Popular symbols for quick access
const POPULAR_SYMBOLS = [
  { symbol: 'AAPL', name: 'Apple Inc.', type: 'Stock', exchange: 'NASDAQ' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', type: 'Stock', exchange: 'NASDAQ' },
  { symbol: 'MSFT', name: 'Microsoft Corp.', type: 'Stock', exchange: 'NASDAQ' },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', type: 'Stock', exchange: 'NASDAQ' },
  { symbol: 'TSLA', name: 'Tesla Inc.', type: 'Stock', exchange: 'NASDAQ' },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', type: 'Stock', exchange: 'NASDAQ' },
  { symbol: 'META', name: 'Meta Platforms', type: 'Stock', exchange: 'NASDAQ' },
  { symbol: 'BTC-USD', name: 'Bitcoin USD', type: 'Crypto', exchange: 'CCC' },
  { symbol: 'ETH-USD', name: 'Ethereum USD', type: 'Crypto', exchange: 'CCC' },
  { symbol: 'SPY', name: 'S&P 500 ETF', type: 'ETF', exchange: 'NYSE' },
  { symbol: 'QQQ', name: 'Nasdaq 100 ETF', type: 'ETF', exchange: 'NASDAQ' },
  { symbol: 'EUR=X', name: 'EUR/USD', type: 'Forex', exchange: 'CCY' },
];

export default function SymbolSearch({ onSelect, isLoading }: SymbolSearchProps) {
  const t = useTranslations();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [recentSearches, setRecentSearches] = useState<SearchResult[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recentSymbols');
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved));
      } catch (e) {
        // ignore parse errors for recent searches
      }
    }
  }, []);

  // Save to recent searches
  const saveToRecent = useCallback((item: SearchResult) => {
    setRecentSearches((prev) => {
      const filtered = prev.filter((r) => r.symbol !== item.symbol);
      const updated = [item, ...filtered].slice(0, 5);
      localStorage.setItem('recentSymbols', JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Search symbols using Yahoo Finance API
  const searchSymbols = useCallback(async (searchQuery: string) => {
    if (searchQuery.length < 1) {
      setResults([]);
      return;
    }

    setSearching(true);
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
      if (response.ok) {
        const data = await response.json();
        setResults(data.results || []);
      }
    } catch (error) {
      // Fallback to local filter on error
      // Fallback to local filter
      const filtered = POPULAR_SYMBOLS.filter(
        (s) =>
          s.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setResults(filtered);
    } finally {
      setSearching(false);
    }
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query) {
        searchSymbols(query);
      } else {
        setResults([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, searchSymbols]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !inputRef.current?.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = useCallback(
    (item: SearchResult) => {
      saveToRecent(item);
      setQuery('');
      setShowDropdown(false);
      onSelect(item.symbol, item.name);
    },
    [onSelect, saveToRecent]
  );

  const displayResults = query ? results : recentSearches.length > 0 ? recentSearches : POPULAR_SYMBOLS;
  const sectionTitle = query
    ? t('search.resultsTitle')
    : recentSearches.length > 0
    ? t('search.recentTitle')
    : t('search.popularTitle');

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Search Input */}
      <div className="relative">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-tv-text-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setShowDropdown(true)}
            placeholder={t('search.placeholder')}
            disabled={isLoading}
            className={cn(
              'w-full pl-12 pr-12 py-4 text-lg',
              'bg-tv-bg-secondary border-2 border-tv-border rounded-xl',
              'text-tv-text-primary placeholder-tv-text-muted',
              'focus:outline-none focus:border-tv-accent-blue focus:ring-2 focus:ring-tv-accent-blue/20',
              'transition-all duration-200',
              isLoading && 'opacity-50 cursor-not-allowed'
            )}
          />
          {(searching || isLoading) && (
            <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-tv-accent-blue animate-spin" />
          )}
          {query && !searching && !isLoading && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-tv-bg-tertiary rounded"
            >
              <X className="w-4 h-4 text-tv-text-muted" />
            </button>
          )}
        </div>

        {/* Dropdown */}
        <AnimatePresence>
          {showDropdown && !isLoading && (
            <motion.div
              ref={dropdownRef}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full left-0 right-0 mt-2 bg-tv-bg-secondary border border-tv-border rounded-xl shadow-2xl overflow-hidden z-50"
            >
              <div className="px-4 py-2 border-b border-tv-border">
                <span className="text-xs font-medium text-tv-text-muted uppercase tracking-wider flex items-center gap-2">
                  {query ? (
                    <Search className="w-3 h-3" />
                  ) : recentSearches.length > 0 ? (
                    <Clock className="w-3 h-3" />
                  ) : (
                    <Star className="w-3 h-3" />
                  )}
                  {sectionTitle}
                </span>
              </div>

              <div className="max-h-80 overflow-y-auto">
                {displayResults.length > 0 ? (
                  displayResults.map((item) => (
                    <button
                      key={item.symbol}
                      onClick={() => handleSelect(item)}
                      className="w-full px-4 py-3 flex items-center justify-between hover:bg-tv-bg-tertiary transition-colors text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-tv-bg-tertiary flex items-center justify-center">
                          <TrendingUp className="w-5 h-5 text-tv-accent-blue" />
                        </div>
                        <div>
                          <div className="font-semibold text-tv-text-primary">
                            {item.symbol}
                          </div>
                          <div className="text-sm text-tv-text-secondary truncate max-w-[200px]">
                            {item.name}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span
                          className={cn(
                            'text-xs px-2 py-1 rounded',
                            item.type === 'Crypto'
                              ? 'bg-tv-accent-orange/20 text-tv-accent-orange'
                              : item.type === 'ETF'
                              ? 'bg-tv-accent-purple/20 text-tv-accent-purple'
                              : item.type === 'Forex'
                              ? 'bg-tv-accent-green/20 text-tv-accent-green'
                              : 'bg-tv-accent-blue/20 text-tv-accent-blue'
                          )}
                        >
                          {item.type}
                        </span>
                        <div className="text-xs text-tv-text-muted mt-1">
                          {item.exchange}
                        </div>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="px-4 py-8 text-center text-tv-text-muted">
                    {searching ? t('search.searching') : t('search.noResults')}
                  </div>
                )}
              </div>

              {!query && (
                <div className="px-4 py-2 border-t border-tv-border bg-tv-bg-tertiary/50">
                  <p className="text-xs text-tv-text-muted">
                    {t('search.tip')}
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Quick Access Buttons */}
      <div className="mt-6">
        <p className="text-sm text-tv-text-muted mb-3 text-center">{t('search.quickAccess')}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {POPULAR_SYMBOLS.slice(0, 8).map((item) => (
            <button
              key={item.symbol}
              onClick={() => handleSelect(item)}
              disabled={isLoading}
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium',
                'bg-tv-bg-tertiary border border-tv-border',
                'text-tv-text-secondary hover:text-tv-text-primary',
                'hover:border-tv-accent-blue hover:bg-tv-accent-blue/10',
                'transition-all duration-200',
                isLoading && 'opacity-50 cursor-not-allowed'
              )}
            >
              {item.symbol}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
