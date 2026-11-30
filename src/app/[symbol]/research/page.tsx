'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { Header, Footer } from '@/components/Layout';
import { ArrowLeft, RefreshCw, AlertCircle, AlertTriangle } from 'lucide-react';

const EquityCurveChart = dynamic(() => import('@/components/EquityCurveChart'), { ssr: false });

interface ResearchReport {
  symbol: string;
  equityCurve: { time: number; value: number }[];
  drawdown: { time: number; value: number }[];
  maxDrawdownPercent: number;
  sharpeRatio: number;
  weaknessKeys: string[];
}

export default function ResearchReportPage() {
  const t = useTranslations();
  const params = useParams();
  const router = useRouter();
  const symbol = (params.symbol as string)?.toUpperCase();

  const [report, setReport] = useState<ResearchReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/research?symbol=${encodeURIComponent(symbol)}`)
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || data.error) {
          setError(data.error || 'Failed to load research report');
          return;
        }
        setReport(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load research report');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [symbol]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push(`/${symbol}`)}
              className="p-2 hover:bg-tv-bg-secondary rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-tv-text-secondary" />
            </button>
            <div>
              <h2 className="text-2xl font-bold text-tv-text-primary">{t('research.title')}</h2>
              <p className="text-tv-text-secondary">{t('research.subtitle', { symbol })}</p>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <RefreshCw className="w-10 h-10 text-tv-accent-blue animate-spin mx-auto mb-3" />
                <p className="text-tv-text-secondary">{t('research.loading')}</p>
              </div>
            </div>
          )}

          {error && (
            <div className="panel">
              <div className="panel-body flex items-start gap-2 text-tv-negative">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            </div>
          )}

          {report && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="panel">
                  <div className="panel-body">
                    <p className="text-xs text-tv-text-muted">{t('research.sharpeRatio')}</p>
                    <p className="text-2xl font-bold text-tv-text-primary">
                      {report.sharpeRatio.toFixed(2)}
                    </p>
                  </div>
                </div>
                <div className="panel">
                  <div className="panel-body">
                    <p className="text-xs text-tv-text-muted">{t('research.maxDrawdown')}</p>
                    <p className="text-2xl font-bold text-tv-negative">
                      {report.maxDrawdownPercent.toFixed(1)}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <h3 className="text-sm font-semibold text-tv-text-primary">
                    {t('research.equityCurve')} / {t('research.drawdown')}
                  </h3>
                </div>
                <div className="panel-body">
                  <EquityCurveChart equityCurve={report.equityCurve} drawdown={report.drawdown} />
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <h3 className="text-sm font-semibold text-tv-text-primary">
                    {t('research.weaknesses')}
                  </h3>
                </div>
                <div className="panel-body">
                  <ul className="space-y-2">
                    {report.weaknessKeys.map((key) => (
                      <li key={key} className="flex items-start gap-2 text-sm text-tv-text-secondary">
                        <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-tv-accent-orange" />
                        <span>{t(`research.${key}`)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
