'use client';

import React from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { useAppStore } from '@/store/useAppStore';
import ca from '../../messages/ca.json';
import es from '../../messages/es.json';
import en from '../../messages/en.json';

const MESSAGES = { ca, es, en };

// This app has no locale-prefixed routing (URLs are /AAPL, not /ca/AAPL) —
// the active language lives entirely in the useAppStore Zustand store, set
// via the header's language dropdown. Switching it re-renders this provider
// with the new messages, which instantly updates every useTranslations() call
// in the tree below.
export default function IntlProvider({ children }: { children: React.ReactNode }) {
  const { language } = useAppStore();

  return (
    <NextIntlClientProvider locale={language} messages={MESSAGES[language]} timeZone="Europe/Madrid">
      {children}
    </NextIntlClientProvider>
  );
}
