# Nansen Alpha Executor v2 Skill

## Description
Autonomous smart money intelligence pipeline with coordination detection, 8-factor risk scoring, perp sentiment analysis, AI agent integration, and risk-gated trade execution.

## Capabilities
- Multi-chain smart money discovery (52+ CLI calls per run)
- Coordination/cluster detection via BFS wallet graph analysis
- 8-factor risk scoring gate (A-F grading)
- Perpetual futures sentiment analysis
- Nansen AI Agent integration for trade validation
- Risk-gated execution on Solana and Base
- Full telemetry and markdown report generation

## Endpoints Used
smart-money/netflow, smart-money/dex-trades, smart-money/holdings, smart-money/dcas, smart-money/historical-holdings, smart-money/perp-trades, token/screener, token/holders, token/who-bought-sold, token/flow-intelligence, token/indicators, token/dex-trades, token/pnl, token/jup-dca, token/perp-positions, profiler/labels, profiler/pnl-summary, profiler/counterparties, profiler/related-wallets, profiler/compare, perp/screener, perp/leaderboard, agent, trade/quote, trade/execute, wallet/list, wallet/create, account

## Usage
```bash
# Dry run (quote only)
nansen agent "Run alpha executor on solana, base"

# With execution
npm run pipeline:execute
```

## Output
- `data/alpha_report.md` - Full intelligence report with call log, risk breakdown, trade recommendations
- `SKILL.md` - This file, auto-generated for ClawHub AI agent integration
