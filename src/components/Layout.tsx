'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import {
  BarChart3,
  TrendingUp,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore, LanguageCode } from '@/store/useAppStore';

const LANGUAGES: { code: LanguageCode; name: string; flag: React.ReactNode }[] = [
  {
    code: 'ca',
    name: 'Català',
    flag: <FlagCatalonia className="w-5 h-4 rounded-sm" />,
  },
  { code: 'es', name: 'Español', flag: <span className="text-base leading-none">🇪🇸</span> },
  { code: 'en', name: 'English', flag: <span className="text-base leading-none">🇬🇧</span> },
];

function FlagCatalonia({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 9 5" className={className} aria-hidden="true">
      <rect width="9" height="5" fill="#FCDD09" />
      <rect y="0.5556" width="9" height="0.5556" fill="#DA121A" />
      <rect y="1.6667" width="9" height="0.5556" fill="#DA121A" />
      <rect y="2.7778" width="9" height="0.5556" fill="#DA121A" />
      <rect y="3.8889" width="9" height="0.5556" fill="#DA121A" />
    </svg>
  );
}

function LanguageDropdown() {
  const [open, setOpen] = React.useState(false);
  const { language, setLanguage } = useAppStore();
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const current = LANGUAGES.find((lang) => lang.code === language) ?? LANGUAGES[0];

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm text-tv-text-secondary hover:text-tv-text-primary hover:bg-tv-bg-tertiary transition-colors"
      >
        {current.flag}
        <span>{current.name}</span>
        <ChevronDown className="w-4 h-4" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-40 rounded-lg border border-tv-border bg-tv-bg-secondary shadow-lg overflow-hidden z-50">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => {
                setLanguage(lang.code);
                setOpen(false);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-tv-text-secondary hover:text-tv-text-primary hover:bg-tv-bg-tertiary transition-colors"
            >
              {lang.flag}
              <span>{lang.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Header() {
  const t = useTranslations();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-50 bg-tv-bg-secondary/95 backdrop-blur-sm border-b border-tv-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <a href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-tv-accent-blue to-tv-accent-purple flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-tv-text-primary">
                  {t('header.title')}
                </h1>
                <p className="text-[10px] text-tv-text-muted -mt-0.5">
                  AI-Powered Technical Analysis
                </p>
              </div>
            </a>
          </div>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6">
            {/* Navigation links removed per request */}
          </nav>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-3">
            <LanguageDropdown />
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-tv-text-secondary hover:text-tv-text-primary"
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="md:hidden bg-tv-bg-secondary border-t border-tv-border"
        >
          <nav className="px-4 py-4 space-y-2">
            {/* Mobile nav links removed per request */}
          </nav>
        </motion.div>
      )}
    </header>
  );
}

function NavLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className="flex items-center gap-2 text-sm text-tv-text-secondary hover:text-tv-text-primary transition-colors"
    >
      {icon}
      {children}
    </a>
  );
}

function MobileNavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className="block px-4 py-2 rounded-lg text-tv-text-secondary hover:text-tv-text-primary hover:bg-tv-bg-tertiary transition-colors"
    >
      {children}
    </a>
  );
}

export function Footer() {
  return (
    <footer className="bg-tv-bg-secondary border-t border-tv-border mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-tv-accent-blue to-tv-accent-purple flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm text-tv-text-secondary">
              AITrading © {new Date().getFullYear()}
            </span>
          </div>

          <div className="flex items-center gap-6 text-sm text-tv-text-muted">
            {/* Footer links removed per request */}
          </div>
        </div>
      </div>
    </footer>
  );
}
