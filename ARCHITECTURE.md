# Architecture: nansen-alpha-agent

## System Overview

An autonomous AI-powered smart money intelligence agent that scans 8 blockchains via Nansen CLI, detects coordinated wallet syndicates, cross-references against Polymarket prediction markets, and generates actionable trade theses with accuracy tracking.

```
                         nansen-alpha-agent
 ┌─────────────────────────────────────────────────────────┐
 │                                                         │
 │   EXTERNAL DATA SOURCES          INTELLIGENCE ENGINE    │
 │                                                         │
 │   ┌─────────────┐    ┌────┐    ┌──────────────────┐     │
 │   │ Nansen CLI  │───>│    │───>│ Multi-Chain      │     │
 │   │ (16 endpts) │    │ C  │    │ Scanner          │     │
 │   └─────────────┘    │ A  │    └────────┬─────────┘     │
 │                      │ C  │             │               │
 │   ┌─────────────┐    │ H  │    ┌────────▼─────────┐     │
 │   │ Polymarket  │───>│ E  │───>│ Convergence      │     │
 │   │ (Gamma API) │    │    │    │ Detector         │     │
 │   └─────────────┘    └────┘    └────────┬─────────┘     │
 │                                         │               │
 │   ┌─────────────┐             ┌─────────▼─────────-┐    │
 │   │ OpenRouter  │<────────────│ Signal Engine      │    │
 │   │ (LLM API)   │────────────>│ (composite scorer) │    │
 │   └─────────────┘             └─────────┬────────-─┘    │
 │                                         │               │
 │              PRESENTATION LAYER         │               │
 │   ┌──────────┬──────────┬──────────┐    │               │
 │   │ TUI      │ Web      │ Telegram │<───┘               │
 │   │ (Ink 5)  │ (Next.js)│ Bot      │                    │
 │   └──────────┴──────────┴──────────┘                    │
 │                                                         │
 └─────────────────────────────────────────────────────────┘
```

## Data Flow Pipeline

The system operates as a 5-layer intelligence pipeline. Each layer enriches the output of the previous one.

```
Layer 1          Layer 2           Layer 3          Layer 4          Layer 5
DISCOVERY        DETECTION         ANALYSIS         REASONING        DELIVERY
                                                                    
Nansen CLI  ──>  Convergence  ──>  Syndicate   ──>  AI Analyst  ──>  TUI
(8 chains)       Detector          Detection        (OpenRouter)     Web Dashboard
                                                                     Telegram Bot
Polymarket  ──>  Divergence   ──>  Signal      ──>  Accuracy    ──>  JSON Signals
(Gamma API)      Calculator        Engine           Tracker          Data Store
```

### Layer 1: Discovery

Multi-chain scanner fetches smart money activity from Nansen CLI across 8 blockchains in parallel batches of 4.

```
scanner.ts
  │
  ├── fetchNetflow(chain, limit)        // net token flows by smart money
  ├── fetchDexTrades(chain, limit)      // recent DEX transactions
  └── fetchTokenScreener(chain, period) // top tokens by smart money activity
  
  Chains: ethereum, solana, base, arbitrum, optimism, polygon, bnb, avalanche
  Batch size: 4 concurrent chains
  Output: ChainScanResult[] (raw netflow + DEX trades + screener per chain)
```

### Layer 2: Detection

Two parallel detection engines process the raw data.

```
convergence.ts                          syndicate.ts
  │                                       │
  ├── Cross-chain accumulation            ├── Temporal clustering
  │   detection: same token being         │   (wallets buying same token
  │   bought on 2+ chains                 │   within configurable window)
  │                                       │
  ├── Scoring: chain count,               ├── Coordination scoring:
  │   netflow magnitude,                  │   timing tightness, value
  │   buyer diversity                     │   alignment, label diversity
  │                                       │
  └── Classification:                     └── Controller detection:
      EXTREME > HIGH > MODERATE > LOW         which wallet moves first
      
Output: ConvergenceSignal[]              Output: SyndicateReport
  - convergenceScore (0-100)               - syndicates[]
  - chains involved                          - coordination_score (0-100)
  - netflowUsd, buyVolumeUsd                - controller wallet
  - smartMoneyBuyers count                   - wallets[], chains[]
                                             - total_value_usd
```

### Layer 3: Analysis

The Polymarket divergence engine and signal engine combine all detection outputs.

```
polymarket.ts                           signal-engine.ts
  │                                       │
  ├── Fetch Polymarket odds               ├── Merge convergence + AI analysis
  │   via Gamma API (public,              │
  │   no auth required)                   ├── Composite score:
  │                                       │   60% convergence + 40% AI conviction
  ├── Match markets to tokens             │
  │   by keyword patterns                 ├── Classification:
  │   (16 token mappings)                 │   STRONG_BUY > BUY > WATCH > WEAK
  │                                       │
  └── Calculate divergence:               └── Output: AlphaSignal
      SM sentiment vs crowd odds              - compositeScore
      Output: DivergenceResult[]              - thesis, risks, catalysts
        - smartMoneyBullish%                  - timeHorizon
        - polymarketBullish%                  - historicalPattern
        - divergenceScore
        - direction (SM_BULLISH / SM_BEARISH / ALIGNED)
```

### Layer 4: Reasoning

AI Analyzer generates human-readable trade theses from quantitative signals.

```
ai-analyzer.ts
  │
  ├── Provider: OpenRouter (openai-compatible SDK)
  │   Model: google/gemini-2.0-flash-exp (configurable)
  │   Fallback: any model via OPENROUTER_API_KEY
  │
  ├── Input: ConvergenceSignal + ChainScanResult[]
  │
  ├── System prompt: "Senior crypto analyst" persona
  │   with structured JSON output requirements
  │
  └── Output: AIAnalysis
        - thesis (2-3 sentence trade rationale)
        - conviction (0-100)
        - risks[] and catalysts[]
        - timeHorizon ("24h" / "1-2 weeks" / etc.)
        - historicalPattern
```

### Layer 5: Delivery

Three presentation interfaces serve different user needs.

```
TUI (src/app.tsx)                    Web (web/)                    Telegram (telegram.ts)
  │                                    │                              │
  ├── 6-pane terminal UI               ├── Next.js 16 App Router     ├── Commands:
  │   built with Ink 5 + React         │                              │   /start
  │                                    ├── Pages:                     │   /subscribe
  ├── Panes:                           │   / (dashboard)              │   /status
  │   1. Multi-Chain Netflow           │   /syndicates (graph)        │   /scan
  │   2. Syndicate Detection           │   /accuracy (tracking)       │
  │   3. Convergence Signals           │                              ├── Alert types:
  │   4. SM vs Polymarket              ├── Components:                │   syndicate
  │   5. AI Trade Thesis               │   NetflowHeatmap             │   divergence
  │   6. Performance Stats             │   SyndicatePanel             │   convergence
  │                                    │   DivergenceBoard            │
  └── Live refresh with                │   IntelligenceFeed           └── MarkdownV2
      telemetry counter                │                                  formatting
                                       └── Dark trading terminal
                                           theme with grid layout
```

## Module Dependency Graph

```
                    nansen.ts (Nansen CLI wrapper)
                        │
              ┌─────────┼─────────────┐
              │         │             │
          scanner.ts    │      syndicate-scanner.ts
              │         │             │
              │         │       syndicate.ts
              │         │             │
        convergence.ts  │             │
              │         │             │
              ├─────────┤             │
              │         │             │
         signal-engine.ts    polymarket.ts
              │                  │
         ai-analyzer.ts         │
              │                  │
              └──────┬───────────┘
                     │
              ┌──────┼──────┐
              │      │      │
           app.tsx  web/  telegram.ts
              
   ───── Supporting modules ─────
              
   cache.ts         TTL cache (60s) for Nansen CLI deduplication
   telemetry.ts     API call tracking (endpoint, latency, cache status)
   tracker.ts       Signal persistence + price follow-up
   accuracy.ts      Historical accuracy calculation
   mock.ts          Full mock data for all modules (NANSEN_MOCK=true)
```

## File Structure

```
nansen-alpha-agent/
├── src/
│   ├── index.tsx                 # Entry point, CLI arg parsing
│   ├── app.tsx                   # 6-pane TUI layout (Ink 5)
│   ├── components/
│   │   ├── FlowPane.tsx          # Multi-chain netflow display
│   │   ├── SyndicatePane.tsx     # Syndicate detection results
│   │   ├── SignalPane.tsx        # Ranked convergence signals
│   │   ├── DivergencePane.tsx    # SM vs Polymarket divergence
│   │   ├── AIPane.tsx            # AI trade thesis display
│   │   └── StatsPane.tsx         # Performance metrics
│   └── lib/
│       ├── nansen.ts             # Nansen CLI wrapper (execFile, cache, mock)
│       ├── scanner.ts            # Multi-chain parallel scanner
│       ├── convergence.ts        # Cross-chain accumulation detector
│       ├── syndicate.ts          # Temporal clustering algorithm
│       ├── syndicate-scanner.ts  # Orchestrator: chains -> trades -> syndicates
│       ├── polymarket.ts         # Gamma API client + divergence calc
│       ├── ai-analyzer.ts        # OpenRouter LLM trade thesis generator
│       ├── signal-engine.ts      # Composite signal scorer
│       ├── telegram.ts           # Telegram bot (alerts + commands)
│       ├── tracker.ts            # Signal persistence + price tracking
│       ├── accuracy.ts           # Historical accuracy computation
│       ├── telemetry.ts          # API call instrumentation
│       ├── cache.ts              # TTL cache implementation
│       └── mock.ts               # Full mock dataset for all modules
├── web/                          # Next.js 16 web dashboard
│   ├── app/
│   │   ├── page.tsx              # Main dashboard (4 panels + stats)
│   │   ├── syndicates/page.tsx   # Syndicate graph visualization
│   │   ├── accuracy/page.tsx     # Signal accuracy tracking
│   │   └── layout.tsx            # Dark theme shell + navigation
│   ├── components/
│   │   ├── NetflowHeatmap.tsx    # Chain x token heatmap
│   │   ├── SyndicatePanel.tsx    # Syndicate cards with scores
│   │   ├── DivergenceBoard.tsx   # SM vs crowd comparison
│   │   └── IntelligenceFeed.tsx  # AI thesis feed
│   └── lib/
│       └── api.ts                # Mock data provider for SSR
├── data/                         # Persisted signal history (JSON)
├── demo.sh                       # AppleScript auto-demo for recording
├── vitest.config.ts              # Test configuration
└── package.json                  # Scripts: dev, mock, test, build
```

## Key Design Decisions

### 1. Nansen CLI via execFile (not shell)

```typescript
// Security: execFile prevents shell injection
execFile('nansen', ['research', 'smart-money', 'netflow', '--chain', chain, '--json'], ...)
// NOT: execSync(`nansen research smart-money netflow --chain ${chain} --json`)
```

All Nansen CLI interactions go through `execFile` with explicit argument arrays. No string interpolation into shell commands.

### 2. TTL Cache for API Deduplication

```
Request ──> cache.get(key) ──> HIT? ──> return cached
                                │
                               MISS
                                │
                          execFile(nansen)
                                │
                          cache.set(key, result, 60s)
```

60-second TTL prevents redundant Nansen CLI calls across the scan-detect-analyze pipeline. Cache hits are recorded in telemetry as status: "CACHE".

### 3. Mock Mode (NANSEN_MOCK=true)

Every module checks `process.env.NANSEN_MOCK` and returns realistic pre-built data when true. This enables:
- Judges running without a Nansen API key
- Fast test execution (210 tests in <2s)
- Demo recordings without rate limit concerns
- CI/CD pipelines

### 4. OpenRouter for Model Flexibility

```typescript
const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});
```

Any LLM provider accessible through OpenRouter. Default model is configurable. The AI analyzer is the only module that calls an LLM; all other modules are deterministic.

### 5. Composite Signal Scoring

```
compositeScore = convergenceScore * 0.6 + aiConviction * 0.4

Classification:
  >= 80  STRONG_BUY
  >= 60  BUY
  >= 40  WATCH
  <  40  WEAK
```

Quantitative on-chain data (convergence) is weighted higher than AI opinion. The AI adds interpretability, not authority.

### 6. Syndicate Detection Algorithm

```
Input: WalletTrade[] (all DEX trades across chains)

1. Group trades by token_symbol
2. For each token group:
   a. Sort by timestamp
   b. Sliding window (default: 30 minutes)
   c. Find clusters of 3+ unique wallets within window
   d. Score coordination:
      - Timing tightness (closer = higher score)
      - Value alignment (similar sizes = higher)
      - Label diversity (Fund + Smart Trader + Whale = higher)
      - Cross-chain presence (more chains = higher)
   e. Identify controller (earliest trade in cluster)
3. Filter: coordination_score >= 40
4. Output: Syndicate[] sorted by score descending
```

## External Dependencies

| Dependency | Purpose | Auth |
|-----------|---------|------|
| Nansen CLI (v1.23.0) | Smart money on-chain data | `NANSEN_API_KEY` |
| Polymarket Gamma API | Prediction market odds | None (public) |
| OpenRouter | LLM inference for trade theses | `OPENROUTER_API_KEY` |
| Telegram Bot API | Alert delivery | `TELEGRAM_BOT_TOKEN` |

## Test Coverage

```
13 test files, 210 tests

  scanner.test.ts        # Multi-chain scanning
  convergence.test.ts    # Cross-chain detection
  syndicate.test.ts      # Temporal clustering (25 tests)
  polymarket.test.ts     # Gamma API + divergence (33 tests)
  signal-engine.test.ts  # Composite scoring
  ai-analyzer.test.ts    # LLM integration
  telegram.test.ts       # Bot commands (17 tests)
  accuracy.test.ts       # Accuracy computation (23 tests)
  tracker.test.ts        # Signal persistence
  nansen.test.ts         # CLI wrapper + cache
  telemetry.test.ts      # Instrumentation
  cache.test.ts          # TTL cache
  mock.test.ts           # Mock data integrity
```

## Environment Variables

```bash
NANSEN_API_KEY=        # Nansen CLI authentication
NANSEN_MOCK=true       # Enable mock mode (no API calls)
OPENROUTER_API_KEY=    # LLM provider (via OpenRouter)
TELEGRAM_BOT_TOKEN=    # Telegram bot for alerts
```
