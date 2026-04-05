# Nansen Alpha Agent

AI-powered smart money intelligence for cross-chain alpha discovery.

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)
![Nansen%20CLI](https://img.shields.io/badge/Nansen%20CLI-Integrated-black)
![AI-Powered](https://img.shields.io/badge/AI-Powered-green)
![Tests](https://img.shields.io/badge/Tests-112%20passing-brightgreen)
![Nansen%20Endpoints](https://img.shields.io/badge/Nansen%20Endpoints-15%2B-orange)
![Chains](https://img.shields.io/badge/Chains-8-purple)

## What It Does

- Scans eight supported chains for smart money netflow, DEX trade activity, and token momentum in one terminal dashboard.
- Detects cross-chain convergence, then ranks tokens when the same asset is being accumulated by smart money across multiple ecosystems at once.
- Generates an AI trade thesis for the best signals and tracks post-signal performance over time to measure whether the pipeline is actually useful.

## Screenshot

![Screenshot](./screenshot.png)

## Quick Start

```bash
npm install
export NANSEN_MOCK=true
npm run mock
```

For live data, set `NANSEN_API_KEY` and `OPENROUTER_API_KEY`, then run `npm run dev`.

## Architecture

```text
Nansen Scanner
  research smart-money netflow
  research smart-money dex-trades
  research token screener
        |
        v
Cross-Chain Convergence Engine
  aggregate token activity by symbol
  score chain count, netflow, and buyer breadth
        |
        v
AI Thesis Layer
  OpenRouter chat completion
  conviction, catalysts, risks, time horizon
        |
        v
Signal Engine
  composite ranking
  STRONG_BUY / BUY / WATCH classification
        |
        v
Performance Tracker
  research token info
  hit rate, avg return, pending vs resolved
```

## Nansen API Usage

| Nansen CLI endpoint | Purpose |
| --- | --- |
| `research smart-money netflow` x8 chains | Primary accumulation signal, smart money inflow/outflow per chain. |
| `research smart-money dex-trades` x8 chains | Confirms whether inflows are backed by executed DEX trades. |
| `research smart-money holdings` | Position sizes for top smart money wallets. |
| `research smart-money perp-trades` | Perpetual futures positioning by smart money. |
| `research smart-money dcas` | Dollar-cost averaging patterns. |
| `research token screener` x8 chains | Top tokens by 24h volume/momentum per chain. |
| `research token info` | Price data for signal tracking and accuracy checks. |
| `research token flows` | Detailed token flow intelligence. |
| `research token holders` | Holder distribution analysis. |
| `research token who-bought-sold` | Buy/sell analysis for specific tokens. |
| `research token indicators` | Technical indicators for token analysis. |
| `research profiler labels` | Wallet classification (Fund, Whale, Smart Trader). |
| `research profiler pnl-summary` | Wallet profitability analysis. |
| `research profiler balance` | Wallet balance breakdown. |
| `trade quote` | Price impact estimation for potential trades. |
| `account` | Credits consumed tracking for the performance dashboard. |

Each scan cycle makes 24+ API calls across 8 chains (3 endpoints per chain).

## Mock Mode

Judges can run the full dashboard without a Nansen API key or OpenRouter key:

```bash
npm run mock
```

That script sets `NANSEN_MOCK=true`, swaps the Nansen CLI calls for local mock responses, and uses the built-in mock thesis generator instead of the remote AI path.

## AI Integration

The AI layer is model-agnostic through OpenRouter. Set `OPENROUTER_API_KEY` to enable remote analysis, and optionally set `AI_MODEL` to override the default `anthropic/claude-sonnet-4`.

The app sends structured cross-chain convergence context plus recent raw scan snippets into the model, then expects JSON back with a thesis, conviction score, catalysts, risks, and a time horizon.

## Testing

The package is wired for Vitest:

```bash
npm test
npm run test:watch
npm run test:coverage
```

## Demo

For a hands-free screen recording on macOS:

```bash
./demo.sh
```

You can also run the same workflow through the package script:

```bash
npm run demo
```

The script opens Terminal, starts the app in mock mode, pauses on each dashboard stage, and exits with `Ctrl-C` at the end.

## Novel Features

- Cross-chain convergence detection, the agent only escalates tokens that appear on multiple chains with meaningful smart money participation.
- AI trade theses, every ranked signal gets a compact narrative with conviction, catalysts, and explicit risks instead of raw flow data alone.
- Accuracy tracking over time, signals are written to history and re-checked later so win rate and average returns can be shown in the terminal.

## Tech Stack

- TypeScript
- Node.js
- Ink
- React 18
- Commander
- Nansen CLI
- OpenRouter via the OpenAI SDK
- Vitest

## License

MIT
