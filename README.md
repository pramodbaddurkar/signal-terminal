# SIGNAL Investment Intelligence V3

A local Next.js, React and TypeScript research terminal for US equities across sectors. The default workspace uses a fixed synthetic snapshot so every research workflow can be explored without an account or an API key.

## Start locally

Prerequisites are Node.js 20.9 or newer and npm. From this project folder:

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use **Ctrl+K** or **⌘K** to find a company. The production commands are `npm run build` and `npm start`.

## Connect actual data

1. Obtain an [Alpha Vantage API key](https://www.alphavantage.co/support/).
2. Copy `.env.example` to `.env.local`, set `ALPHA_VANTAGE_API_KEY`, and restart the app.
3. Open **Data settings** and choose **Alpha Vantage**.

The key stays server-side. A standard key covers up to 25 requests per day. Each uncached symbol or dataset uses a separate request. Filter a watchlist or sector before loading prices if you are using a limited key. A same-day close appears once it is published by the provider and the cache refreshes. This version does not request intraday, 15-minute delayed, or streaming prices. The adapter uses [Alpha Vantage’s documented endpoints](https://www.alphavantage.co/documentation/) for compact daily price history, news, and annual and quarterly income, balance-sheet and cash-flow statements. Provider mode uses end-of-day, unadjusted closes in USD. Splits can affect price and risk calculations. Available dates, tickers and endpoints depend on entitlements and request limits. Sector and watchlist tables load prices on demand to control quota use. Provider headlines are filtered in the client using publisher-feed ticker tags when a sector is selected.

Market data displays the represented session, fiscal period or publication date. Server caching is in memory for 60 minutes for prices and statements and 10 minutes for news. Retry uses the provider after a failed request. Missing and limited data surface as empty cells or an error state. No provider key is needed for Demo mode, whose synthetic values never substitute for provider responses. Tables in provider mode compare price moves, while demo mode also includes sample valuation multiples, revenues and thematic index charts.

## Research workflows

| Workspace | What you can do |
| --- | --- |
| Market Overview | Switch chart ticker and time window, inspect daily points, read the feed and drill into coverage. |
| Sector Research | Filter any of ten coverage themes, sort peers, and compare the featured synthetic AI and AdTech baskets. |
| Companies | Open a symbol URL such as `/company/NVDA`, review price history and peers, switch annual and quarterly statement views, and browse headlines. |
| Watchlist | Add or remove companies and retain the list in the same browser. |
| Valuation Lab | Edit seven assumptions, apply bear/base/bull presets, inspect cash flows and compare discount-rate / terminal-growth sensitivities. |
| Portfolio & Risk | Enter long holdings, load aligned closing prices, view portfolio weights, unrealized P/L, volatility and drawdown. |

DCF values are hypothetical and symbol-independent until you enter your own assumptions. The model discounts unlevered cash flows and a Gordon-growth terminal value, then subtracts net debt. Portfolio history holds current shares constant over up to 64 common sessions. It excludes deposits, trades, cash, dividends and fees. Volatility annualizes daily simple-return sample standard deviation using 252 sessions. Drawdown is the worst peak-to-trough percentage over the displayed history.

Watchlists, holdings and source preference live in browser storage. This rebuild uses the V3 archive for coverage and workflow reference. It does not import the old SQLite database or recreate the options, journal and alert modules. The curated universe covers 28 companies across ten themes, including cybersecurity, financials, energy, healthcare, industrials and consumer. No authentication, shared server storage or brokerage integration is included.

## Project layout

- `app/` contains the Next.js routes, theme and server data endpoint.
- `components/` contains the terminal shell, charts, research and workbench screens.
- `lib/data.ts` defines the provider contract and normalized records.
- `lib/alpha.ts` maps upstream responses and handles missing or limited data.
- `lib/demo.ts` contains deterministic synthetic fixtures.
- `lib/models.ts` contains the valuation and risk calculations.

## Verify

```sh
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

For an existing Chrome installation, set `SIGNAL_CHROME_PATH` to the Chrome executable and skip the Playwright browser download. Browser tests launch a local test server on port 3100. The provider failure scenario is intercepted in the browser test to run without credentials.
