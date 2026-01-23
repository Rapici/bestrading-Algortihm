# AITrading

![Homepage](screen/homepage.png)

![Chart view](screen/chart.png)

![Indicators panel](screen/indicators.png)

AITrading is an AI-assisted technical analysis web application built with Next.js and TypeScript. It provides interactive candlestick charts, technical indicators, automatic support/resistance detection, pattern recognition, and concise trading summaries.

- Live quote polling and quick quotes endpoint
- Charting with TradingView Lightweight Charts
- Technical indicators: EMA, SMA, RSI, MACD
- Support & resistance detection, trend lines, and pattern detection

---

## Project structure

- `src/app` — Next.js App Router pages and API routes
  - `api/market` — server route that fetches chart data from Yahoo Finance, computes indicators and returns analysis
  - `api/quote` — lightweight quote endpoint for live price and percent
  - `[symbol]` — symbol detail page with chart and realtime info
- `src/components` — React components (chart, header/footer, search, panels)
- `src/lib` — utility helpers
- `src/types` — TypeScript types for charts and analysis

## Services and libraries used

- TradingView Lightweight Charts (`lightweight-charts`) — chart rendering
- Yahoo Finance chart API (`query1.finance.yahoo.com`) — market data source
- Next.js (App Router) + TypeScript — application framework
- Tailwind CSS — styling
- Zustand — lightweight state
- Framer Motion, Lucide icons — UI/animations

## Prerequisites

- Node.js 18+ and npm (or pnpm/yarn)
- Internet access (to query Yahoo Finance endpoints)

Optional (if you enable AI features):
- OpenAI API key (set in `.env`) — only required if you connect the optional backend AI analysis

## Environment

Copy the example env and fill secrets if needed:

```bash
cp .env.example .env
# edit .env to add any keys (e.g. OPENAI_API_KEY)
```

## Install and run (development)

```bash
cd trading-analysis-app
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. API routes are available under `/api` (e.g. `/api/quote?symbol=AAPL`).

## Build and start (production)

```bash
npm run build
npm start
```

## Notes about the `market` API and data reliability

- The app fetches historical chart data from Yahoo Finance and computes indicators on the server.
- Yahoo responses may omit some fields for certain symbols; the code uses defensive fallbacks for missing numeric fields and aligns indicator arrays to candle timestamps to avoid runtime errors.
- If you encounter `No data available for this symbol`, try a different range or symbol (some OTC or very new tickers may not have chart data).

## Disclaimer

The information provided by AITrading is for educational and informational purposes only and does not constitute financial, investment, tax, or legal advice. The site may provide incorrect, incomplete, or outdated information. By using this project or relying on its output, you acknowledge that you do so at your own risk. The author and contributors assume no responsibility for any trading decisions, financial losses, or damages that may result from using this software. Always perform your own research and consult a licensed professional before making financial decisions.

---