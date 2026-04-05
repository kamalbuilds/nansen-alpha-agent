// Types mirroring the parent project's data shapes

export type Chain = 'ethereum' | 'solana' | 'base' | 'arbitrum' | 'polygon' | 'optimism' | 'avalanche' | 'bnb';

export interface NetflowEntry {
  token_symbol: string;
  chain: Chain;
  net_flow_24h_usd: number;
  trader_count: number;
}

export interface ConvergenceSignal {
  id: string;
  token: string;
  symbol: string;
  chains: Chain[];
  convergenceScore: number;
  netflowUsd: number;
  buyVolumeUsd: number;
  smartMoneyBuyers: number;
  classification: 'EXTREME' | 'HIGH' | 'MODERATE' | 'LOW';
  reason: string;
  detectedAt: number;
}

export interface AIAnalysis {
  id: string;
  signalId: string;
  thesis: string;
  conviction: number;
  timeHorizon: string;
  risks: string[];
  catalysts: string[];
  historicalPattern: string;
  generatedAt: number;
  model: string;
}

export interface AlphaSignal {
  id: string;
  symbol: string;
  chains: string[];
  convergenceScore: number;
  aiConviction: number;
  compositeScore: number;
  classification: 'STRONG_BUY' | 'BUY' | 'WATCH' | 'WEAK';
  thesis: string;
  risks: string[];
  catalysts: string[];
  timeHorizon: string;
  historicalPattern: string;
  netflowUsd: number;
  buyVolumeUsd: number;
  smartMoneyBuyers: number;
  detectedAt: number;
  analyzedAt: number;
}

export interface Syndicate {
  id: string;
  token: string;
  wallets: string[];
  chains: string[];
  total_value_usd: number;
  coordination_score: number;
  controller?: string;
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

export interface SignalRecord {
  id: string;
  timestamp: number;
  type: 'syndicate' | 'convergence' | 'divergence';
  token: string;
  direction: 'bullish' | 'bearish';
  conviction: number;
  price_at_signal: number;
  price_24h_later?: number;
  price_48h_later?: number;
  price_7d_later?: number;
  outcome?: 'correct' | 'incorrect' | 'pending';
}

export interface AccuracyReport {
  total_signals: number;
  resolved_signals: number;
  correct: number;
  incorrect: number;
  accuracy_rate: number;
  avg_return_24h: number;
  avg_return_48h: number;
  by_type: Record<string, { total: number; correct: number; rate: number }>;
}

// Heatmap data for the netflow matrix
export interface HeatmapCell {
  chain: Chain;
  token: string;
  value: number; // net flow in USD
  intensity: number; // normalized 0-1
}

// Graph data for syndicate visualization
export interface GraphNode {
  id: string;
  label: string;
  group: string; // syndicate id
  size: number;
  isController: boolean;
}

export interface GraphLink {
  source: string;
  target: string;
  value: number;
}
