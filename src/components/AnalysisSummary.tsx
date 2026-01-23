'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Target,
  Shield,
  Zap,
} from 'lucide-react';
import { cn, formatPrice, getBiasColor, getStrengthBadge, getSignalColor } from '@/lib/utils';

export default function AnalysisSummary() {
  const { analysisResult } = useAppStore();

  if (!analysisResult) return null;

  const { summary, metadata, priceLevels, patterns } = analysisResult;

  const BiasIcon = {
    bullish: TrendingUp,
    bearish: TrendingDown,
    neutral: Minus,
  }[summary.bias];

  const biasColors = {
    bullish: 'bg-tv-accent-green/10 border-tv-accent-green/30 text-tv-accent-green',
    bearish: 'bg-tv-accent-red/10 border-tv-accent-red/30 text-tv-accent-red',
    neutral: 'bg-tv-text-secondary/10 border-tv-text-secondary/30 text-tv-text-secondary',
  };

  const signalIcons = {
    buy: CheckCircle,
    sell: XCircle,
    hold: Minus,
    warning: AlertTriangle,
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Bias Card */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="text-sm font-semibold text-tv-text-primary">Market Bias</h3>
          <span className="text-xs text-tv-text-muted">{metadata.symbol}</span>
        </div>
        <div className="panel-body">
          <div
            className={cn(
              'flex items-center gap-4 p-4 rounded-lg border',
              biasColors[summary.bias]
            )}
          >
            <BiasIcon className="w-10 h-10" />
            <div className="flex-1">
              <h4 className="text-2xl font-bold capitalize">{summary.bias}</h4>
              <p className="text-sm opacity-80">
                Confidence: {summary.confidence}%
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs opacity-60">{metadata.timeframe}</span>
            </div>
          </div>

          <p className="mt-4 text-sm text-tv-text-secondary leading-relaxed">
            {summary.shortTermOutlook}
          </p>
        </div>
      </div>

      {/* Key Levels Card */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="text-sm font-semibold text-tv-text-primary flex items-center gap-2">
            <Target className="w-4 h-4" />
            Key Price Levels
          </h3>
        </div>
        <div className="panel-body">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="text-xs font-medium text-tv-accent-red uppercase tracking-wider">
                Resistance
              </h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2 rounded bg-tv-accent-red/5 border border-tv-accent-red/20">
                  <span className="text-xs text-tv-text-muted">Major</span>
                  <span className="font-mono text-sm text-tv-accent-red">
                    ${formatPrice(summary.keyLevels.majorResistance)}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-tv-accent-red/5 border border-tv-accent-red/20">
                  <span className="text-xs text-tv-text-muted">Immediate</span>
                  <span className="font-mono text-sm text-tv-accent-red">
                    ${formatPrice(summary.keyLevels.immediateResistance)}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-medium text-tv-accent-green uppercase tracking-wider">
                Support
              </h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2 rounded bg-tv-accent-green/5 border border-tv-accent-green/20">
                  <span className="text-xs text-tv-text-muted">Immediate</span>
                  <span className="font-mono text-sm text-tv-accent-green">
                    ${formatPrice(summary.keyLevels.immediateSupport)}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-tv-accent-green/5 border border-tv-accent-green/20">
                  <span className="text-xs text-tv-text-muted">Major</span>
                  <span className="font-mono text-sm text-tv-accent-green">
                    ${formatPrice(summary.keyLevels.majorSupport)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* All detected levels */}
          <div className="mt-4 pt-4 border-t border-tv-border">
            <h4 className="text-xs font-medium text-tv-text-muted mb-3">
              All Detected Levels ({priceLevels.length})
            </h4>
            <div className="flex flex-wrap gap-2">
              {priceLevels.slice(0, 8).map((level, idx) => (
                <span
                  key={idx}
                  className={cn(
                    'px-2 py-1 rounded text-xs font-mono',
                    level.type === 'support'
                      ? 'bg-tv-accent-green/10 text-tv-accent-green'
                      : 'bg-tv-accent-red/10 text-tv-accent-red'
                  )}
                >
                  ${formatPrice(level.price)}
                </span>
              ))}
              {priceLevels.length > 8 && (
                <span className="px-2 py-1 text-xs text-tv-text-muted">
                  +{priceLevels.length - 8} more
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Signals Card */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="text-sm font-semibold text-tv-text-primary flex items-center gap-2">
            <Zap className="w-4 h-4" />
            Trading Signals
          </h3>
        </div>
        <div className="panel-body space-y-3">
          {summary.signals.map((signal, idx) => {
            const SignalIcon = signalIcons[signal.type];
            return (
              <div
                key={idx}
                className="flex items-start gap-3 p-3 rounded-lg bg-tv-bg-tertiary/50"
              >
                <SignalIcon
                  className={cn('w-5 h-5 mt-0.5', getSignalColor(signal.type))}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-tv-text-primary">
                      {signal.indicator}
                    </span>
                    <span
                      className={cn(
                        'badge text-[10px]',
                        getStrengthBadge(signal.strength)
                      )}
                    >
                      {signal.strength}
                    </span>
                  </div>
                  <p className="text-sm text-tv-text-secondary">{signal.message}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Patterns Card */}
      {patterns.length > 0 && (
        <div className="panel">
          <div className="panel-header">
            <h3 className="text-sm font-semibold text-tv-text-primary flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Detected Patterns
            </h3>
          </div>
          <div className="panel-body space-y-3">
            {patterns.map((pattern, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-tv-bg-tertiary/50 border border-tv-border"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-tv-text-primary">
                    {pattern.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'badge text-[10px]',
                        pattern.bullishBearish === 'bullish'
                          ? 'badge-bullish'
                          : pattern.bullishBearish === 'bearish'
                          ? 'badge-bearish'
                          : 'badge-neutral'
                      )}
                    >
                      {pattern.bullishBearish}
                    </span>
                    <span className="text-xs text-tv-text-muted">
                      {pattern.confidence}% conf.
                    </span>
                  </div>
                </div>
                <p className="text-xs text-tv-text-secondary">
                  {pattern.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendation Card */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="text-sm font-semibold text-tv-text-primary">
            Analysis Recommendation
          </h3>
        </div>
        <div className="panel-body">
          <p className="text-sm text-tv-text-secondary leading-relaxed">
            {summary.recommendation}
          </p>
          <div className="mt-4 pt-4 border-t border-tv-border flex items-center justify-between text-xs text-tv-text-muted">
            <span>Analyzed at: {new Date(metadata.analyzedAt).toLocaleString()}</span>
            <span>{metadata.candleCount} candles</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
