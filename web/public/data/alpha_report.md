# Nansen Alpha Executor v2 - Intelligence Report

> Autonomous smart money discovery, coordination detection, risk-gated execution pipeline

## Pipeline Summary

| Metric | Value |
|--------|-------|
| Generated | 2026-04-12T09:24:51.793Z |
| Total CLI Calls | **52** |
| Unique Endpoints | **15** |
| Chains Covered | solana, base |
| Tokens Scanned | 5 |
| Whales Profiled | 4 |
| Coordination Clusters | 3 |
| Avg Latency | 2222ms |
| Cache Hit Rate | 0% |
| Pipeline Duration | 115.6s |

## Pipeline Flow

```
Discovery (netflow, screener, dex, holdings, dcas, historical, perps)
    ↓
Token Deep Dive (holders, buy/sell, flow-intel, dex-trades, pnl-leaders, jup-dca)
    ↓
Whale Profiling + Coordination (labels, pnl, counterparties, related-wallets, compare)
    ↓
Derivatives Intelligence (perp-screener, perp-leaderboard, perp-positions)
    ↓
Conviction + 8-Factor Risk Gate (indicators, scoring, risk assessment)
    ↓
AI Agent Analysis (nansen agent research question)
    ↓
Risk-Gated Execution (wallet, quote, execute)
```

## CLI Call Log (52 calls)

| # | Endpoint | Chain | Status | Latency | Cache |
|---|----------|-------|--------|---------|-------|
| 1 | Account | - | 200 | 1977ms | MISS |
| 2 | SM Netflow | solana | 200 | 1935ms | MISS |
| 3 | SM Netflow | base | 200 | 1917ms | MISS |
| 4 | Token Screener | solana | 200 | 2604ms | MISS |
| 5 | Token Screener | base | 200 | 1957ms | MISS |
| 6 | SM DEX Trades | solana | 200 | 1604ms | MISS |
| 7 | SM Holdings | solana | 200 | 1772ms | MISS |
| 8 | SM DCAs | solana | 200 | 1582ms | MISS |
| 9 | SM Holdings | solana | 200 | 9443ms | MISS |
| 10 | Token Holders | base | 200 | 2232ms | MISS |
| 11 | Buy/Sell Analysis | base | 200 | 2851ms | MISS |
| 12 | Token Flows | base | 200 | 2592ms | MISS |
| 13 | SM DEX Trades | base | 200 | 1757ms | MISS |
| 14 | Search | base | 200 | 2802ms | MISS |
| 15 | Token Holders | solana | 200 | 2015ms | MISS |
| 16 | Buy/Sell Analysis | solana | 200 | 3032ms | MISS |
| 17 | Token Flows | solana | 200 | 2124ms | MISS |
| 18 | SM DEX Trades | solana | 200 | 2272ms | MISS |
| 19 | Search | solana | 200 | 2769ms | MISS |
| 20 | Search | - | 200 | 5633ms | MISS |
| 21 | Token Holders | base | 200 | 2077ms | MISS |
| 22 | Buy/Sell Analysis | base | 200 | 2559ms | MISS |
| 23 | Token Flows | base | 200 | 2236ms | MISS |
| 24 | SM DEX Trades | base | 200 | 1523ms | MISS |
| 25 | Search | base | 200 | 2885ms | MISS |
| 26 | Wallet Profiler | base | ERROR | 1292ms | MISS |
| 27 | Wallet Profiler | base | 200 | 2097ms | MISS |
| 28 | Wallet Profiler | base | 200 | 2950ms | MISS |
| 29 | Wallet Profiler | base | 200 | 2251ms | MISS |
| 30 | Wallet Profiler | base | ERROR | 1153ms | MISS |
| 31 | Wallet Profiler | base | ERROR | 1279ms | MISS |
| 32 | Wallet Profiler | base | ERROR | 1061ms | MISS |
| 33 | Wallet Profiler | base | 200 | 1824ms | MISS |
| 34 | Wallet Profiler | base | ERROR | 1169ms | MISS |
| 35 | Wallet Profiler | base | 200 | 1950ms | MISS |
| 36 | Wallet Profiler | base | 200 | 3276ms | MISS |
| 37 | Wallet Profiler | base | 200 | 2086ms | MISS |
| 38 | Wallet Profiler | solana | ERROR | 1114ms | MISS |
| 39 | Wallet Profiler | solana | 200 | 2226ms | MISS |
| 40 | Wallet Profiler | solana | ERROR | 1088ms | MISS |
| 41 | Wallet Profiler | solana | 200 | 2607ms | MISS |
| 42 | Wallet Profiler | base | 200 | 4050ms | MISS |
| 43 | Token Screener | - | 200 | 3383ms | MISS |
| 44 | Search | - | ERROR | 1124ms | MISS |
| 45 | Search | - | ERROR | 1203ms | MISS |
| 46 | Search | - | ERROR | 1197ms | MISS |
| 47 | Token Indicators | base | ERROR | 1359ms | MISS |
| 48 | Token Indicators | solana | ERROR | 1197ms | MISS |
| 49 | Token Indicators | base | ERROR | 1381ms | MISS |
| 50 | AI Agent | - | ERROR | 1453ms | MISS |
| 51 | Wallet | - | PARSE_ERROR | 686ms | MISS |
| 52 | Trade Quote | base | ERROR | 2957ms | MISS |

## Top Token Signals

| Token | Chain | Alpha Score | Volume (24h) | Smart Money NetFlow | Price Change | Market Cap | Buy/Sell Ratio |
|-------|-------|-------------|--------------|---------------------|-------------|------------|----------------|
| **PLAY** | base | 40.0 | $899.2K | $-55.3K | 26.88% | $32.67M | 0.88 |
| **JLP** | solana | 35.7 | $20.62M | +$13.66M | -1.20% | $935.42M | 4.93 |
| **WSTETH** | base | 35.2 | $7.07M | +$4.47M | -1.10% | $170.72M | 4.44 |
| **CHIMP** | base | 31.1 | $725.3K | +$4.3K | 21.10% | $134.5K | 1.01 |
| **VIRTUAL** | base | 30.7 | $6.31M | +$36.6K | -3.36% | $426.50M | 1.01 |

## Whale Profiles

### `0xe9fe6c...a1dc99` (base)
- **Labels:** Unlabeled wallet
- **Related Wallets:** 3 detected
- **Counterparties:** 2 found

### `0x000000...00dead` (base)
- **Labels:** Unlabeled wallet
- **Related Wallets:** 1 detected
- **Counterparties:** 0 found

### `0x5c38ab...f341f4` (base)
- **Labels:** Unlabeled wallet
- **Related Wallets:** 2 detected
- **Counterparties:** 5 found

### `7s1da8Dd...h4or2Z` (solana)
- **Labels:** Unlabeled wallet
- **Related Wallets:** 3 detected
- **Counterparties:** 0 found

## Coordination Clusters

| Hub | Chain | Connected Wallets | Shared Tokens | Cluster Score |
|-----|-------|-------------------|---------------|---------------|
| 0xe9fe6c3c6fa47a... | base | 3 | PLAY | 5 |
| 0x5c38ab2c57b144... | base | 2 | PLAY | 7 |
| 7s1da8DduuBFqGra... | solana | 3 | JLP | 3 |

## Trade Candidates (Risk-Gated)

| Token | Conviction | Risk Grade | Gate | Whale Support | Perp Sentiment | Recommendation |
|-------|-----------|------------|------|---------------|----------------|----------------|
| **PLAY** | 40.0/100 | C | OPEN | 0.00 | UNKNOWN | WATCH |
| **JLP** | 35.7/100 | A | OPEN | 0.00 | UNKNOWN | WATCH |
| **WSTETH** | 35.2/100 | A | OPEN | 0.00 | UNKNOWN | WATCH |

### Risk Factor Breakdown

#### PLAY (Grade: C, Score: 6.3/10)

| Factor | Score | Weight | Pass |
|--------|-------|--------|------|
| Market Cap | 6.0/10 | 15% | Yes |
| Liquidity Depth | 3.0/10 | 15% | No |
| Buy/Sell Ratio | 6.0/10 | 10% | Yes |
| Smart Money Flow | 2.0/10 | 20% | No |
| Whale Backing | 10.0/10 | 15% | Yes |
| Coordination Signal | 10.0/10 | 10% | Yes |
| Price Momentum | 10.0/10 | 10% | Yes |
| Holder Distribution | 8.0/10 | 5% | Yes |

**AI Agent Analysis:** Agent unavailable

#### JLP (Grade: A, Score: 8.5/10)

| Factor | Score | Weight | Pass |
|--------|-------|--------|------|
| Market Cap | 10.0/10 | 15% | Yes |
| Liquidity Depth | 10.0/10 | 15% | Yes |
| Buy/Sell Ratio | 10.0/10 | 10% | Yes |
| Smart Money Flow | 10.0/10 | 20% | Yes |
| Whale Backing | 6.0/10 | 15% | Yes |
| Coordination Signal | 6.0/10 | 10% | Yes |
| Price Momentum | 6.0/10 | 10% | Yes |
| Holder Distribution | 8.0/10 | 5% | Yes |

#### WSTETH (Grade: A, Score: 8.8/10)

| Factor | Score | Weight | Pass |
|--------|-------|--------|------|
| Market Cap | 10.0/10 | 15% | Yes |
| Liquidity Depth | 7.0/10 | 15% | Yes |
| Buy/Sell Ratio | 10.0/10 | 10% | Yes |
| Smart Money Flow | 8.9/10 | 20% | Yes |
| Whale Backing | 10.0/10 | 15% | Yes |
| Coordination Signal | 10.0/10 | 10% | Yes |
| Price Momentum | 6.0/10 | 10% | Yes |
| Holder Distribution | 8.0/10 | 5% | Yes |

## Endpoint Distribution

| Endpoint | Calls |
|----------|-------|
| Wallet Profiler | 17 |
| Search | 7 |
| SM DEX Trades | 4 |
| Token Screener | 3 |
| Token Holders | 3 |
| Buy/Sell Analysis | 3 |
| Token Flows | 3 |
| Token Indicators | 3 |
| SM Netflow | 2 |
| SM Holdings | 2 |
| Account | 1 |
| SM DCAs | 1 |
| AI Agent | 1 |
| Wallet | 1 |
| Trade Quote | 1 |

## Chain Distribution

- **solana:** 16 calls
- **base:** 28 calls

---

*Built with [nansen-cli](https://github.com/nansen-ai/nansen-cli) v1.27.0 | Pipeline chains 52 real CLI calls across 15 unique endpoints*
