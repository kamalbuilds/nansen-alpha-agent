import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchNetflow = vi.fn();
const fetchDexTrades = vi.fn();
const fetchSmHoldings = vi.fn();
const fetchTokenScreener = vi.fn();
const fetchTokenInfo = vi.fn();

vi.mock('../lib/nansen.js', () => ({
  fetchNetflow,
  fetchDexTrades,
  fetchSmHoldings,
  fetchTokenScreener,
  fetchTokenInfo,
  SUPPORTED_CHAINS: ['ethereum', 'solana', 'base', 'arbitrum', 'polygon', 'optimism', 'avalanche', 'bnb'],
}));

describe('scanner', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  it('scans a chain and returns successful responses', async () => {
    fetchNetflow.mockResolvedValue({ success: true, data: { data: [{ symbol: 'ETH' }] } });
    fetchDexTrades.mockResolvedValue({ success: true, data: { data: [{ symbol: 'ETH', side: 'buy' }] } });
    fetchTokenScreener.mockResolvedValue({ success: true, data: { data: [{ symbol: 'ETH' }] } });

    const { scanChain } = await import('../lib/scanner.js');
    const result = await scanChain('ethereum');

    expect(result.chain).toBe('ethereum');
    expect(result.netflow).toEqual([{ symbol: 'ETH' }]);
    expect(result.dexTrades).toEqual([{ symbol: 'ETH', side: 'buy' }]);
    expect(result.topTokens).toEqual([{ symbol: 'ETH' }]);
    expect(result.scannedAt).toBe(Date.now());
  });

  it('returns empty arrays when responses are unsuccessful', async () => {
    fetchNetflow.mockResolvedValue({ success: false });
    fetchDexTrades.mockResolvedValue({ success: false });
    fetchTokenScreener.mockResolvedValue({ success: false });

    const { scanChain } = await import('../lib/scanner.js');
    const result = await scanChain('base');

    expect(result.netflow).toEqual([]);
    expect(result.dexTrades).toEqual([]);
    expect(result.topTokens).toEqual([]);
  });

  it('returns empty arrays when fetches reject', async () => {
    fetchNetflow.mockRejectedValue(new Error('netflow failed'));
    fetchDexTrades.mockRejectedValue(new Error('dex failed'));
    fetchTokenScreener.mockRejectedValue(new Error('screener failed'));

    const { scanChain } = await import('../lib/scanner.js');
    const result = await scanChain('solana');

    expect(result.netflow).toEqual([]);
    expect(result.dexTrades).toEqual([]);
    expect(result.topTokens).toEqual([]);
  });

  it('passes the expected arguments to the nansen fetchers', async () => {
    fetchNetflow.mockResolvedValue({ success: true, data: { data: [] } });
    fetchDexTrades.mockResolvedValue({ success: true, data: { data: [] } });
    fetchTokenScreener.mockResolvedValue({ success: true, data: { data: [] } });

    const { scanChain } = await import('../lib/scanner.js');
    await scanChain('arbitrum');

    expect(fetchNetflow).toHaveBeenCalledWith('arbitrum', 20);
    expect(fetchDexTrades).toHaveBeenCalledWith('arbitrum', 20);
    expect(fetchTokenScreener).toHaveBeenCalledWith('arbitrum', '24h', 20);
  });

  it('scans all supported chains by default', async () => {
    fetchNetflow.mockResolvedValue({ success: true, data: { data: [] } });
    fetchDexTrades.mockResolvedValue({ success: true, data: { data: [] } });
    fetchTokenScreener.mockResolvedValue({ success: true, data: { data: [] } });

    const { scanAllChains } = await import('../lib/scanner.js');
    const results = await scanAllChains();

    expect(results).toHaveLength(8);
    expect(results[0]?.chain).toBe('ethereum');
    expect(fetchNetflow).toHaveBeenCalledTimes(8);
  });

  it('scans only the requested chains when provided', async () => {
    fetchNetflow.mockResolvedValue({ success: true, data: { data: [] } });
    fetchDexTrades.mockResolvedValue({ success: true, data: { data: [] } });
    fetchTokenScreener.mockResolvedValue({ success: true, data: { data: [] } });

    const { scanAllChains } = await import('../lib/scanner.js');
    const results = await scanAllChains(['ethereum', 'base']);

    expect(results.map(result => result.chain)).toEqual(['ethereum', 'base']);
  });

  it('skips failed scanChain results in scanAllChains', async () => {
    fetchNetflow.mockImplementation(async (chain: string) => {
      if (chain === 'base') throw new Error('boom');
      return { success: true, data: { data: [] } };
    });
    fetchDexTrades.mockResolvedValue({ success: true, data: { data: [] } });
    fetchTokenScreener.mockResolvedValue({ success: true, data: { data: [] } });

    const { scanAllChains } = await import('../lib/scanner.js');
    const results = await scanAllChains(['ethereum', 'base', 'solana']);

    expect(results.map(result => result.chain)).toEqual(['ethereum', 'base', 'solana']);
  });

  it('aggregates netflow and dex buys into accumulations', async () => {
    const { detectAccumulations } = await import('../lib/scanner.js');
    const results = detectAccumulations([
      {
        chain: 'ethereum',
        netflow: [{ token_symbol: 'ETH', token_address: '0xeth', net_flow_24h_usd: 1000, trader_count: 2 }],
        dexTrades: [{ token_bought_symbol: 'ETH', token_bought_address: '0xeth', trade_value_usd: 250 }],
        topTokens: [],
        scannedAt: 1,
      },
      {
        chain: 'base',
        netflow: [{ token_symbol: 'ETH', token_address: '0xeth', net_flow_24h_usd: 500, trader_count: 3 }],
        dexTrades: [{ token_bought_symbol: 'ETH', token_bought_address: '0xeth', trade_value_usd: 100 }],
        topTokens: [],
        scannedAt: 2,
      },
    ]);

    expect(results[0]).toMatchObject({
      symbol: 'ETH',
      chains: ['ethereum', 'base'],
      totalNetflow: 1500,
      totalBuyVolume: 350,
      smartMoneyBuyers: 7,
    });
  });

  it('includes negative netflow (outflows are signals too)', async () => {
    const { detectAccumulations } = await import('../lib/scanner.js');
    const results = detectAccumulations([
      {
        chain: 'ethereum',
        netflow: [{ token_symbol: 'ETH', token_address: '0xeth', net_flow_24h_usd: -100, trader_count: 2 }],
        dexTrades: [],
        topTokens: [],
        scannedAt: 1,
      },
    ]);

    expect(results).toHaveLength(1);
    expect(results[0]?.totalNetflow).toBe(-100);
  });

  it('aggregates all dex buy trades by bought token', async () => {
    const { detectAccumulations } = await import('../lib/scanner.js');
    const results = detectAccumulations([
      {
        chain: 'ethereum',
        netflow: [],
        dexTrades: [
          { token_bought_symbol: 'ETH', token_bought_address: '0xeth', trade_value_usd: 200 },
          { token_bought_symbol: 'ETH', token_bought_address: '0xeth', trade_value_usd: 500 },
        ],
        topTokens: [],
        scannedAt: 1,
      },
    ]);

    expect(results[0]?.totalBuyVolume).toBe(700);
  });

  it('sorts accumulations by chain count before absolute netflow', async () => {
    const { detectAccumulations } = await import('../lib/scanner.js');
    const results = detectAccumulations([
      {
        chain: 'ethereum',
        netflow: [{ token_symbol: 'AAA', token_address: 'aaa', net_flow_24h_usd: 100, trader_count: 1 }],
        dexTrades: [],
        topTokens: [],
        scannedAt: 1,
      },
      {
        chain: 'base',
        netflow: [
          { token_symbol: 'BBB', token_address: 'bbb', net_flow_24h_usd: 200, trader_count: 1 },
          { token_symbol: 'AAA', token_address: 'aaa', net_flow_24h_usd: 100, trader_count: 1 },
        ],
        dexTrades: [],
        topTokens: [],
        scannedAt: 2,
      },
    ]);

    expect(results.map(result => result.symbol)).toEqual(['AAA', 'BBB']);
  });

  it('falls back to 7d/30d flow when 24h is zero', async () => {
    const { detectAccumulations } = await import('../lib/scanner.js');
    const results = detectAccumulations([
      {
        chain: 'ethereum',
        netflow: [{ token_symbol: 'LINK', token_address: '0xlink', net_flow_24h_usd: 0, net_flow_7d_usd: 0, net_flow_30d_usd: 400, trader_count: 2 }],
        dexTrades: [],
        topTokens: [],
        scannedAt: 1,
      },
    ]);

    expect(results[0]).toMatchObject({
      symbol: 'LINK',
      token: '0xlink',
      totalNetflow: 400,
    });
  });
});
