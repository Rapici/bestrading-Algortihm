'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ExternalLink, Newspaper, AlertCircle, Loader2 } from 'lucide-react';

interface NewsItem {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string | null;
  summary?: string;
}

interface InstrumentMatch {
  id: string;
  name: string;
  type: string;
  isin: string | null;
}

interface NewsResponse {
  configured: boolean;
  news?: NewsItem[];
  instruments?: InstrumentMatch[];
  error?: string;
}

// Internal shape both `news` (title/url articles) and `instruments` (catalog
// matches with no article to link to) get normalized into for rendering.
interface DisplayItem {
  id: string;
  title: string;
  subtitle?: string;
  url?: string;
  publishedAt?: string | null;
}

function toDisplayItems(data: NewsResponse): DisplayItem[] {
  if (data.news) {
    return data.news.map((item) => ({
      id: item.id,
      title: item.title,
      subtitle: item.summary,
      url: item.url,
      publishedAt: item.publishedAt,
    }));
  }
  if (data.instruments) {
    return data.instruments.map((item) => ({
      id: item.id,
      title: `${item.name} (${item.id})`,
      subtitle: [item.type, item.isin ? `ISIN ${item.isin}` : null].filter(Boolean).join(' · '),
    }));
  }
  return [];
}

type PanelState = 'loading' | 'ready' | 'error' | 'not-configured';

export default function NewsPanel({
  title,
  endpoint,
  symbol,
}: {
  title: string;
  endpoint: string;
  symbol: string;
}) {
  const t = useTranslations();
  const [state, setState] = useState<PanelState>('loading');
  const [items, setItems] = useState<DisplayItem[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setState('loading');

    fetch(`${endpoint}?symbol=${encodeURIComponent(symbol)}`)
      .then(async (res) => {
        const data: NewsResponse = await res.json();
        if (cancelled) return;

        if (!data.configured) {
          setState('not-configured');
          setErrorMessage(data.error || null);
          return;
        }
        if (!res.ok || data.error) {
          setState('error');
          setErrorMessage(data.error || t('news.error'));
          return;
        }
        setItems(toDisplayItems(data));
        setState('ready');
      })
      .catch((error) => {
        if (cancelled) return;
        setState('error');
        setErrorMessage(error.message || t('news.error'));
      });

    return () => {
      cancelled = true;
    };
  }, [endpoint, symbol]);

  return (
    <div className="bg-tv-bg-secondary rounded-lg border border-tv-border p-4 flex flex-col">
      <div className="flex items-center gap-2 mb-3">
        <Newspaper className="w-4 h-4 text-tv-accent-blue" />
        <h3 className="text-sm font-semibold text-tv-text-primary">{title}</h3>
      </div>

      {state === 'loading' && (
        <div className="flex items-center gap-2 text-sm text-tv-text-muted">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t('news.loading')}
        </div>
      )}

      {state === 'not-configured' && (
        <div className="flex items-start gap-2 text-sm text-tv-text-muted">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>
            {t('news.notConfigured')}
            {errorMessage ? `: ${errorMessage}` : '.'}
          </span>
        </div>
      )}

      {state === 'error' && (
        <div className="flex items-start gap-2 text-sm text-tv-negative">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{errorMessage || t('news.error')}</span>
        </div>
      )}

      {state === 'ready' && items.length === 0 && (
        <p className="text-sm text-tv-text-muted">{t('news.noData')}</p>
      )}

      {state === 'ready' && items.length > 0 && (
        <ul className="space-y-3 max-h-80 overflow-y-auto custom-scrollbar">
          {items.map((item) => (
            <li key={item.id} className="border-b border-tv-border last:border-0 pb-2 last:pb-0">
              {item.url ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-1.5 text-sm text-tv-text-primary hover:text-tv-accent-blue transition-colors"
                >
                  <span className="flex-1">{item.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-tv-text-muted" />
                </a>
              ) : (
                <p className="text-sm text-tv-text-primary">{item.title}</p>
              )}
              {item.subtitle && (
                <p className="text-xs text-tv-text-muted mt-1 line-clamp-2">{item.subtitle}</p>
              )}
              {item.publishedAt && (
                <p className="text-xs text-tv-text-muted mt-1">
                  {new Date(item.publishedAt).toLocaleDateString()}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
