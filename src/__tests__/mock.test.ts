import { describe, expect, it } from 'vitest';
import { getMockData } from '../lib/mock.js';

describe('getMockData', () => {
  it('returns ethereum netflow rows with expected fields', () => {
    const data = getMockData('research smart-money netflow', ['--chain', 'ethereum']) as any[];
    expect(data.length).toBeGreaterThan(0);
    expect(data[0]).toMatchObject({
      token_symbol: expect.any(String),
      token_address: expect.any(String),
      net_flow_24h_usd: expect.any(Number),
      net_flow_7d_usd: expect.any(Number),
      net_flow_30d_usd: expect.any(Number),
      trader_count: expect.any(Number),
      chain: 'ethereum',
    });
  });

  it('returns chain-specific netflow data for solana', () => {
    const data = getMockData('research smart-money netflow', ['--chain', 'solana']) as any[];
    expect(data[0]?.token_symbol).toBe('SOL');
  });

  it('returns dex trades with expected fields', () => {
    const data = getMockData('research smart-money dex-trades', ['--chain', 'ethereum']) as any[];
    expect(data[0]).toMatchObject({
      token_bought_symbol: expect.any(String),
      token_bought_address: expect.any(String),
      token_sold_symbol: expect.any(String),
      trade_value_usd: expect.any(Number),
      trader_address: expect.any(String),
      trader_address_label: expect.any(String),
      chain: 'ethereum',
    });
  });

  it('returns screener rows with pricing fields', () => {
    const data = getMockData('research token screener', ['--chain', 'ethereum']) as any[];
    expect(data[0]).toMatchObject({
      symbol: expect.any(String),
      price_usd: expect.any(String),
      change_24h: expect.any(String),
      volume_24h: expect.any(String),
      market_cap: expect.any(String),
    });
  });

  it('returns holdings as a subset of netflow data', () => {
    const data = getMockData('research smart-money holdings', ['--chain', 'ethereum']) as any[];
    expect(data).toHaveLength(3);
    expect(data[0]).toHaveProperty('net_flow_24h_usd');
  });

  it('returns account information', () => {
    expect(getMockData('account', [])).toEqual({
      plan: 'pro',
      credits_remaining: 470,
    });
  });

  it('returns token info using the requested token symbol', () => {
    expect(getMockData('research token info', ['--chain', 'ethereum', '--token', 'BTC'])).toMatchObject({
      symbol: 'BTC',
      price_usd: expect.any(String),
      market_cap: expect.any(String),
      volume_24h: expect.any(String),
    });
  });

  it('returns profiler label data', () => {
    expect(getMockData('research profiler labels', ['--address', '0xabc', '--chain', 'ethereum'])).toMatchObject({
      labels: expect.arrayContaining(['Smart Trader', 'Fund']),
      first_seen: expect.any(String),
    });
  });

  it('returns trade quote data', () => {
    expect(getMockData('trade quote', ['--chain', 'ethereum'])).toMatchObject({
      price: expect.any(String),
      price_impact: expect.any(String),
      gas_estimate: expect.any(String),
      route: expect.any(String),
    });
  });

  it('returns an empty array for unknown commands', () => {
    expect(getMockData('unknown command', [])).toEqual([]);
  });
});
