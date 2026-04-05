import type { Chain } from './nansen.js';

export interface WalletTrade {
  wallet_address: string;
  token_symbol: string;
  chain: string;
  timestamp: number; // unix ms
  trade_value_usd: number;
  side: 'buy' | 'sell';
  nansen_label?: string; // "Fund", "Smart Trader", etc.
}

export interface Syndicate {
  id: string;
  token: string;
  wallets: string[];
  chains: string[];
  total_value_usd: number;
  coordination_score: number; // 0-100
  controller?: string; // wallet that moved first
  first_trade_time: number;
  last_trade_time: number;
  window_minutes: number;
}

export interface SyndicateReport {
  syndicates: Syndicate[];
  total_wallets_analyzed: number;
  total_trades_analyzed: number;
  scan_timestamp: number;
}

const DEFAULT_WINDOW_MINUTES = 30;
const MIN_WALLETS_FOR_SYNDICATE = 3;

/**
 * Detect coordinated wallet groups from trade data.
 * Groups trades by token, finds temporal clusters of 3+ unique wallets
 * within the sliding window, scores coordination tightness.
 */
export function detectSyndicates(
  trades: WalletTrade[],
  windowMinutes: number = DEFAULT_WINDOW_MINUTES,
): SyndicateReport {
  const uniqueWallets = new Set(trades.map((t) => t.wallet_address));
  const windowMs = windowMinutes * 60 * 1000;

  // Step 1: group buy trades by token
  const byToken = groupTradesByToken(trades.filter((t) => t.side === 'buy'));

  const syndicates: Syndicate[] = [];

  // Step 2: for each token, find temporal clusters
  byToken.forEach((tokenTrades, token) => {
    const sorted = tokenTrades.sort((a, b) => a.timestamp - b.timestamp);
    const clusters = findTemporalClusters(sorted, windowMs);

    for (const cluster of clusters) {
      const wallets = Array.from(new Set(cluster.map((t) => t.wallet_address)));
      if (wallets.length < MIN_WALLETS_FOR_SYNDICATE) continue;

      const chains = Array.from(new Set(cluster.map((t) => t.chain)));
      const firstTrade = cluster[0];
      const lastTrade = cluster[cluster.length - 1];
      const spanMs = lastTrade.timestamp - firstTrade.timestamp;
      const spanMinutes = spanMs / 60_000;

      const coordinationScore = calculateCoordinationScore(spanMinutes, windowMinutes, chains.length);
      const totalValue = cluster.reduce((sum, t) => sum + t.trade_value_usd, 0);

      syndicates.push({
        id: `syn-${token}-${firstTrade.timestamp}`,
        token,
        wallets,
        chains,
        total_value_usd: totalValue,
        coordination_score: coordinationScore,
        controller: firstTrade.wallet_address,
        first_trade_time: firstTrade.timestamp,
        last_trade_time: lastTrade.timestamp,
        window_minutes: Math.round(spanMinutes * 100) / 100,
      });
    }
  });

  // Sort by coordination score descending
  syndicates.sort((a, b) => b.coordination_score - a.coordination_score);

  return {
    syndicates,
    total_wallets_analyzed: uniqueWallets.size,
    total_trades_analyzed: trades.length,
    scan_timestamp: Date.now(),
  };
}

function groupTradesByToken(trades: WalletTrade[]): Map<string, WalletTrade[]> {
  const map = new Map<string, WalletTrade[]>();
  for (const trade of trades) {
    const key = trade.token_symbol.toUpperCase();
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(trade);
  }
  return map;
}

/**
 * Sliding window clustering: walk through sorted trades, expand window
 * while last - first <= windowMs. When a cluster has 3+ unique wallets, emit it.
 * Uses a greedy non-overlapping approach: once a cluster is emitted, skip past it.
 */
function findTemporalClusters(sorted: WalletTrade[], windowMs: number): WalletTrade[][] {
  const clusters: WalletTrade[][] = [];
  let i = 0;

  while (i < sorted.length) {
    let bestCluster: WalletTrade[] | null = null;

    // Expand from position i
    for (let j = i; j < sorted.length; j++) {
      if (sorted[j].timestamp - sorted[i].timestamp > windowMs) break;

      const window = sorted.slice(i, j + 1);
      const uniqueWallets = new Set(window.map((t: WalletTrade) => t.wallet_address));

      if (uniqueWallets.size >= MIN_WALLETS_FOR_SYNDICATE) {
        bestCluster = window;
      }
    }

    if (bestCluster) {
      clusters.push(bestCluster);
      // Skip past this cluster to avoid overlapping syndicates
      i += bestCluster.length;
    } else {
      i++;
    }
  }

  return clusters;
}

/**
 * Score coordination tightness using inverse exponential decay.
 * 0 min span = 100, 5 min = ~85, 15 min = ~60, 30 min = ~50
 * Cross-chain bonus: +20% (capped at 100) if 2+ chains involved.
 */
function calculateCoordinationScore(
  spanMinutes: number,
  windowMinutes: number,
  chainCount: number,
): number {
  // Inverse exponential: score = 100 * e^(-k * spanMinutes)
  // k chosen so that at windowMinutes, score ~= 50
  // 50 = 100 * e^(-k * windowMinutes) => k = ln(2) / windowMinutes
  const k = Math.LN2 / windowMinutes;
  let score = 100 * Math.exp(-k * spanMinutes);

  // Cross-chain bonus
  if (chainCount >= 2) {
    score = score * 1.2;
  }

  return Math.round(Math.min(Math.max(score, 0), 100));
}

export function formatSyndicateReport(report: SyndicateReport): string {
  if (report.syndicates.length === 0) {
    return `Syndicate Scan: ${report.total_trades_analyzed} trades from ${report.total_wallets_analyzed} wallets analyzed. No coordinated groups detected.`;
  }

  let output = `Syndicate Detection Report (${new Date(report.scan_timestamp).toISOString()}):\n`;
  output += `Analyzed ${report.total_trades_analyzed} trades from ${report.total_wallets_analyzed} wallets.\n`;
  output += `Found ${report.syndicates.length} syndicate(s):\n\n`;

  for (const syn of report.syndicates) {
    output += `[${syn.id}] ${syn.token}\n`;
    output += `  Wallets: ${syn.wallets.length} (${syn.wallets.map((w) => w.slice(0, 8) + '...').join(', ')})\n`;
    output += `  Chains: ${syn.chains.join(', ')}\n`;
    output += `  Total Value: $${syn.total_value_usd.toLocaleString()}\n`;
    output += `  Coordination: ${syn.coordination_score}/100\n`;
    output += `  Window: ${syn.window_minutes} min\n`;
    output += `  Controller: ${syn.controller?.slice(0, 10)}...\n`;
    output += `  Time: ${new Date(syn.first_trade_time).toISOString()} → ${new Date(syn.last_trade_time).toISOString()}\n\n`;
  }

  return output;
}
