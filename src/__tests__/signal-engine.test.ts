import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSignal,
  getSignalSummary,
  rankSignals,
} from '../lib/signal-engine.js';
import type { ConvergenceSignal } from '../lib/convergence.js';
import type { AIAnalysis } from '../lib/ai-analyzer.js';

function convergence(overrides: Partial<ConvergenceSignal> = {}): ConvergenceSignal {
  return {
    id: 'conv-eth-1',
    token: '0xeth',
    symbol: 'ETH',
    chains: ['ethereum', 'base'],
    convergenceScore: 80,
    netflowUsd: 1_000_000,
    buyVolumeUsd: 400_000,
    smartMoneyBuyers: 6,
    classification: 'HIGH',
    reason: 'Strong signal.',
    detectedAt: 1000,
    ...overrides,
  };
}

function analysis(overrides: Partial<AIAnalysis> = {}): AIAnalysis {
  return {
    id: 'ai-1',
    signalId: 'conv-eth-1',
    thesis: 'ETH accumulation is broadening.',
    conviction: 70,
    timeHorizon: '72h',
    risks: ['Risk 1'],
    catalysts: ['Catalyst 1'],
    historicalPattern: 'Pattern A',
    generatedAt: 2000,
    model: 'model-x',
    ...overrides,
  };
}

describe('signal-engine', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  it('creates a composite alpha signal', () => {
    const signal = createSignal(convergence(), analysis());
    expect(signal).toMatchObject({
      symbol: 'ETH',
      chains: ['ethereum', 'base'],
      convergenceScore: 80,
      aiConviction: 70,
      compositeScore: 76,
      classification: 'STRONG_BUY',
      thesis: 'ETH accumulation is broadening.',
    });
  });

  it('preserves convergence and analysis metadata', () => {
    const signal = createSignal(convergence(), analysis());
    expect(signal.netflowUsd).toBe(1_000_000);
    expect(signal.buyVolumeUsd).toBe(400_000);
    expect(signal.smartMoneyBuyers).toBe(6);
    expect(signal.detectedAt).toBe(1000);
    expect(signal.analyzedAt).toBe(2000);
  });

  it('classifies composite scores >= 75 as STRONG_BUY', () => {
    expect(createSignal(convergence({ convergenceScore: 90 }), analysis({ conviction: 90 })).classification).toBe('STRONG_BUY');
  });

  it('classifies composite scores >= 55 as BUY', () => {
    expect(createSignal(convergence({ convergenceScore: 60 }), analysis({ conviction: 50 })).classification).toBe('BUY');
  });

  it('classifies composite scores >= 35 as WATCH', () => {
    expect(createSignal(convergence({ convergenceScore: 40 }), analysis({ conviction: 30 })).classification).toBe('WATCH');
  });

  it('classifies lower composite scores as WEAK', () => {
    expect(createSignal(convergence({ convergenceScore: 20 }), analysis({ conviction: 20 })).classification).toBe('WEAK');
  });

  it('ranks signals by descending composite score', () => {
    const weak = createSignal(convergence({ symbol: 'AAA', convergenceScore: 20 }), analysis({ signalId: 'AAA', conviction: 20 }));
    const strong = createSignal(convergence({ symbol: 'BBB', convergenceScore: 90 }), analysis({ signalId: 'BBB', conviction: 80 }));
    expect(rankSignals([weak, strong]).map(signal => signal.symbol)).toEqual(['BBB', 'AAA']);
  });

  it('returns a non-mutating ranked copy', () => {
    const a = createSignal(convergence({ symbol: 'AAA', convergenceScore: 50 }), analysis({ signalId: 'AAA', conviction: 50 }));
    const b = createSignal(convergence({ symbol: 'BBB', convergenceScore: 80 }), analysis({ signalId: 'BBB', conviction: 80 }));
    const original = [a, b];
    rankSignals(original);
    expect(original.map(signal => signal.symbol)).toEqual(['AAA', 'BBB']);
  });

  it('returns an empty-state summary when there are no signals', () => {
    expect(getSignalSummary([])).toBe('No actionable signals detected.');
  });

  it('summarizes signal counts by classification', () => {
    const signals = [
      createSignal(convergence({ symbol: 'AAA', convergenceScore: 90 }), analysis({ signalId: 'AAA', conviction: 90 })),
      createSignal(convergence({ symbol: 'BBB', convergenceScore: 65 }), analysis({ signalId: 'BBB', conviction: 60 })),
      createSignal(convergence({ symbol: 'CCC', convergenceScore: 40 }), analysis({ signalId: 'CCC', conviction: 30 })),
    ];
    const summary = getSignalSummary(signals);
    expect(summary).toContain('Total: 3');
    expect(summary).toContain('STRONG_BUY: 1');
    expect(summary).toContain('BUY: 1');
    expect(summary).toContain('WATCH: 1');
  });

  it('includes top signal details in the summary', () => {
    const signal = createSignal(convergence(), analysis());
    const summary = getSignalSummary([signal]);
    expect(summary).toContain('STRONG_BUY ETH (76/100)');
    expect(summary).toContain('Chains: ethereum, base');
    expect(summary).toContain('Net Flow: $1,000,000 | Buyers: 6');
  });

  it('handles missing risks and catalysts arrays from analysis', () => {
    const signal = createSignal(convergence(), analysis({ risks: [], catalysts: [] }));
    expect(signal.risks).toEqual([]);
    expect(signal.catalysts).toEqual([]);
  });
});
