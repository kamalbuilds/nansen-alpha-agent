# Nansen Alpha Executor - Pipeline Report

> Autonomous smart money discovery, analysis, and trade execution pipeline

| Metric | Value |
|--------|-------|
| Generated | 2026-04-12T06:19:11.818Z |
| Total CLI Calls | **26** |
| Chains Covered | solana, base |
| Tokens Scanned | 4 |
| Whales Profiled | 3 |
| Avg Latency | 1310ms |
| Cache Hit Rate | 0% |
| Pipeline Duration | 34.1s |

## Pipeline: Discovery -> Analysis -> Profiling -> Conviction -> Execution

## CLI Call Log (26 calls)

| # | Endpoint | Chain | Status | Latency | Cache |
|---|----------|-------|--------|---------|-------|
| 1 | Account | - | 200 | 951ms | MISS |
| 2 | SM Netflow | solana | 200 | 1436ms | MISS |
| 3 | SM Netflow | base | 200 | 1194ms | MISS |
| 4 | Token Screener | solana | 200 | 1739ms | MISS |
| 5 | Token Screener | base | 200 | 1881ms | MISS |
| 6 | SM DEX Trades | solana | 200 | 1232ms | MISS |
| 7 | SM Holdings | solana | 200 | 1572ms | MISS |
| 8 | Token Holders | solana | 200 | 1636ms | MISS |
| 9 | Buy/Sell Analysis | solana | 200 | 1514ms | MISS |
| 10 | Token Flows | solana | 200 | 1668ms | MISS |
| 11 | Token Holders | base | 200 | 2350ms | MISS |
| 12 | Buy/Sell Analysis | base | 200 | 1759ms | MISS |
| 13 | Token Flows | base | 200 | 2043ms | MISS |
| 14 | Token Holders | solana | 200 | 1488ms | MISS |
| 15 | Buy/Sell Analysis | solana | 200 | 1851ms | MISS |
| 16 | Token Flows | solana | 200 | 874ms | MISS |
| 17 | Wallet Profiler | solana | ERROR | 819ms | MISS |
| 18 | Wallet Profiler | solana | ERROR | 823ms | MISS |
| 19 | Wallet Profiler | solana | ERROR | 819ms | MISS |
| 20 | Wallet Profiler | solana | ERROR | 858ms | MISS |
| 21 | Wallet Profiler | solana | ERROR | 839ms | MISS |
| 22 | Wallet Profiler | solana | ERROR | 818ms | MISS |
| 23 | Token Indicators | solana | ERROR | 925ms | MISS |
| 24 | Token Indicators | base | ERROR | 839ms | MISS |
| 25 | Other | - | PARSE_ERROR | 483ms | MISS |
| 26 | Trade Quote | solana | ERROR | 1658ms | MISS |

## Top Token Signals

| Token | Chain | Alpha Score | Volume (24h) | Smart Money NetFlow | Price Change | Market Cap | Buy/Sell Ratio |
|-------|-------|-------------|--------------|---------------------|-------------|------------|----------------|
| **🌱 SNIGGA** | solana | 52.9 | $27.91M | +$88.1K | 26.76% | $14.40M | 1.01 |
| **WSTETH** | base | 35.2 | $6.99M | +$4.50M | -0.54% | $171.11M | 4.62 |
| **JLP** | solana | 34.0 | $19.55M | +$12.00M | -1.13% | $932.69M | 4.18 |
| **VIRTUAL** | base | 30.7 | $6.32M | +$51.7K | -2.63% | $428.55M | 1.02 |

## Whale Profiles

### `Gd8BzumK...uXzD2r` (solana)
- **Labels:** Unlabeled wallet

### `DcFAW7rL...n5eNxN` (solana)
- **Labels:** Unlabeled wallet

### `2RA4ARyK...VFWzd8` (solana)
- **Labels:** Unlabeled wallet

## Trade Candidates

| Token | Conviction Score | Risk Level | Whale Support | Flow Strength | Recommendation |
|-------|-----------------|------------|---------------|---------------|----------------|
| **🌱 SNIGGA** | 52.9/100 | HIGH | 0.00 | 0.00 | WATCH |
| **WSTETH** | 35.2/100 | MEDIUM | 0.00 | 0.00 | SKIP |
## Endpoint Distribution

| Endpoint | Calls |
|----------|-------|
| Wallet Profiler | 6 |
| Token Holders | 3 |
| Buy/Sell Analysis | 3 |
| Token Flows | 3 |
| SM Netflow | 2 |
| Token Screener | 2 |
| Token Indicators | 2 |
| Account | 1 |
| SM DEX Trades | 1 |
| SM Holdings | 1 |
| Other | 1 |
| Trade Quote | 1 |

## Chain Distribution

- **solana:** 18 calls
- **base:** 6 calls

---

*Built with [nansen-cli](https://github.com/nansen-ai/nansen-cli) v1.27.0 | Pipeline chains 26 real CLI calls*
