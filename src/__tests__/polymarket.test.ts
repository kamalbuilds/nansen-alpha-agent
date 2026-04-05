import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  matchTokenFromQuestion,
  extractSentiment,
  deriveSmartMoneySignal,
  calculateDivergence,
  fetchCryptoMarkets,
  type PolymarketPosition,
} from '../lib/polymarket.js';

function market(overrides: Partial<PolymarketPosition> = {}): PolymarketPosition {
  return {
    market_id: 'test-1',
    question: 'Will Bitcoin be above $120,000 by July 2026?',
    yes_price: 0.42,
    no_price: 0.58,
    volume_24h: 2_000_000,
    token_related: 'BTC',
    ...overrides,
  };
}

describe('polymarket', () => {
  describe('matchTokenFromQuestion', () => {
    it('matches Bitcoin mentions', () => {
      expect(matchTokenFromQuestion('Will Bitcoin hit $100k?')).toBe('BTC');
    });

    it('matches BTC abbreviation', () => {
      expect(matchTokenFromQuestion('BTC above $120,000 by July?')).toBe('BTC');
    });

    it('matches Ethereum', () => {
      expect(matchTokenFromQuestion('Will Ethereum reach $5,000?')).toBe('ETH');
    });

    it('matches ETH abbreviation', () => {
      expect(matchTokenFromQuestion('ETH price prediction for 2026')).toBe('ETH');
    });

    it('matches Solana', () => {
      expect(matchTokenFromQuestion('Solana above $300 by June?')).toBe('SOL');
    });

    it('matches Chainlink', () => {
      expect(matchTokenFromQuestion('Will Chainlink reach $50?')).toBe('LINK');
    });

    it('returns null for non-crypto questions', () => {
      expect(matchTokenFromQuestion('Will it rain tomorrow?')).toBeNull();
    });

    it('returns null for empty string', () => {
      expect(matchTokenFromQuestion('')).toBeNull();
    });

    it('is case insensitive', () => {
      expect(matchTokenFromQuestion('BITCOIN price above $200k?')).toBe('BTC');
    });

    it('does not match partial words (e.g. "method" should not match "eth")', () => {
      expect(matchTokenFromQuestion('What method will they use?')).toBeNull();
    });
  });

  describe('extractSentiment', () => {
    it('converts yes_price to percentage', () => {
      expect(extractSentiment(market({ yes_price: 0.72 }))).toBe(72);
    });

    it('returns 0 for yes_price of 0', () => {
      expect(extractSentiment(market({ yes_price: 0 }))).toBe(0);
    });

    it('returns 100 for yes_price of 1.0', () => {
      expect(extractSentiment(market({ yes_price: 1.0 }))).toBe(100);
    });

    it('rounds to nearest integer', () => {
      expect(extractSentiment(market({ yes_price: 0.555 }))).toBe(56);
    });
  });

  describe('deriveSmartMoneySignal', () => {
    it('positive netflow = bullish', () => {
      const result = deriveSmartMoneySignal({ net_flow_usd: 1_000_000, trader_count: 5 });
      expect(result.direction).toBe('bullish');
    });

    it('negative netflow = bearish', () => {
      const result = deriveSmartMoneySignal({ net_flow_usd: -500_000, trader_count: 3 });
      expect(result.direction).toBe('bearish');
    });

    it('zero netflow = bullish (neutral bias)', () => {
      const result = deriveSmartMoneySignal({ net_flow_usd: 0, trader_count: 0 });
      expect(result.direction).toBe('bullish');
      expect(result.confidence).toBe(0);
    });

    it('high netflow + many traders = high confidence', () => {
      const result = deriveSmartMoneySignal({ net_flow_usd: 3_000_000, trader_count: 10 });
      expect(result.confidence).toBeGreaterThanOrEqual(90);
    });

    it('low netflow + few traders = low confidence', () => {
      const result = deriveSmartMoneySignal({ net_flow_usd: 100_000, trader_count: 1 });
      expect(result.confidence).toBeLessThan(20);
    });

    it('caps confidence at 100', () => {
      const result = deriveSmartMoneySignal({ net_flow_usd: 10_000_000, trader_count: 20 });
      expect(result.confidence).toBeLessThanOrEqual(100);
    });
  });

  describe('calculateDivergence', () => {
    const netflows = [
      { token: 'ETH', net_flow_usd: 2_450_000, trader_count: 12 },
      { token: 'LINK', net_flow_usd: 560_000, trader_count: 5 },
      { token: 'SOL', net_flow_usd: -500_000, trader_count: 3 },
    ];

    const markets: PolymarketPosition[] = [
      market({
        market_id: 'eth-market',
        question: 'Will Ethereum reach $5,000?',
        yes_price: 0.35,
        no_price: 0.65,
        token_related: 'ETH',
      }),
      market({
        market_id: 'link-market',
        question: 'Will Chainlink reach $50?',
        yes_price: 0.28,
        no_price: 0.72,
        token_related: 'LINK',
      }),
      market({
        market_id: 'sol-market',
        question: 'Solana above $300?',
        yes_price: 0.75,
        no_price: 0.25,
        token_related: 'SOL',
      }),
    ];

    it('produces one divergence per matched token', () => {
      const result = calculateDivergence(netflows, markets);
      expect(result).toHaveLength(3);
    });

    it('sorts by divergence_score descending', () => {
      const result = calculateDivergence(netflows, markets);
      for (let i = 1; i < result.length; i++) {
        expect(result[i - 1].divergence_score).toBeGreaterThanOrEqual(result[i].divergence_score);
      }
    });

    it('identifies ETH as bullish SM with bearish crowd = high divergence', () => {
      const result = calculateDivergence(netflows, markets);
      const eth = result.find((d) => d.token === 'ETH')!;
      expect(eth.smart_money_direction).toBe('bullish');
      expect(eth.polymarket_sentiment).toBe(35);
      expect(eth.divergence_score).toBeGreaterThan(30);
    });

    it('identifies SOL as bearish SM with bullish crowd = divergence', () => {
      const result = calculateDivergence(netflows, markets);
      const sol = result.find((d) => d.token === 'SOL')!;
      expect(sol.smart_money_direction).toBe('bearish');
      expect(sol.polymarket_sentiment).toBe(75);
      expect(sol.divergence_score).toBeGreaterThan(20);
    });

    it('returns empty when no tokens match', () => {
      const result = calculateDivergence(
        [{ token: 'DOGE', net_flow_usd: 100_000, trader_count: 2 }],
        markets,
      );
      expect(result).toHaveLength(0);
    });

    it('returns empty for empty inputs', () => {
      expect(calculateDivergence([], [])).toEqual([]);
    });

    it('uses highest-volume market when multiple markets exist for same token', () => {
      const multiMarkets = [
        market({ market_id: 'eth-low', token_related: 'ETH', volume_24h: 100, question: 'Low vol ETH market' }),
        market({ market_id: 'eth-high', token_related: 'ETH', volume_24h: 5_000_000, question: 'High vol ETH market' }),
      ];
      const result = calculateDivergence(
        [{ token: 'ETH', net_flow_usd: 1_000_000, trader_count: 5 }],
        multiMarkets,
      );
      expect(result[0].market_question).toBe('High vol ETH market');
    });

    it('includes explanation text in each divergence', () => {
      const result = calculateDivergence(netflows, markets);
      for (const d of result) {
        expect(d.explanation).toBeTruthy();
        expect(d.explanation.length).toBeGreaterThan(20);
      }
    });

    it('all scores are between 0 and 100', () => {
      const result = calculateDivergence(netflows, markets);
      for (const d of result) {
        expect(d.divergence_score).toBeGreaterThanOrEqual(0);
        expect(d.divergence_score).toBeLessThanOrEqual(100);
        expect(d.smart_money_confidence).toBeGreaterThanOrEqual(0);
        expect(d.smart_money_confidence).toBeLessThanOrEqual(100);
        expect(d.polymarket_sentiment).toBeGreaterThanOrEqual(0);
        expect(d.polymarket_sentiment).toBeLessThanOrEqual(100);
      }
    });

    it('when SM and crowd fully agree, divergence is low', () => {
      const agreeing = calculateDivergence(
        [{ token: 'ETH', net_flow_usd: 0, trader_count: 0 }],
        [market({ token_related: 'ETH', yes_price: 0.50 })],
      );
      expect(agreeing[0].divergence_score).toBeLessThan(10);
    });
  });

  describe('fetchCryptoMarkets (mock mode)', () => {
    beforeEach(() => {
      vi.stubEnv('NANSEN_MOCK', 'true');
    });

    it('returns mock data in mock mode', async () => {
      const markets = await fetchCryptoMarkets();
      expect(markets.length).toBeGreaterThan(0);
      expect(markets[0].market_id).toContain('mock');
    });

    it('mock data includes ETH and LINK markets', async () => {
      const markets = await fetchCryptoMarkets();
      const tokens = markets.map((m) => m.token_related);
      expect(tokens).toContain('ETH');
      expect(tokens).toContain('LINK');
    });

    it('mock markets have valid price ranges', async () => {
      const markets = await fetchCryptoMarkets();
      for (const m of markets) {
        expect(m.yes_price).toBeGreaterThanOrEqual(0);
        expect(m.yes_price).toBeLessThanOrEqual(1);
        expect(m.no_price).toBeGreaterThanOrEqual(0);
        expect(m.no_price).toBeLessThanOrEqual(1);
      }
    });
  });
});
