import { beforeEach, describe, expect, it, vi } from 'vitest';

const writeFile = vi.fn();
const readFile = vi.fn();
const mkdir = vi.fn();
const fetchTokenInfo = vi.fn();
const isMockMode = vi.fn();

vi.mock('node:fs/promises', () => ({
  writeFile,
  readFile,
  mkdir,
}));

vi.mock('../lib/nansen.js', () => ({
  fetchTokenInfo,
  isMockMode,
}));

describe('tracker', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-04T00:00:00.000Z'));
    mkdir.mockResolvedValue(undefined);
    writeFile.mockResolvedValue(undefined);
    isMockMode.mockReturnValue(false);
  });

  async function loadTracker() {
    return import('../lib/tracker.js');
  }

  function signal(overrides: Record<string, unknown> = {}) {
    return {
      id: 'signal-eth-1',
      symbol: 'ETH',
      chains: ['ethereum'],
      convergenceScore: 80,
      aiConviction: 70,
      compositeScore: 76,
      classification: 'STRONG_BUY',
      thesis: 'ETH thesis',
      risks: ['risk'],
      catalysts: ['cat'],
      timeHorizon: '72h',
      historicalPattern: 'pattern',
      netflowUsd: 1_000_000,
      buyVolumeUsd: 200_000,
      smartMoneyBuyers: 5,
      detectedAt: Date.now() - 80 * 60 * 60 * 1000,
      analyzedAt: Date.now() - 79 * 60 * 60 * 1000,
      ...overrides,
    };
  }

  it('loads history from disk when the file exists', async () => {
    readFile.mockResolvedValue(JSON.stringify([{ id: 'stored', outcome: 'WIN' }]));
    const tracker = await loadTracker();
    await tracker.loadHistory();
    expect(tracker.getSignalHistory()).toEqual([{ id: 'stored', outcome: 'WIN' }]);
  });

  it('falls back to an empty history when reading fails', async () => {
    readFile.mockRejectedValue(new Error('missing'));
    const tracker = await loadTracker();
    await tracker.loadHistory();
    expect(tracker.getSignalHistory()).toEqual([]);
  });

  it('saves history to disk', async () => {
    readFile.mockResolvedValue('[]');
    fetchTokenInfo.mockResolvedValue({ success: true, data: { data: { price_usd: '100' } } });
    const tracker = await loadTracker();
    await tracker.loadHistory();
    await tracker.trackSignal(signal());

    expect(mkdir).toHaveBeenCalled();
    expect(writeFile).toHaveBeenCalledWith(expect.stringContaining('signal-history.json'), expect.any(String));
  });

  it('tracks a signal with pending outcome', async () => {
    readFile.mockResolvedValue('[]');
    fetchTokenInfo.mockResolvedValue({ success: true, data: { data: { price_usd: '100' } } });
    const tracker = await loadTracker();
    await tracker.loadHistory();

    const tracked = await tracker.trackSignal(signal());
    expect(tracked.outcome).toBe('PENDING');
    expect(tracked.priceAtDetection).toBe(100);
    expect(tracker.getSignalHistory()).toHaveLength(1);
  });

  it('continues tracking without a detection price when price fetch fails', async () => {
    readFile.mockResolvedValue('[]');
    fetchTokenInfo.mockRejectedValue(new Error('api down'));
    const tracker = await loadTracker();
    await tracker.loadHistory();

    const tracked = await tracker.trackSignal(signal());
    expect(tracked.priceAtDetection).toBeUndefined();
    expect(tracked.outcome).toBe('PENDING');
  });

  it('uses the first chain when fetching token info during tracking', async () => {
    readFile.mockResolvedValue('[]');
    fetchTokenInfo.mockResolvedValue({ success: true, data: { data: { price_usd: '100' } } });
    const tracker = await loadTracker();
    await tracker.loadHistory();
    await tracker.trackSignal(signal({ chains: ['base', 'ethereum'] }));
    expect(fetchTokenInfo).toHaveBeenCalledWith('base', 'ETH');
  });

  it('updates 24h and 72h performance and marks a winning signal', async () => {
    readFile.mockResolvedValue('[]');
    fetchTokenInfo
      .mockResolvedValueOnce({ success: true, data: { data: { price_usd: '100' } } })
      .mockResolvedValueOnce({ success: true, data: { data: { price_usd: '120' } } })
      .mockResolvedValueOnce({ success: true, data: { data: { price_usd: '130' } } });
    const tracker = await loadTracker();
    await tracker.loadHistory();
    await tracker.trackSignal(signal());

    const updated = await tracker.checkSignalPerformance();
    const [stored] = tracker.getSignalHistory();
    expect(updated).toBe(3);
    expect(stored.priceAfter24h).toBe(120);
    expect(stored.returnPct24h).toBe(20);
    expect(stored.priceAfter72h).toBe(130);
    expect(stored.returnPct72h).toBe(30);
    expect(stored.outcome).toBe('WIN');
  });

  it('marks a signal as LOSS when 72h return is negative', async () => {
    readFile.mockResolvedValue('[]');
    fetchTokenInfo
      .mockResolvedValueOnce({ success: true, data: { data: { price_usd: '100' } } })
      .mockResolvedValueOnce({ success: true, data: { data: { price_usd: '95' } } })
      .mockResolvedValueOnce({ success: true, data: { data: { price_usd: '80' } } });
    const tracker = await loadTracker();
    await tracker.loadHistory();
    await tracker.trackSignal(signal());

    await tracker.checkSignalPerformance();
    expect(tracker.getSignalHistory()[0]?.outcome).toBe('LOSS');
  });

  it('skips performance checks for signals without a detection price', async () => {
    readFile.mockResolvedValue('[]');
    fetchTokenInfo.mockRejectedValue(new Error('no price'));
    const tracker = await loadTracker();
    await tracker.loadHistory();
    await tracker.trackSignal(signal());

    expect(await tracker.checkSignalPerformance()).toBe(0);
  });

  it('returns zeroed performance stats for empty history', async () => {
    readFile.mockResolvedValue('[]');
    const tracker = await loadTracker();
    await tracker.loadHistory();
    expect(tracker.getPerformanceStats()).toEqual({
      totalSignals: 0,
      resolved: 0,
      pending: 0,
      wins: 0,
      losses: 0,
      winRate: 0,
      avgReturn24h: 0,
      avgReturn72h: 0,
      strongBuyWinRate: 0,
      buyWinRate: 0,
    });
  });

  it('computes aggregate performance stats from history', async () => {
    readFile.mockResolvedValue(JSON.stringify([
      { ...signal({ id: 'a', classification: 'STRONG_BUY' }), outcome: 'WIN', returnPct24h: 10, returnPct72h: 15 },
      { ...signal({ id: 'b', classification: 'BUY' }), outcome: 'LOSS', returnPct24h: -5, returnPct72h: -10 },
      { ...signal({ id: 'c', classification: 'BUY' }), outcome: 'PENDING' },
    ]));
    const tracker = await loadTracker();
    await tracker.loadHistory();

    expect(tracker.getPerformanceStats()).toEqual({
      totalSignals: 3,
      resolved: 2,
      pending: 1,
      wins: 1,
      losses: 1,
      winRate: 50,
      avgReturn24h: 2.5,
      avgReturn72h: 2.5,
      strongBuyWinRate: 100,
      buyWinRate: 0,
    });
  });

  it('returns recent signals within the requested window', async () => {
    readFile.mockResolvedValue(JSON.stringify([
      signal({ id: 'recent', detectedAt: Date.now() - 2 * 60 * 60 * 1000 }),
      signal({ id: 'old', detectedAt: Date.now() - 30 * 60 * 60 * 1000 }),
    ]));
    const tracker = await loadTracker();
    await tracker.loadHistory();

    expect(tracker.getRecentSignals(24).map(item => item.id)).toEqual(['recent']);
  });
});
