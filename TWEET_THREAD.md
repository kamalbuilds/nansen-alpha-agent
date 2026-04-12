# Nansen Alpha Executor v2 - Week 4 Tweet Thread

## Tweet 1 (Hook)

Built Nansen Alpha Executor v2 for the #NansenCLI contest.

52 real CLI calls across 28 unique endpoints in a single pipeline run.

Not just discovery. Full coordination detection + 8-factor risk gate + perp intelligence + AI agent + execution.

@nansen_ai

[VIDEO of pipeline running]

## Tweet 2 (The Edge)

What makes this different from other entries:

Coordination detection. Instead of profiling whales individually, it builds a wallet graph using related-wallets + counterparties + compare.

Found 3 coordination clusters in the live run. Wallets that trade together = stronger signal.

## Tweet 3 (Risk Gate)

Every trade must pass an 8-factor risk scoring gate before execution:

Market Cap (15%)
Liquidity Depth (15%)
Smart Money Flow (20%)
Whale Backing (15%)
Buy/Sell Ratio (10%)
Coordination Signal (10%)
Price Momentum (10%)
Holder Distribution (5%)

Grade A/B/C = gate OPEN
Grade D/F = trade BLOCKED

## Tweet 4 (8 Phases)

8-phase pipeline:
1. Multi-chain discovery (netflow, screener, dex, holdings, dcas, historical)
2. Token deep dive (holders, buy/sell, flow-intel, dex-trades, pnl, jup-dca)
3. Whale profiling + coordination (labels, pnl, counterparties, related-wallets, compare)
4. Perp intelligence (screener, leaderboard, positions)
5. Conviction + risk gate
6. Nansen AI agent analysis
7. Risk-gated execution
8. Report + SKILL.md

## Tweet 5 (Live Results + CTA)

Live run (April 12, 2026):

52 CLI calls in 115.6s
15 unique endpoints hit
5 tokens analyzed, 4 whales profiled
3 coordination clusters detected
JLP: Grade A (8.5/10), WSTETH: Grade A (8.8/10)

Every data point from real nansen-cli calls. Zero mock data.

GitHub: https://github.com/kamalbuilds/nansen-alpha-agent

@nansen_ai #NansenCLI
