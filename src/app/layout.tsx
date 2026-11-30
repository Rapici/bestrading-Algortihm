import type { Metadata } from 'next'
import './globals.css'
import IntlProvider from '@/components/IntlProvider'

export const metadata: Metadata = {
  title: 'ChartVision AI - Technical Analysis Trading',
  description: 'AI-powered technical analysis from TradingView screenshots. Automatically detect support/resistance, trendlines, patterns, and more.',
  keywords: ['trading', 'technical analysis', 'TradingView', 'charts', 'AI', 'support resistance', 'patterns'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-tv-bg-primary">
        <IntlProvider>{children}</IntlProvider>
      </body>
    </html>
  )
}
