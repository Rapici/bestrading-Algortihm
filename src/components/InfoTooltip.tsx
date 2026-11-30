'use client';

import React from 'react';
import { HelpCircle } from 'lucide-react';

export default function InfoTooltip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex items-center" onClick={(e) => e.stopPropagation()}>
      <HelpCircle className="w-3.5 h-3.5 text-tv-text-muted hover:text-tv-text-primary transition-colors" />
      <span
        className="pointer-events-none absolute left-1/2 bottom-full z-50 mb-2 w-56 -translate-x-1/2 rounded-lg border border-tv-border bg-tv-bg-primary p-2 text-xs normal-case font-normal text-tv-text-primary opacity-0 shadow-xl transition-opacity group-hover:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}
