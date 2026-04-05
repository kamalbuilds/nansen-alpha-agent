import type { ConvergenceSignal } from './convergence.js';
import type { AIAnalysis } from './ai-analyzer.js';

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

export function createSignal(
  convergence: ConvergenceSignal,
  analysis: AIAnalysis,
): AlphaSignal {
  const compositeScore = Math.round(
    convergence.convergenceScore * 0.6 + analysis.conviction * 0.4
  );

  return {
    id: `signal-${convergence.symbol}-${Date.now()}`,
    symbol: convergence.symbol,
    chains: convergence.chains,
    convergenceScore: convergence.convergenceScore,
    aiConviction: analysis.conviction,
    compositeScore,
    classification: classifySignal(compositeScore),
    thesis: analysis.thesis,
    risks: analysis.risks,
    catalysts: analysis.catalysts,
    timeHorizon: analysis.timeHorizon,
    historicalPattern: analysis.historicalPattern,
    netflowUsd: convergence.netflowUsd,
    buyVolumeUsd: convergence.buyVolumeUsd,
    smartMoneyBuyers: convergence.smartMoneyBuyers,
    detectedAt: convergence.detectedAt,
    analyzedAt: analysis.generatedAt,
  };
}

function classifySignal(score: number): AlphaSignal['classification'] {
  if (score >= 75) return 'STRONG_BUY';
  if (score >= 55) return 'BUY';
  if (score >= 35) return 'WATCH';
  return 'WEAK';
}

export function rankSignals(signals: AlphaSignal[]): AlphaSignal[] {
  return [...signals].sort((a, b) => b.compositeScore - a.compositeScore);
}

export function getSignalSummary(signals: AlphaSignal[]): string {
  if (signals.length === 0) return 'No actionable signals detected.';

  const strongBuys = signals.filter(s => s.classification === 'STRONG_BUY');
  const buys = signals.filter(s => s.classification === 'BUY');
  const watches = signals.filter(s => s.classification === 'WATCH');

  let summary = `Signal Report (${new Date().toISOString()}):\n`;
  summary += `Total: ${signals.length} | STRONG_BUY: ${strongBuys.length} | BUY: ${buys.length} | WATCH: ${watches.length}\n\n`;

  for (const signal of signals.slice(0, 5)) {
    summary += `${signal.classification} ${signal.symbol} (${signal.compositeScore}/100)\n`;
    summary += `  Chains: ${signal.chains.join(', ')}\n`;
    summary += `  Thesis: ${signal.thesis.slice(0, 150)}...\n`;
    summary += `  Net Flow: $${signal.netflowUsd.toLocaleString()} | Buyers: ${signal.smartMoneyBuyers}\n\n`;
  }

  return summary;
}
