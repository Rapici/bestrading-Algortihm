'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Sparkles } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatPrice } from '@/lib/utils';

export default function QuantForecastPanel() {
  const t = useTranslations();
  const { analysisResult } = useAppStore();

  if (!analysisResult) return null;
  const { forecast } = analysisResult;

  return (
    <div className="panel">
      <div className="panel-header">
        <h3 className="text-sm font-semibold text-tv-text-primary flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#8b5cf6]" />
          {t('forecast.title')}
        </h3>
      </div>
      <div className="panel-body space-y-3">
        {!forecast ? (
          <p className="text-sm text-tv-text-muted">{t('forecast.notAvailable')}</p>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <p className="text-xs text-tv-text-muted">
                {t('forecast.horizon', { count: forecast.summary.horizon })}
              </p>
              <span
                className={
                  forecast.summary.regime === 'high-vol'
                    ? 'px-2 py-0.5 rounded text-xs bg-tv-accent-red/20 text-tv-accent-red'
                    : 'px-2 py-0.5 rounded text-xs bg-tv-accent-green/20 text-tv-accent-green'
                }
              >
                {forecast.summary.regime === 'high-vol' ? t('forecast.regimeHighVol') : t('forecast.regimeLowVol')}
              </span>
            </div>
            <p className="text-xs text-tv-text-muted -mt-2">
              {t('forecast.regimeProbability', { value: forecast.summary.regimeProbability.toFixed(0) })}
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-2 rounded bg-tv-bg-tertiary/50">
                <p className="text-xs text-tv-text-muted">{t('forecast.probabilityOfGain')}</p>
                <p className="text-lg font-semibold text-tv-text-primary">
                  {forecast.summary.probabilityOfGain.toFixed(1)}%
                </p>
              </div>
              <div className="p-2 rounded bg-tv-bg-tertiary/50">
                <p className="text-xs text-tv-text-muted">{t('forecast.range80')}</p>
                <p className="text-sm font-mono text-tv-text-primary">
                  ${formatPrice(forecast.summary.range80.low)} – ${formatPrice(forecast.summary.range80.high)}
                </p>
              </div>
              <div className="p-2 rounded bg-tv-accent-red/5 border border-tv-accent-red/20">
                <p className="text-xs text-tv-text-muted">{t('forecast.var')}</p>
                <p className="text-lg font-semibold text-tv-accent-red">
                  -{forecast.summary.valueAtRisk95.toFixed(1)}%
                </p>
              </div>
              <div className="p-2 rounded bg-tv-accent-red/5 border border-tv-accent-red/20">
                <p className="text-xs text-tv-text-muted">{t('forecast.expectedShortfall')}</p>
                <p className="text-lg font-semibold text-tv-accent-red">
                  -{forecast.summary.expectedShortfall95.toFixed(1)}%
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-tv-border">
              <p className="text-xs text-tv-text-muted mb-1.5">{t('forecast.varByRegime')}</p>
              <div className="flex items-center justify-between text-xs">
                <span className="text-tv-accent-green">
                  {t('forecast.regimeLowVol')}: -{forecast.summary.varByRegime.lowVol.toFixed(1)}%
                </span>
                <span className="text-tv-accent-red">
                  {t('forecast.regimeHighVol')}: -{forecast.summary.varByRegime.highVol.toFixed(1)}%
                </span>
              </div>
              <p className="text-xs text-tv-text-muted mt-1.5">
                {t('forecast.tailIndex')}: {forecast.summary.tailIndex.toFixed(2)}
              </p>
            </div>

            <p className="text-xs text-tv-text-muted italic pt-2 border-t border-tv-border">
              {t('forecast.disclaimer', { count: forecast.summary.pathCount.toLocaleString() })}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
