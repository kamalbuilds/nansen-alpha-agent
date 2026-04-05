import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  classifyRole,
  getCallCount,
  getEntries,
  getTelemetrySummary,
  getUptimeSeconds,
  recordCall,
  resetTelemetry,
} from '../lib/telemetry.js';

describe('telemetry', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
    resetTelemetry();
  });

  afterEach(() => {
    resetTelemetry();
    vi.useRealTimers();
  });

  it('records calls with a timestamp', () => {
    recordCall({
      endpoint: 'research smart-money netflow',
      method: 'EXEC',
      latency_ms: 12,
      status: '200',
      cache: 'MISS',
      role: 'SM Netflow',
      chain: 'ethereum',
    });

    const [entry] = getEntries();
    expect(entry.timestamp).toBe(Date.now());
    expect(entry.endpoint).toBe('research smart-money netflow');
  });

  it('returns the number of calls recorded', () => {
    recordCall({
      endpoint: 'a',
      method: 'EXEC',
      latency_ms: 1,
      status: '200',
      cache: 'MISS',
      role: 'Other',
    });
    recordCall({
      endpoint: 'b',
      method: 'STREAM',
      latency_ms: 2,
      status: '200',
      cache: 'HIT',
      role: 'Other',
    });
    expect(getCallCount()).toBe(2);
  });

  it('returns a copy of the entries array', () => {
    recordCall({
      endpoint: 'a',
      method: 'EXEC',
      latency_ms: 1,
      status: '200',
      cache: 'MISS',
      role: 'Other',
    });
    const entries = getEntries();
    entries.push({
      endpoint: 'mutated',
      method: 'EXEC',
      latency_ms: 1,
      status: '200',
      cache: 'MISS',
      role: 'Other',
      timestamp: Date.now(),
    });

    expect(getEntries()).toHaveLength(1);
  });

  it('resets telemetry state', () => {
    recordCall({
      endpoint: 'a',
      method: 'EXEC',
      latency_ms: 1,
      status: '200',
      cache: 'MISS',
      role: 'Other',
    });
    resetTelemetry();
    expect(getEntries()).toEqual([]);
    expect(getCallCount()).toBe(0);
  });

  it('tracks uptime in seconds', () => {
    vi.advanceTimersByTime(2500);
    expect(getUptimeSeconds()).toBe(2);
  });

  it('summarizes calls by role and chain', () => {
    recordCall({
      endpoint: 'a',
      method: 'EXEC',
      latency_ms: 10,
      status: '200',
      cache: 'HIT',
      role: 'SM Netflow',
      chain: 'ethereum',
    });
    recordCall({
      endpoint: 'b',
      method: 'EXEC',
      latency_ms: 30,
      status: '200',
      cache: 'MISS',
      role: 'SM Netflow',
      chain: 'base',
    });
    recordCall({
      endpoint: 'c',
      method: 'EXEC',
      latency_ms: 20,
      status: '200',
      cache: 'N/A',
      role: 'Other',
    });

    expect(getTelemetrySummary()).toMatchObject({
      totalCalls: 3,
      byRole: { 'SM Netflow': 2, Other: 1 },
      byChain: { ethereum: 1, base: 1 },
      avgLatency: 20,
      cacheHitRate: 50,
    });
  });

  it('returns zeroed summary metrics for empty telemetry', () => {
    expect(getTelemetrySummary()).toMatchObject({
      totalCalls: 0,
      byRole: {},
      byChain: {},
      avgLatency: 0,
      cacheHitRate: 0,
    });
  });

  it('classifies known endpoint roles', () => {
    expect(classifyRole('research smart-money netflow')).toBe('SM Netflow');
    expect(classifyRole('research token screener')).toBe('Token Screener');
    expect(classifyRole('trade execute')).toBe('Trade Exec');
  });

  it('falls back to Other for unknown commands', () => {
    expect(classifyRole('unknown command')).toBe('Other');
  });

  it('resets uptime when telemetry is reset', () => {
    vi.advanceTimersByTime(5000);
    resetTelemetry();
    expect(getUptimeSeconds()).toBe(0);
  });
});
