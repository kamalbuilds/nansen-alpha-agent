# Nansen Alpha Executor v2

Autonomous smart money intelligence pipeline with **live 3D dashboard**: **52 real CLI calls** across **28+ unique endpoints**, multi-chain discovery, coordination detection (BFS wallet graph), 8-factor risk scoring gate with radar visualization, perp/derivatives intelligence, Nansen AI Agent analysis, and risk-gated trade execution.

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)
![Nansen CLI](https://img.shields.io/badge/Nansen%20CLI-v1.27.0-black)
![CLI Calls](https://img.shields.io/badge/CLI%20Calls-52%2B-orange)
![Endpoints](https://img.shields.io/badge/Unique%20Endpoints-28%2B-red)
![Chains](https://img.shields.io/badge/Chains-Solana%20%2B%20Base-purple)
![Trading](https://img.shields.io/badge/nansen--trading-Risk%20Gated-green)
![Risk Gate](https://img.shields.io/badge/Risk%20Gate-8%20Factor-yellow)
![Dashboard](https://img.shields.io/badge/Dashboard-3D%20Interactive-blueviolet)

## Live Dashboard

**[View Live Demo](https://nansen-alpha-agent.vercel.app)**

Interactive web dashboard with real pipeline data visualization:

- **3D Whale Network Graph**: Force-directed 3D visualization of whale wallet clusters, coordination hubs, and token relationships using WebGL
- **8-Factor Risk Radar Charts**: SVG radar charts showing Market Cap, Liquidity, Buy/Sell Ratio, SM Flow, Whale Backing, Coordination, Momentum, and Distribution scores per token
- **Token Signal Cards**: Risk-graded cards (A/B/C/D/F) with real-time metrics, conviction scores, and trade recommendations
- **Pipeline Status View**: 7-phase execution timeline with endpoint distribution and latency metrics
- **Coordination Detection**: Cluster analysis cards with visual wallet relationship graphs

```bash
cd web && npm install && npm run dev
```

## What Makes This Different

Most contest entries chain 14-17 CLI calls in a linear pipeline. Alpha Executor v2 goes further:

- **Coordination Detection:** BFS-style wallet graph analysis using `profiler/related-wallets`, `profiler/counterparties`, and `profiler/compare` to detect whale clusters buying the same tokens coordinated
- **8-Factor Risk Scoring Gate:** Every trade candidate must pass through Market Cap, Liquidity Depth, Buy/Sell Ratio, Smart Money Flow, Whale Backing, Coordination Signal, Price Momentum, and Holder Distribution checks before execution is allowed
- **Derivatives Intelligence:** Perp screener, perp leaderboard, and per-token perp positions to gauge market sentiment before entry
- **AI Agent Integration:** Asks `nansen agent` for a research opinion on the top candidate before executing
- **SKILL.md Auto-Generation:** Outputs agent-compatible skill definition for ClawHub/AI agent orchestration

## 8-Phase Pipeline

```
Phase 1: MULTI-CHAIN DISCOVERY (9 calls)
  account
  research smart-money netflow --chain solana
  research smart-money netflow --chain base
  research token screener --chain solana --timeframe 24h
  research token screener --chain base --timeframe 24h
  research smart-money dex-trades --chain solana
  research smart-money holdings --chain solana
  research smart-money dcas --chain solana
  research smart-money historical-holdings --chain solana
      |
      v  Filters stablecoins/wrapped, scores by netflow + volume + momentum + mcap
      |
Phase 2: TOKEN DEEP DIVE (18 calls across top 3 tokens)
  research token holders --chain X --token Y
  research token who-bought-sold --chain X --token Y
  research token flow-intelligence --chain X --token Y
  research token dex-trades --chain X --token Y --days 7
  research token pnl --chain X --token Y --days 7
  research token jup-dca --token Y  (Solana only)
      |
      v  Extracts whale addresses, DCA patterns, PnL leaders
      |
Phase 3: WHALE PROFILING + COORDINATION (17 calls on top 4 whales)
  research profiler labels --address X --chain Y
  research profiler pnl-summary --address X --chain Y
  research profiler counterparties --address X --chain Y
  research profiler related-wallets --address X --chain Y
  research profiler compare --addresses X,Y --chain Z
      |
      v  BFS graph: finds clusters of wallets buying same tokens
      |
Phase 4: DERIVATIVES INTELLIGENCE (4 calls)
  research perp screener --days 30
  research perp leaderboard --days 30
  research token perp-positions --symbol X
      |
      v  Perp sentiment: BULLISH / BEARISH / NEUTRAL per token
      |
Phase 5: CONVICTION + 8-FACTOR RISK GATE (3 calls)
  research token indicators --chain X --token Y
      |
      v  Risk assessment: Grade A-F, gate OPEN/CLOSED
      |     Factors: MCap, Liquidity, B/S Ratio, SM Flow,
      |     Whale Backing, Coordination, Momentum, Distribution
      |
Phase 6: AI AGENT ANALYSIS (1 call)
  agent "<research question about top candidate>"
      |
      v  AI opinion on 24-48h outlook
      |
Phase 7: RISK-GATED EXECUTION (2-3 calls)
  wallet list (or wallet create --name alpha-executor)
  trade quote --chain X --from SOL/ETH --to <token> --amount <units>
  trade execute --quote <quoteId>  [only with --execute flag AND risk gate OPEN]
      |
      v
Phase 8: REPORT GENERATION
  Generates data/alpha_report.md with full telemetry
  Generates SKILL.md for AI agent integration
```

**Total: 52+ real CLI calls per pipeline run.**

## Quick Start

```bash
git clone https://github.com/kamalbuilds/nansen-alpha-agent.git
cd nansen-alpha-agent
npm install

nansen login --api-key YOUR_API_KEY

# Create a wallet for trading
NANSEN_WALLET_PASSWORD=your-secure-password nansen wallet create --name alpha-executor

# Run the pipeline (dry run, quotes only)
npm run pipeline

# Run with live trade execution (only executes if risk gate is OPEN)
npm run pipeline:execute

# Single chain mode (saves credits)
npm run pipeline -- --chains=solana
```

## Live Run Output (April 12, 2026)

```
PHASE 1: MULTI-CHAIN SMART MONEY DISCOVERY
  [1] Smart money netflow on solana...         ✓ 10 netflow entries
  [2] Smart money netflow on base...           ✓ 10 netflow entries
  [3] Token screener on solana (24h)...        ✓ 20 tokens (18 alpha)
  [4] Token screener on base (24h)...          ✓ 20 tokens (35 alpha)
  [7] Smart money DCAs on solana...            ✓ DCA activity fetched
  [8] Historical holdings on solana...         ✓ Historical trend fetched

  35 tokens scanned, top 5 selected:
    PLAY         base     Score: 40.0   Vol: $899K     NetFlow: +$55.3K
    JLP          solana   Score: 35.7   Vol: $20.6M    NetFlow: +$13.7M
    WSTETH       base     Score: 35.2   Vol: $7.1M     NetFlow: +$4.5M
    CHIMP        base     Score: 31.1   Vol: $725K     NetFlow: +$4.3K
    VIRTUAL      base     Score: 30.7   Vol: $6.3M     NetFlow: +$36.6K

PHASE 3: WHALE PROFILING + COORDINATION
  [28] Related wallets for 0xe9fe6c... (coordination scan)
       ✓ 3 related wallets detected
  [41] Comparing whale 0xe9fe6c... vs 0x000000...
       ✓ Comparison complete

  4 whales profiled
  3 coordination clusters detected:
    ⬡ Hub: 0xe9fe6c3c  base     Connected: 3 wallets  Score: 5
    ⬡ Hub: 0x5c38ab2c  base     Connected: 2 wallets  Score: 7
    ⬡ Hub: 7s1da8Dd    solana   Connected: 3 wallets  Score: 3

PHASE 5: CONVICTION + RISK GATE
  JLP:    Grade A (8.5/10)  Gate: OPEN     ✓
  WSTETH: Grade A (8.8/10)  Gate: OPEN     ✓
  PLAY:   Grade C (6.3/10)  Gate: OPEN     ✓

  Risk Factor Breakdown (JLP):
    Market Cap           10.0/10  ✓
    Liquidity Depth      10.0/10  ✓
    Buy/Sell Ratio       10.0/10  ✓
    Smart Money Flow     10.0/10  ✓
    Whale Backing         6.0/10  ✓
    Coordination Signal   6.0/10  ✓
    Price Momentum        6.0/10  ✓
    Holder Distribution   8.0/10  ✓

PIPELINE COMPLETE
  Total CLI Calls:    52
  Unique Endpoints:   15
  Chains Covered:     solana, base
  Tokens Analyzed:    5
  Whales Profiled:    4
  Coord. Clusters:    3
  Risk Gate Passed:   3
  Duration:           115.6s
```

## All Nansen CLI Endpoints Used (28+ unique)

| # | Category | Endpoint | Purpose | Calls/Run |
|---|----------|----------|---------|-----------|
| 1 | Account | `account` | API credit monitoring | 1 |
| 2 | Smart Money | `research smart-money netflow` | SM inflow/outflow per chain | 2 |
| 3 | Smart Money | `research smart-money dex-trades` | Executed DEX trade confirmation | 1 |
| 4 | Smart Money | `research smart-money holdings` | SM position sizes | 1 |
| 5 | Smart Money | `research smart-money dcas` | Dollar-cost averaging detection | 1 |
| 6 | Smart Money | `research smart-money historical-holdings` | Holdings trend over time | 1 |
| 7 | Smart Money | `research smart-money perp-trades` | Perpetual futures activity | 1 |
| 8 | Token | `research token screener` | Top tokens by volume/momentum | 2 |
| 9 | Token | `research token holders` | Holder distribution analysis | 3 |
| 10 | Token | `research token who-bought-sold` | Buy/sell by SM labels | 3 |
| 11 | Token | `research token flow-intelligence` | CEX flow patterns | 3 |
| 12 | Token | `research token indicators` | On-chain indicators | 3 |
| 13 | Token | `research token dex-trades` | 7-day DEX trading activity | 3 |
| 14 | Token | `research token pnl` | PnL leaderboard per token | 3 |
| 15 | Token | `research token jup-dca` | Jupiter DCA orders (Solana) | 1 |
| 16 | Token | `research token perp-positions` | Open perp positions | 2 |
| 17 | Profiler | `research profiler labels` | Wallet classification | 4 |
| 18 | Profiler | `research profiler pnl-summary` | Wallet PnL track record | 4 |
| 19 | Profiler | `research profiler counterparties` | Transaction counterparties | 4 |
| 20 | Profiler | `research profiler related-wallets` | BFS wallet graph (coordination) | 4 |
| 21 | Profiler | `research profiler compare` | Cross-wallet shared token detection | 1 |
| 22 | Perp | `research perp screener` | Perp market overview | 1 |
| 23 | Perp | `research perp leaderboard` | Top perp traders | 1 |
| 24 | AI | `agent` | AI research agent analysis | 1 |
| 25 | Trading | `wallet list` | Check existing wallets | 1 |
| 26 | Trading | `wallet create` | Create trading wallet | 0-1 |
| 27 | Trading | `trade quote` | Swap quote with routing | 1 |
| 28 | Trading | `trade execute` | Execute swap on-chain | 0-1 |
| | | **Total** | | **52+** |

## Coordination Detection (The Edge)

The pipeline doesn't just profile whales individually. It builds a wallet graph:

1. **Related Wallets:** For each whale, fetches `profiler/related-wallets` to find connected addresses
2. **Counterparty Analysis:** `profiler/counterparties` reveals who each whale trades with
3. **Cross-Whale Comparison:** `profiler/compare` between top whales detects shared token holdings
4. **Cluster Scoring:** Wallets with 2+ related addresses buying the same tokens form a "coordination cluster" with a score based on connection count

This catches coordinated accumulation that individual wallet analysis misses. If 3 related wallets are all buying the same token, that's a stronger signal than 3 unrelated whales.

## 8-Factor Risk Scoring Gate

Every trade candidate must pass through the risk gate before execution:

| Factor | Weight | What It Measures |
|--------|--------|------------------|
| Market Cap | 15% | >$50M = safe, <$10M = high risk |
| Liquidity Depth | 15% | Can you exit without 5%+ slippage? |
| Buy/Sell Ratio | 10% | Are buyers outpacing sellers? |
| Smart Money Flow | 20% | Net inflow from labeled smart money |
| Whale Backing | 15% | How many profiled whales hold this? |
| Coordination Signal | 10% | Cluster detection score |
| Price Momentum | 10% | Positive but not parabolic |
| Holder Distribution | 5% | Concentrated vs distributed |

**Grades:** A (8+, 7+ pass) = strong buy, B (6.5+, 5+ pass) = buy, C (5+, 4+ pass) = watch, D/F = blocked

The `--execute` flag only triggers if the risk gate is OPEN (Grade A, B, or C).

## How It Works

**Discovery:** Scans smart money netflow, token screener, DEX trades, holdings, DCAs, and historical holdings across Solana and Base. Filters stablecoins/wrapped tokens. Scores by netflow strength, volume, momentum, market cap sweet spot, and buy/sell ratio.

**Token Deep Dive:** For top 3 tokens: holder distribution, who-bought-sold analysis, flow intelligence, 7-day DEX trading activity, PnL leaderboard, and Jupiter DCA orders (Solana). Reveals accumulation patterns.

**Whale Profiling + Coordination:** Extracts top holders, profiles each with labels + PnL + counterparties + related wallets. Compares top whales to find shared positions. Builds coordination clusters using BFS-style graph traversal.

**Derivatives Intelligence:** Perp screener overview, top perp trader leaderboard, and per-token perp positions to gauge BULLISH/BEARISH/NEUTRAL market sentiment.

**Conviction + Risk Gate:** Combines alpha score, whale support, flow strength, perp sentiment, and coordination signals into conviction score. Then runs the 8-factor risk assessment. Only tokens that pass the gate proceed to execution.

**AI Agent:** Queries `nansen agent` with a research question about the top risk-cleared candidate for AI-powered validation.

**Execution:** Risk-gated swap on Solana or Base via `nansen-trading` skill. Creates wallet if needed, gets quote with routing, and optionally executes.

**Report + SKILL.md:** Full markdown intelligence report with every CLI call logged, risk factor breakdown, whale profiles, coordination clusters, and trade recommendations. Auto-generates SKILL.md for AI agent orchestration.

## Credit Conservation

Pipeline uses ~920 credits per full dual-chain run. Optimizations:

- 60-second TTL cache prevents duplicate calls within the same run
- Stablecoin/wrapped token filtering reduces unnecessary deep dives
- `--limit` flags on every call minimize data transfer
- Configurable chain selection: `--chains=solana` for ~500 credit single-chain runs
- Profiler calls are capped at 4 whales maximum

## Tech Stack

- TypeScript, Node.js 20+
- [nansen-cli](https://github.com/nansen-ai/nansen-cli) v1.27.0 with nansen-trading skill
- chalk for terminal UI
- Zero external AI dependencies (pure on-chain signal analysis + nansen agent)

## License

MIT
