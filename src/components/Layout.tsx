'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  TrendingUp,
  Menu,
  X,
  Github,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function Header() {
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
                  AITrading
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
            <a
              href="https://github.com/ErTasselli"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 text-tv-text-secondary hover:text-tv-text-primary transition-colors"
            >
              <Github className="w-5 h-5" />
            </a>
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

          <div className="flex items-center gap-3">
            <a
              href="https://github.com/ErTasselli"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 text-tv-text-muted hover:text-tv-text-primary transition-colors"
            >
              <Github className="w-5 h-5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
