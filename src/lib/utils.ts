import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number, decimals: number = 2): string {
  return price.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPercentage(value: number): string {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calculatePercentageChange(open: number, close: number): number {
  return ((close - open) / open) * 100;
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

export function getSignalColor(type: 'buy' | 'sell' | 'hold' | 'warning'): string {
  switch (type) {
    case 'buy':
      return 'text-tv-accent-green';
    case 'sell':
      return 'text-tv-accent-red';
    case 'warning':
      return 'text-tv-accent-orange';
    default:
      return 'text-tv-text-secondary';
  }
}

export function getBiasColor(bias: 'bullish' | 'bearish' | 'neutral'): string {
  switch (bias) {
    case 'bullish':
      return 'text-tv-accent-green';
    case 'bearish':
      return 'text-tv-accent-red';
    default:
      return 'text-tv-text-secondary';
  }
}

export function getStrengthBadge(strength: 'weak' | 'moderate' | 'strong'): string {
  switch (strength) {
    case 'strong':
      return 'bg-tv-accent-green/20 text-tv-accent-green';
    case 'moderate':
      return 'bg-tv-accent-orange/20 text-tv-accent-orange';
    default:
      return 'bg-tv-text-secondary/20 text-tv-text-secondary';
  }
}
