'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import InfoTooltip from './InfoTooltip';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
  BarChart3,
  LineChart,
  Layers,
  Grid3X3,
  Eye,
  EyeOff,
} from 'lucide-react';

interface IndicatorButtonProps {
  label: string;
  helpText: string;
  icon: React.ReactNode;
  active: boolean;
  color?: string;
  onClick: () => void;
}

function IndicatorButton({ label, helpText, icon, active, color, onClick }: IndicatorButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200',
        'border',
        // Softer, more readable backgrounds for both states (previously the
        // active state used a near-electric-blue tint that was hard to read).
        active
          ? 'bg-tv-bg-hover border-tv-accent-blue/40 text-tv-text-primary'
          : 'bg-tv-bg-tertiary border-tv-border text-tv-text-secondary hover:bg-tv-bg-hover hover:text-tv-text-primary'
      )}
    >
      <span className={cn('transition-colors', active && color)}>{icon}</span>
      <span>{label}</span>
      <InfoTooltip text={helpText} />
      {active ? (
        <Eye className="w-3.5 h-3.5 ml-auto" />
      ) : (
        <EyeOff className="w-3.5 h-3.5 ml-auto opacity-50" />
      )}
    </button>
  );
}

export default function IndicatorPanel() {
  const t = useTranslations();
  const { indicators, toggleIndicator, analysisResult } = useAppStore();

  if (!analysisResult) return null;

  const allActive = Object.values(indicators).every(Boolean);

  const handleToggleAll = () => {
    Object.keys(indicators).forEach((key) => {
      const typedKey = key as keyof typeof indicators;
      if (indicators[typedKey] === allActive) {
        toggleIndicator(typedKey);
      }
    });
  };

  const indicatorGroups = [
    {
      title: t('indicators.priceLevels'),
      items: [
        {
          key: 'supportResistance' as const,
          label: t('indicators.supportResistance'),
          helpText: t('indicatorHelp.supportResistance'),
          icon: <Layers className="w-4 h-4" />,
          color: 'text-tv-accent-green',
        },
        {
          key: 'trendLines' as const,
          label: t('indicators.trendLines'),
          helpText: t('indicatorHelp.trendLines'),
          icon: <TrendingUp className="w-4 h-4" />,
          color: 'text-tv-accent-orange',
        },
      ],
    },
    {
      title: t('indicators.movingAverages'),
      items: [
        {
          key: 'ema20' as const,
          label: 'EMA 20',
          helpText: t('indicatorHelp.ema20'),
          icon: <LineChart className="w-4 h-4" />,
          color: 'text-[#f7931a]',
        },
        {
          key: 'ema50' as const,
          label: 'EMA 50',
          helpText: t('indicatorHelp.ema50'),
          icon: <LineChart className="w-4 h-4" />,
          color: 'text-[#00bcd4]',
        },
        {
          key: 'sma200' as const,
          label: 'SMA 200',
          helpText: t('indicatorHelp.sma200'),
          icon: <LineChart className="w-4 h-4" />,
          color: 'text-[#e91e63]',
        },
      ],
    },
    {
      title: t('indicators.patternsOverlays'),
      items: [
        {
          key: 'patterns' as const,
          label: t('indicators.chartPatterns'),
          helpText: t('indicatorHelp.chartPatterns'),
          icon: <Grid3X3 className="w-4 h-4" />,
          color: 'text-tv-accent-purple',
        },
        {
          key: 'volume' as const,
          label: t('indicators.volume'),
          helpText: t('indicatorHelp.volume'),
          icon: <BarChart3 className="w-4 h-4" />,
          color: 'text-tv-accent-blue',
        },
      ],
    },
    {
      title: t('indicators.oscillators'),
      items: [
        {
          key: 'rsi' as const,
          label: 'RSI',
          helpText: t('indicatorHelp.rsi'),
          icon: <Activity className="w-4 h-4" />,
          color: 'text-tv-accent-yellow',
        },
        {
          key: 'macd' as const,
          label: 'MACD',
          helpText: t('indicatorHelp.macd'),
          icon: <BarChart3 className="w-4 h-4" />,
          color: 'text-tv-accent-purple',
        },
      ],
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="panel"
    >
      <div className="panel-header">
        <h3 className="text-sm font-semibold text-tv-text-primary">{t('indicators.title')}</h3>
        <button
          onClick={handleToggleAll}
          className="text-xs text-tv-accent-blue hover:underline"
        >
          {allActive ? t('indicators.showLess') : t('indicators.showAll')}
        </button>
      </div>

      <div className="panel-body space-y-6">
        {indicatorGroups.map((group, idx) => (
          <div key={idx}>
            <h4 className="text-xs font-medium text-tv-text-muted uppercase tracking-wider mb-3">
              {group.title}
            </h4>
            <div className="grid gap-2">
              {group.items.map((item) => (
                <IndicatorButton
                  key={item.key}
                  label={item.label}
                  helpText={item.helpText}
                  icon={item.icon}
                  active={indicators[item.key]}
                  color={item.color}
                  onClick={() => toggleIndicator(item.key)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
