import type { TokenAccumulation } from './scanner.js';
import type { Chain } from './nansen.js';

export interface ConvergenceSignal {
  id: string;
  token: string;
  symbol: string;
  chains: Chain[];
  convergenceScore: number; // 0-100
  netflowUsd: number;
  buyVolumeUsd: number;
  smartMoneyBuyers: number;
  classification: 'EXTREME' | 'HIGH' | 'MODERATE' | 'LOW' | 'NOISE';
  reason: string;
  detectedAt: number;
}

export function detectConvergence(accumulations: TokenAccumulation[]): ConvergenceSignal[] {
  const signals: ConvergenceSignal[] = [];

  for (const token of accumulations) {
    // Skip tokens only on 1 chain (no convergence)
    if (token.chains.length < 2) continue;

    const score = calculateConvergenceScore(token);
    const classification = classifyScore(score);

    // Only emit signals above noise threshold
    if (classification === 'NOISE') continue;

    signals.push({
      id: `conv-${token.symbol}-${Date.now()}`,
      token: token.token,
      symbol: token.symbol,
      chains: token.chains,
      convergenceScore: score,
      netflowUsd: token.totalNetflow,
      buyVolumeUsd: token.totalBuyVolume,
      smartMoneyBuyers: token.smartMoneyBuyers,
      classification,
      reason: generateReason(token, score),
      detectedAt: Date.now(),
    });
  }

  return signals.sort((a, b) => b.convergenceScore - a.convergenceScore);
}

function calculateConvergenceScore(token: TokenAccumulation): number {
  // Convergence score formula:
  // Base = chain_count * 20 (2 chains = 40, 3 = 60, 4 = 80, 5+ = 100)
  const chainBase = Math.min(token.chains.length * 20, 100);

  // Volume factor: higher absolute volumes = stronger signal (both inflows and outflows matter)
  const volumeFactor = Math.min(
    Math.log10(Math.max(Math.abs(token.totalNetflow) + token.totalBuyVolume, 1)) / 7, // $10M = ~1.0
    1.0
  );

  // SM buyer count factor: more independent buyers = stronger signal
  const buyerFactor = Math.min(token.smartMoneyBuyers / 10, 1.0);

  // Weighted combination
  const raw = (chainBase * 0.5) + (volumeFactor * 30) + (buyerFactor * 20);

  return Math.round(Math.min(Math.max(raw, 0), 100));
}

function classifyScore(score: number): ConvergenceSignal['classification'] {
  if (score >= 80) return 'EXTREME';
  if (score >= 60) return 'HIGH';
  if (score >= 40) return 'MODERATE';
  if (score >= 20) return 'LOW';
  return 'NOISE';
}

function generateReason(token: TokenAccumulation, score: number): string {
  const chainList = token.chains.join(', ');
  const parts: string[] = [];

  parts.push(`${token.symbol} detected on ${token.chains.length} chains (${chainList})`);

  if (token.totalNetflow > 1_000_000) {
    parts.push(`$${(token.totalNetflow / 1_000_000).toFixed(1)}M net inflow from smart money`);
  } else if (token.totalNetflow > 1_000) {
    parts.push(`$${(token.totalNetflow / 1_000).toFixed(0)}K net inflow from smart money`);
  }

  if (token.smartMoneyBuyers > 5) {
    parts.push(`${token.smartMoneyBuyers} independent smart money wallets accumulating`);
  }

  if (score >= 80) {
    parts.push('EXTREME convergence: multiple chains + high volume + many buyers');
  } else if (score >= 60) {
    parts.push('Strong cross-chain accumulation pattern');
  }

  return parts.join('. ') + '.';
}

export function formatConvergenceForAI(signals: ConvergenceSignal[]): string {
  if (signals.length === 0) return 'No cross-chain convergence signals detected in this scan.';

  let output = `Cross-Chain Convergence Report (${new Date().toISOString()}):\n\n`;

  for (const signal of signals.slice(0, 10)) {
    output += `Token: ${signal.symbol}\n`;
    output += `  Chains: ${signal.chains.join(', ')}\n`;
    output += `  Score: ${signal.convergenceScore}/100 (${signal.classification})\n`;
    output += `  Net Flow: $${signal.netflowUsd.toLocaleString()}\n`;
    output += `  Buy Volume: $${signal.buyVolumeUsd.toLocaleString()}\n`;
    output += `  SM Buyers: ${signal.smartMoneyBuyers}\n`;
    output += `  ${signal.reason}\n\n`;
  }

  return output;
}
