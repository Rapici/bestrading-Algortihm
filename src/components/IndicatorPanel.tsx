'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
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
  icon: React.ReactNode;
  active: boolean;
  color?: string;
  onClick: () => void;
}

function IndicatorButton({ label, icon, active, color, onClick }: IndicatorButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200',
        'border',
        active
          ? 'bg-tv-accent-blue/10 border-tv-accent-blue/50 text-tv-accent-blue'
          : 'bg-tv-bg-tertiary border-tv-border text-tv-text-secondary hover:bg-tv-bg-hover hover:text-tv-text-primary'
      )}
    >
      <span className={cn('transition-colors', active && color)}>{icon}</span>
      <span>{label}</span>
      {active ? (
        <Eye className="w-3.5 h-3.5 ml-auto" />
      ) : (
        <EyeOff className="w-3.5 h-3.5 ml-auto opacity-50" />
      )}
    </button>
  );
}

export default function IndicatorPanel() {
  const { indicators, toggleIndicator, analysisResult } = useAppStore();

  if (!analysisResult) return null;

  const indicatorGroups = [
    {
      title: 'Price Levels',
      items: [
        {
          key: 'supportResistance' as const,
          label: 'Support & Resistance',
          icon: <Layers className="w-4 h-4" />,
          color: 'text-tv-accent-green',
        },
        {
          key: 'trendLines' as const,
          label: 'Trend Lines',
          icon: <TrendingUp className="w-4 h-4" />,
          color: 'text-tv-accent-orange',
        },
      ],
    },
    {
      title: 'Moving Averages',
      items: [
        {
          key: 'ema20' as const,
          label: 'EMA 20',
          icon: <LineChart className="w-4 h-4" />,
          color: 'text-[#f7931a]',
        },
        {
          key: 'ema50' as const,
          label: 'EMA 50',
          icon: <LineChart className="w-4 h-4" />,
          color: 'text-[#00bcd4]',
        },
        {
          key: 'sma200' as const,
          label: 'SMA 200',
          icon: <LineChart className="w-4 h-4" />,
          color: 'text-[#e91e63]',
        },
      ],
    },
    {
      title: 'Patterns & Overlays',
      items: [
        {
          key: 'patterns' as const,
          label: 'Chart Patterns',
          icon: <Grid3X3 className="w-4 h-4" />,
          color: 'text-tv-accent-purple',
        },
        {
          key: 'volume' as const,
          label: 'Volume',
          icon: <BarChart3 className="w-4 h-4" />,
          color: 'text-tv-accent-blue',
        },
      ],
    },
    {
      title: 'Oscillators',
      items: [
        {
          key: 'rsi' as const,
          label: 'RSI',
          icon: <Activity className="w-4 h-4" />,
          color: 'text-tv-accent-yellow',
        },
        {
          key: 'macd' as const,
          label: 'MACD',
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
        <h3 className="text-sm font-semibold text-tv-text-primary">Indicators</h3>
        <button
          onClick={() => {
            Object.keys(indicators).forEach((key) => {
              if (!indicators[key as keyof typeof indicators]) {
                toggleIndicator(key as keyof typeof indicators);
              }
            });
          }}
          className="text-xs text-tv-accent-blue hover:underline"
        >
          Show All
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
