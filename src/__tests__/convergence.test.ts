import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  detectConvergence,
  formatConvergenceForAI,
} from '../lib/convergence.js';
import type { TokenAccumulation } from '../lib/scanner.js';

function accumulation(overrides: Partial<TokenAccumulation> = {}): TokenAccumulation {
  return {
    token: '0xeth',
    symbol: 'ETH',
    chains: ['ethereum', 'base'],
    totalNetflow: 1_200_000,
    totalBuyVolume: 500_000,
    smartMoneyBuyers: 6,
    firstSeenAt: 1,
    ...overrides,
  };
}

describe('convergence', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  it('detects a convergence signal for tokens on multiple chains', () => {
    const [signal] = detectConvergence([accumulation()]);
    expect(signal).toMatchObject({
      token: '0xeth',
      symbol: 'ETH',
      chains: ['ethereum', 'base'],
      netflowUsd: 1_200_000,
      buyVolumeUsd: 500_000,
      smartMoneyBuyers: 6,
    });
  });

  it('skips tokens seen on only one chain', () => {
    expect(detectConvergence([accumulation({ chains: ['ethereum'] })])).toEqual([]);
  });

  it('keeps baseline two-chain signals at LOW instead of filtering them out', () => {
    const [signal] = detectConvergence([
      accumulation({
        chains: ['ethereum', 'base'],
        totalNetflow: 0,
        totalBuyVolume: 0,
        smartMoneyBuyers: 0,
      }),
    ]);
    expect(signal.classification).toBe('LOW');
    expect(signal.convergenceScore).toBe(20);
  });

  it('classifies high-scoring signals as EXTREME', () => {
    const [signal] = detectConvergence([
      accumulation({
        chains: ['ethereum', 'base', 'solana', 'arbitrum', 'optimism'],
        totalNetflow: 9_000_000,
        totalBuyVolume: 5_000_000,
        smartMoneyBuyers: 10,
      }),
    ]);
    expect(signal.classification).toBe('EXTREME');
    expect(signal.convergenceScore).toBeGreaterThanOrEqual(80);
  });

  it('classifies midrange scores as HIGH', () => {
    const [signal] = detectConvergence([
      accumulation({
        chains: ['ethereum', 'base', 'solana'],
        totalNetflow: 2_000_000,
        totalBuyVolume: 200_000,
        smartMoneyBuyers: 7,
      }),
    ]);
    expect(signal.classification).toBe('HIGH');
  });

  it('classifies moderate scores correctly', () => {
    const [signal] = detectConvergence([
      accumulation({
        totalNetflow: 100_000,
        totalBuyVolume: 0,
        smartMoneyBuyers: 1,
      }),
    ]);
    expect(signal.classification).toBe('MODERATE');
  });

  it('classifies lower scores as LOW', () => {
    const [signal] = detectConvergence([
      accumulation({
        totalNetflow: 100,
        totalBuyVolume: 0,
        smartMoneyBuyers: 0,
      }),
    ]);
    expect(signal.classification).toBe('LOW');
  });

  it('sorts signals by descending convergence score', () => {
    const signals = detectConvergence([
      accumulation({ symbol: 'AAA', token: 'aaa', totalNetflow: 2_000 }),
      accumulation({
        symbol: 'BBB',
        token: 'bbb',
        chains: ['ethereum', 'base', 'solana'],
        totalNetflow: 4_000_000,
        smartMoneyBuyers: 9,
      }),
    ]);
    expect(signals.map(signal => signal.symbol)).toEqual(['BBB', 'AAA']);
  });

  it('includes the symbol and chain list in the reason', () => {
    const [signal] = detectConvergence([accumulation()]);
    expect(signal.reason).toContain('ETH detected on 2 chains (ethereum, base)');
  });

  it('formats million-dollar netflow in the reason', () => {
    const [signal] = detectConvergence([accumulation({ totalNetflow: 2_500_000 })]);
    expect(signal.reason).toContain('$2.5M net inflow from smart money');
  });

  it('formats thousand-dollar netflow in the reason', () => {
    const [signal] = detectConvergence([accumulation({ totalNetflow: 25_000 })]);
    expect(signal.reason).toContain('$25K net inflow from smart money');
  });

  it('mentions the number of smart money buyers when above threshold', () => {
    const [signal] = detectConvergence([accumulation({ smartMoneyBuyers: 8 })]);
    expect(signal.reason).toContain('8 independent smart money wallets accumulating');
  });

  it('adds the strong-pattern explanation for high scores', () => {
    const [signal] = detectConvergence([
      accumulation({
        chains: ['ethereum', 'base', 'solana'],
        totalNetflow: 3_000_000,
        totalBuyVolume: 1_000_000,
        smartMoneyBuyers: 9,
      }),
    ]);
    expect(signal.reason).toContain('Strong cross-chain accumulation pattern');
  });

  it('formats an empty report when there are no signals', () => {
    expect(formatConvergenceForAI([])).toBe('No cross-chain convergence signals detected in this scan.');
  });

  it('formats a report with score, flow, and buyers', () => {
    const [signal] = detectConvergence([accumulation()]);
    const output = formatConvergenceForAI([signal]);
    expect(output).toContain('Cross-Chain Convergence Report');
    expect(output).toContain('Token: ETH');
    expect(output).toContain('Score:');
    expect(output).toContain('SM Buyers: 6');
  });
});
