'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Sparkles, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

interface AIProviderResult {
  provider: string;
  name: string;
  configured: boolean;
  text?: string;
  error?: string;
}

type PanelState = 'idle' | 'loading' | 'ready' | 'error';

export default function AIAnalysisPanel({ symbol }: { symbol: string }) {
  const t = useTranslations();
  const { language } = useAppStore();
  const [state, setState] = useState<PanelState>('idle');
  const [results, setResults] = useState<AIProviderResult[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runAnalysis = async () => {
    setState('loading');
    setErrorMessage(null);

    try {
      const res = await fetch(
        `/api/analyze?symbol=${encodeURIComponent(symbol)}&lang=${encodeURIComponent(language)}`
      );
      const data = await res.json();

      if (!res.ok || data.error) {
        setState('error');
        setErrorMessage(data.error || t('ai.unknownError'));
        return;
      }

      setResults(data.results || []);
      setState('ready');
    } catch (error: any) {
      setState('error');
      setErrorMessage(error.message || t('ai.networkError'));
    }
  };

  return (
    <div className="bg-tv-bg-secondary rounded-lg border border-tv-border p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-tv-accent-blue" />
          <h3 className="text-sm font-semibold text-tv-text-primary">{t('ai.title')}</h3>
        </div>

        {state !== 'idle' && (
          <button
            onClick={runAnalysis}
            disabled={state === 'loading'}
            className="flex items-center gap-1.5 text-xs text-tv-text-muted hover:text-tv-text-primary transition-colors disabled:opacity-50"
          >
            <RefreshCw className={state === 'loading' ? 'w-3.5 h-3.5 animate-spin' : 'w-3.5 h-3.5'} />
            {t('ai.retry')}
          </button>
        )}
      </div>

      {state === 'idle' && (
        <button onClick={runAnalysis} className="btn-primary flex items-center gap-2 w-fit">
          <Sparkles className="w-4 h-4" />
          {t('ai.analyze')}
        </button>
      )}

      {state === 'loading' && (
        <div className="flex items-center gap-2 text-sm text-tv-text-muted">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t('ai.analyzing', { symbol })}
        </div>
      )}

      {state === 'error' && (
        <div className="flex items-start gap-2 text-sm text-tv-negative">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {state === 'ready' && (
        <div className="grid sm:grid-cols-2 gap-3">
          {results.map((result) => (
            <div
              key={result.provider}
              className="rounded-lg border border-tv-border bg-tv-bg-tertiary/40 p-3"
            >
              <p className="text-xs font-semibold text-tv-text-primary mb-1.5">{result.name}</p>

              {!result.configured && (
                <p className="text-xs text-tv-text-muted">{t('ai.providerNotConfigured')}</p>
              )}

              {result.configured && result.error && (
                <p className="text-xs text-tv-negative">{result.error}</p>
              )}

              {result.configured && result.text && (
                <p className="text-sm text-tv-text-secondary whitespace-pre-wrap">{result.text}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
