# Nansen Alpha Executor

Autonomous smart money pipeline that chains **26+ real nansen-cli calls** across Solana and Base to discover alpha, deep-dive tokens, profile whales, score conviction, and execute trades.

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)
![Nansen CLI](https://img.shields.io/badge/Nansen%20CLI-v1.27.0-black)
![CLI Calls](https://img.shields.io/badge/CLI%20Calls-26%2B-orange)
![Chains](https://img.shields.io/badge/Chains-Solana%20%2B%20Base-purple)
![Trading](https://img.shields.io/badge/nansen--trading-Integrated-green)

## Pipeline

```
Phase 1: DISCOVERY (7 calls)
  nansen account
  nansen research smart-money netflow --chain solana
  nansen research smart-money netflow --chain base
  nansen research token screener --chain solana --timeframe 24h
  nansen research token screener --chain base --timeframe 24h
  nansen research smart-money dex-trades --chain solana
  nansen research smart-money holdings --chain solana
        |
        v  Filters stablecoins/wrapped tokens, scores by netflow + volume + momentum
        |
Phase 2: TOKEN DEEP DIVE (9 calls across top 3 tokens)
  nansen research token holders --chain X --token Y
  nansen research token who-bought-sold --chain X --token Y
  nansen research token flow-intelligence --chain X --token Y
        |
        v  Extracts whale addresses from holder lists
        |
Phase 3: WHALE PROFILING (6 calls on top 3 whales)
  nansen research profiler labels --address X --chain Y
  nansen research profiler pnl-summary --address X --chain Y
        |
        v  Checks wallet labels (Fund, Smart Trader, etc.) and PnL track record
        |
Phase 4: CONVICTION SCORING (2 calls)
  nansen research token indicators --chain X --token Y
        |
        v  Combines smart money signals + whale support + flow strength into score
        |
Phase 5: EXECUTION (2-3 calls)
  nansen wallet list (or nansen wallet create --name alpha-executor)
  nansen trade quote --chain solana --from SOL --to <token> --amount <units>
  nansen trade execute --quote <quoteId>   [with --execute flag]
        |
        v
Phase 6: REPORT
  Generates data/alpha_report.md with full telemetry
```

**Total: 26+ real CLI calls per pipeline run.**

## Quick Start

```bash
# Install
git clone https://github.com/kamalbuilds/nansen-alpha-agent.git
cd nansen-alpha-agent
npm install

# Login to Nansen
nansen login --api-key YOUR_API_KEY

# Create a wallet for trading
NANSEN_WALLET_PASSWORD=your-secure-password nansen wallet create --name alpha-executor

# Run the pipeline (dry run, quotes only)
npm run pipeline

# Run with live trade execution
npm run pipeline:execute
```

## Sample Output (Live Run, April 12 2026)

```
PHASE 1: SMART MONEY DISCOVERY
  [1] Smart money netflow on solana...     ✓ 5 netflow entries
  [2] Smart money netflow on base...       ✓ 5 netflow entries
  [3] Token screener on solana (24h)...    ✓ 15 tokens (13 alpha after filter)
  [4] Token screener on base (24h)...      ✓ 15 tokens (25 alpha after filter)

  25 tokens scanned, top 4 selected:
    SNIGGA     solana   Score: 52.9   Vol: $27.91M   NetFlow: +$88.1K
    WSTETH     base     Score: 35.2   Vol: $6.99M    NetFlow: +$4.50M
    JLP        solana   Score: 34.0   Vol: $19.55M   NetFlow: +$12.00M
    VIRTUAL    base     Score: 30.7   Vol: $6.32M    NetFlow: +$51.7K

PIPELINE COMPLETE
  Total CLI Calls:  26
  Chains Covered:   solana, base
  Tokens Analyzed:  4
  Whales Profiled:  3
  Trade Candidates: 2
  Duration:         34.1s
```

## Nansen CLI Endpoints Used (16 unique)

| # | Endpoint | Purpose | Calls |
|---|----------|---------|-------|
| 1 | `account` | API credit monitoring | 1 |
| 2 | `research smart-money netflow` | Smart money inflow/outflow per chain | 2 |
| 3 | `research smart-money dex-trades` | Confirms inflows backed by executed DEX trades | 1 |
| 4 | `research smart-money holdings` | Position sizes for top smart money wallets | 1 |
| 5 | `research token screener` | Top tokens by volume/momentum per chain | 2 |
| 6 | `research token holders` | Holder distribution analysis | 3 |
| 7 | `research token who-bought-sold` | Buy/sell breakdown by smart money labels | 3 |
| 8 | `research token flow-intelligence` | CEX inflow/outflow and flow patterns | 3 |
| 9 | `research token indicators` | Technical and on-chain indicators | 2 |
| 10 | `research profiler labels` | Wallet classification (Fund, Whale, Smart Trader) | 3 |
| 11 | `research profiler pnl-summary` | Wallet profitability track record | 3 |
| 12 | `wallet list` | Check existing trading wallets | 1 |
| 13 | `wallet create` | Create new trading wallet (if needed) | 0-1 |
| 14 | `trade quote` | Get swap quote with route and price impact | 1 |
| 15 | `trade execute` | Execute the quoted swap on-chain | 0-1 |
| | **Total** | | **26+** |

## How It Works

**Discovery:** Scans smart money netflow and token screener across Solana and Base. Filters out stablecoins (USDC, USDT, DAI) and wrapped tokens (WETH, WSOL). Scores each token by netflow strength, volume, price momentum, market cap sweet spot, and buy/sell ratio.

**Token Deep Dive:** For the top 3 scoring tokens, fetches holder distribution, who bought/sold analysis, and flow intelligence. This reveals whether accumulation is driven by smart money or retail.

**Whale Profiling:** Extracts the top whale addresses from holder lists and checks their Nansen labels and PnL history. A token accumulated by wallets labeled "Smart Trader" or "Fund" with positive PnL history gets a conviction boost.

**Conviction Scoring:** Combines the alpha score from discovery with whale support, flow strength indicators, and buy-sell pressure. Tokens scoring above 60 get a BUY recommendation, 40-60 is WATCH, below 40 is SKIP.

**Execution:** Uses the `nansen-trading` skill to create a local wallet, quote a swap on Solana or Base, and optionally execute the trade. The pipeline supports dry-run mode (default) and live execution (`--execute` flag).

**Report:** Generates a full markdown report at `data/alpha_report.md` with complete telemetry, every CLI call logged with latency, chain coverage breakdown, and trade candidate analysis.

## Credit Conservation

The pipeline is designed to be efficient with API credits:
- 60-second TTL cache prevents duplicate calls within the same run
- Stablecoin/wrapped token filtering reduces unnecessary deep dives
- `--limit` flags on every call minimize data transfer
- Configurable chain selection: `npm run pipeline -- --chains=solana` for single-chain runs

## Tech Stack

- TypeScript, Node.js 20+
- [nansen-cli](https://github.com/nansen-ai/nansen-cli) v1.27.0 with nansen-trading skill
- chalk for terminal output
- Zero external AI dependencies (pure on-chain signal analysis)

## License

MIT
