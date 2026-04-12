# Nansen Alpha Executor - Week 4 Tweet Thread

## Tweet 1 (Hook + Video)

Built an autonomous smart money pipeline that chains 26 real @nansen_ai CLI calls in a single run.

Discovery -> Token Deep Dive -> Whale Profiling -> Conviction Scoring -> Trade Execution

All on Solana + Base. Full nansen-trading skill integration.

#NansenCLI

[VIDEO/GIF of pipeline running in terminal]

## Tweet 2 (Discovery Phase)

How it works:

Phase 1: Scans smart money netflow + token screener across Solana & Base (7 CLI calls)

Filters stablecoins, scores by netflow + volume + momentum

Result: 25 tokens scanned, 4 alpha signals identified

Top signal today: +26.76% price change, $27.9M volume, positive smart money netflow

## Tweet 3 (Deep Dive)

Phase 2: Deep dives top 3 tokens (9 CLI calls)

For each token:
- `token holders` (whale distribution)
- `token who-bought-sold` (smart money vs retail)
- `token flow-intelligence` (CEX in/outflow patterns)

This separates noise from real accumulation.

## Tweet 4 (Whale Profiling)

Phase 3 + 4: Whale Profiling + Conviction Scoring (8 CLI calls)

Extracts top holder addresses, then checks:
- `profiler labels` (Fund? Smart Trader? 30D/90D Smart?)
- `profiler pnl-summary` (actually profitable?)
- `token indicators` (on-chain technicals)

Final score: 0-100 conviction with BUY / WATCH / SKIP recommendation.

## Tweet 5 (Execution)

Phase 5: Trade Execution with nansen-trading skill (2-3 CLI calls)

- `wallet list` / `wallet create`
- `trade quote` (SOL -> top token on Solana)
- `trade execute` (optional, with --execute flag)

Research -> Action in one pipeline. Your agent doesn't just read, it trades.

## Tweet 6 (Stats)

Pipeline stats from today's live run:

- 26 CLI calls in 34 seconds
- 16 unique nansen endpoints
- 2 chains (Solana + Base)
- 4 tokens analyzed, 3 whales profiled
- Full markdown report with telemetry

Every data point from real nansen-cli calls. Zero mock data.

## Tweet 7 (CTA)

~400 lines of TypeScript. No complex AI wrappers. Just nansen-cli doing the heavy lifting.

GitHub: https://github.com/kamalbuilds/nansen-alpha-agent

The CLI is the hero. The code just orchestrates it.

@nansen_ai #NansenCLI
