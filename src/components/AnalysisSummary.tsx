'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { useAppStore } from '@/store/useAppStore';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Target,
  Shield,
  Zap,
} from 'lucide-react';
import { cn, formatPrice } from '@/lib/utils';
import { translateMarketText } from '@/lib/translateMarketText';

export default function AnalysisSummary() {
  const t = useTranslations();
  const { analysisResult, language } = useAppStore();

  if (!analysisResult) return null;

  const { summary, metadata, priceLevels, patterns, tradingSignal } = analysisResult;

  const BiasIcon = {
    bullish: TrendingUp,
    bearish: TrendingDown,
    neutral: Minus,
  }[summary.bias];

  const biasLabel = {
    bullish: t('market.bullish'),
    bearish: t('market.bearish'),
    neutral: t('market.neutral'),
  }[summary.bias];

  const bullishBearishLabel = {
    bullish: t('market.bullish'),
    bearish: t('market.bearish'),
    neutral: t('market.neutral'),
  };

  const actionLabel = {
    BUY: t('trading.buy'),
    SELL: t('trading.sell'),
    HOLD: t('trading.hold'),
  };

  const actionColors = {
    BUY: 'bg-tv-accent-green/10 border-tv-accent-green/30 text-tv-accent-green',
    SELL: 'bg-tv-accent-red/10 border-tv-accent-red/30 text-tv-accent-red',
    HOLD: 'bg-tv-text-secondary/10 border-tv-text-secondary/30 text-tv-text-secondary',
  };

  const biasColors = {
    bullish: 'bg-tv-accent-green/10 border-tv-accent-green/30 text-tv-accent-green',
    bearish: 'bg-tv-accent-red/10 border-tv-accent-red/30 text-tv-accent-red',
    neutral: 'bg-tv-text-secondary/10 border-tv-text-secondary/30 text-tv-text-secondary',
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
          <h3 className="text-sm font-semibold text-tv-text-primary">{t('market.bias')}</h3>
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
              <h4 className="text-2xl font-bold capitalize">{biasLabel}</h4>
              <p className="text-sm opacity-80">
                {t('analysis.confidence', { value: summary.confidence })}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs opacity-60">{metadata.timeframe}</span>
            </div>
          </div>

          <p className="mt-4 text-sm text-tv-text-secondary leading-relaxed">
            {translateMarketText(summary.shortTermOutlook, language)}
          </p>
        </div>
      </div>

      {/* Key Levels Card */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="text-sm font-semibold text-tv-text-primary flex items-center gap-2">
            <Target className="w-4 h-4" />
            {t('price.levels')}
          </h3>
        </div>
        <div className="panel-body">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="text-xs font-medium text-tv-accent-red uppercase tracking-wider">
                {t('price.resistance')}
              </h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2 rounded bg-tv-accent-red/5 border border-tv-accent-red/20">
                  <span className="text-xs text-tv-text-muted">{t('price.major')}</span>
                  <span className="font-mono text-sm text-tv-accent-red">
                    ${formatPrice(summary.keyLevels.majorResistance)}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-tv-accent-red/5 border border-tv-accent-red/20">
                  <span className="text-xs text-tv-text-muted">{t('price.immediate')}</span>
                  <span className="font-mono text-sm text-tv-accent-red">
                    ${formatPrice(summary.keyLevels.immediateResistance)}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-medium text-tv-accent-green uppercase tracking-wider">
                {t('price.support')}
              </h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2 rounded bg-tv-accent-green/5 border border-tv-accent-green/20">
                  <span className="text-xs text-tv-text-muted">{t('price.immediate')}</span>
                  <span className="font-mono text-sm text-tv-accent-green">
                    ${formatPrice(summary.keyLevels.immediateSupport)}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-tv-accent-green/5 border border-tv-accent-green/20">
                  <span className="text-xs text-tv-text-muted">{t('price.major')}</span>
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
              {t('price.allLevels', { count: priceLevels.length })}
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
                  {t('common.more', { count: priceLevels.length - 8 })}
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
            {t('signals.title')}
          </h3>
        </div>
        <div className="panel-body space-y-3">
          {!tradingSignal ? (
            <p className="text-sm text-tv-text-muted">{t('forecast.notAvailable')}</p>
          ) : (
            <>
              <div
                className={cn(
                  'flex items-center justify-between p-3 rounded-lg border',
                  actionColors[tradingSignal.action]
                )}
              >
                <span className="text-lg font-bold">{actionLabel[tradingSignal.action]}</span>
                <span className="text-xs opacity-80">
                  {t('analysis.confidence', { value: tradingSignal.confidence })}
                </span>
              </div>

              {tradingSignal.action === 'HOLD' ? (
                <p className="text-sm text-tv-text-secondary">{t('trading.noPosition')}</p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2 rounded bg-tv-bg-tertiary/50">
                    <p className="text-xs text-tv-text-muted">{t('trading.positionSize')}</p>
                    <p className="text-sm font-mono text-tv-text-primary">
                      {tradingSignal.positionSizePercent.toFixed(1)}%
                    </p>
                  </div>
                  <div className="p-2 rounded bg-tv-bg-tertiary/50">
                    <p className="text-xs text-tv-text-muted">{t('trading.riskReward')}</p>
                    <p className="text-sm font-mono text-tv-text-primary">
                      1:{tradingSignal.riskRewardRatio}
                    </p>
                  </div>
                  <div className="p-2 rounded bg-tv-accent-red/5 border border-tv-accent-red/20">
                    <p className="text-xs text-tv-text-muted">{t('trading.stopLoss')}</p>
                    <p className="font-mono text-sm text-tv-accent-red">
                      ${formatPrice(tradingSignal.stopLoss ?? 0)}
                    </p>
                  </div>
                  <div className="p-2 rounded bg-tv-accent-green/5 border border-tv-accent-green/20">
                    <p className="text-xs text-tv-text-muted">{t('trading.takeProfit')}</p>
                    <p className="font-mono text-sm text-tv-accent-green">
                      ${formatPrice(tradingSignal.takeProfit ?? 0)}
                    </p>
                  </div>
                </div>
              )}

              {tradingSignal.action !== 'HOLD' && (
                <div className="pt-3 border-t border-tv-border space-y-2 text-xs">
                  <div className="flex items-center justify-between text-tv-text-muted">
                    <span>{t('trading.method')}</span>
                    <span>
                      {t('trading.winProbability')} {tradingSignal.positionSizing.winProbability.toFixed(0)}% ·{' '}
                      {t('trading.payoffRatio')} {tradingSignal.positionSizing.payoffRatio.toFixed(2)}
                    </span>
                  </div>
                  {tradingSignal.positionSizing.reductionApplied && (
                    <p className="text-tv-accent-orange">
                      {tradingSignal.positionSizing.reductionReason === 'consecutive-losses'
                        ? t('trading.reductionConsecutiveLosses')
                        : t('trading.reductionDrawdown')}
                    </p>
                  )}

                  <p className="text-tv-text-muted">{t('trading.stopEngine')}:</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-tv-text-secondary">
                    {tradingSignal.stopEngine.atrStop !== null && (
                      <span>
                        {t('trading.stopAtr')}: ${formatPrice(tradingSignal.stopEngine.atrStop)}
                      </span>
                    )}
                    {tradingSignal.stopEngine.trailingStop !== null && (
                      <span>
                        {t('trading.stopTrailing')}: ${formatPrice(tradingSignal.stopEngine.trailingStop)}
                      </span>
                    )}
                    {tradingSignal.stopEngine.structureStop !== null && (
                      <span>
                        {t('trading.stopStructure')}: ${formatPrice(tradingSignal.stopEngine.structureStop)}
                      </span>
                    )}
                  </div>
                  <p className="text-tv-text-muted">
                    {t('trading.stopTime', { count: tradingSignal.stopEngine.timeStopPeriods })}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Patterns Card */}
      {patterns.length > 0 && (
        <div className="panel">
          <div className="panel-header">
            <h3 className="text-sm font-semibold text-tv-text-primary flex items-center gap-2">
              <Shield className="w-4 h-4" />
              {t('patterns.title')}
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
                      {bullishBearishLabel[pattern.bullishBearish]}
                    </span>
                    <span className="text-xs text-tv-text-muted">
                      {t('patterns.confidence', { value: pattern.confidence })}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-tv-text-secondary">
                  {translateMarketText(pattern.description, language)}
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
            {t('analysis.recommendation')}
          </h3>
        </div>
        <div className="panel-body">
          <p className="text-sm text-tv-text-secondary leading-relaxed">
            {translateMarketText(summary.recommendation, language)}
          </p>
          <div className="mt-4 pt-4 border-t border-tv-border flex items-center justify-between text-xs text-tv-text-muted">
            <span>{t('analysis.analyzedAt', { date: new Date(metadata.analyzedAt).toLocaleString() })}</span>
            <span>{t('analysis.candles', { count: metadata.candleCount })}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
