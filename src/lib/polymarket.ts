/**
 * Polymarket Divergence Engine
 *
 * Fetches prediction market data from Polymarket's public Gamma API,
 * maps crypto-related markets to tokens, and calculates divergence
 * between smart money on-chain activity (Nansen) and crowd sentiment.
 */

const GAMMA_API = 'https://gamma-api.polymarket.com';

// Tokens we track and their keyword patterns for matching Polymarket questions
const TOKEN_KEYWORDS: Record<string, string[]> = {
  BTC: ['bitcoin', 'btc'],
  ETH: ['ethereum', 'eth', 'ether'],
  SOL: ['solana', 'sol'],
  LINK: ['chainlink', 'link'],
  AVAX: ['avalanche', 'avax'],
  MATIC: ['polygon', 'matic'],
  ARB: ['arbitrum', 'arb'],
  OP: ['optimism'],
  BNB: ['bnb', 'binance coin'],
  UNI: ['uniswap', 'uni'],
  AAVE: ['aave'],
  DOGE: ['dogecoin', 'doge'],
  XRP: ['ripple', 'xrp'],
  ADA: ['cardano', 'ada'],
  DOT: ['polkadot', 'dot'],
  PEPE: ['pepe'],
};

export interface PolymarketPosition {
  market_id: string;
  question: string;
  yes_price: number;
  no_price: number;
  volume_24h: number;
  token_related: string;
}

export interface Divergence {
  token: string;
  smart_money_direction: 'bullish' | 'bearish';
  smart_money_confidence: number;
  polymarket_sentiment: number;
  divergence_score: number;
  market_question: string;
  explanation: string;
}

interface GammaMarket {
  id: string;
  question: string;
  outcomes: string[];
  outcomePrices: string[];
  volume24hr?: string;
  volume?: string;
  active: boolean;
  closed: boolean;
}

/**
 * Match a market question to a crypto token symbol.
 * Returns null if no match found.
 */
export function matchTokenFromQuestion(question: string): string | null {
  const lower = question.toLowerCase();
  for (const [symbol, keywords] of Object.entries(TOKEN_KEYWORDS)) {
    for (const kw of keywords) {
      // Word boundary check: keyword must be preceded/followed by non-alpha
      const regex = new RegExp(`(?:^|[^a-z])${kw}(?:[^a-z]|$)`, 'i');
      if (regex.test(lower)) {
        return symbol;
      }
    }
  }
  return null;
}

/**
 * Extract a bullish sentiment score (0-100) from a Polymarket market.
 *
 * For price-prediction markets ("Will X be above $Y?"), the yes_price
 * directly represents the crowd's probability the token hits that target,
 * which we interpret as bullish sentiment.
 *
 * For general crypto markets, yes_price is the probability of the positive
 * outcome happening.
 */
export function extractSentiment(market: PolymarketPosition): number {
  return Math.round(market.yes_price * 100);
}

/**
 * Derive smart money direction and confidence from Nansen netflow data.
 *
 * Positive net_flow_usd = wallets accumulating = bullish
 * Negative net_flow_usd = wallets distributing = bearish
 *
 * Confidence is scaled by magnitude and trader count:
 *   base = min(|netflow| / 2M, 1.0) * 60
 *   trader_bonus = min(trader_count / 8, 1.0) * 40
 */
export function deriveSmartMoneySignal(netflow: {
  net_flow_usd: number;
  trader_count: number;
}): { direction: 'bullish' | 'bearish'; confidence: number } {
  const direction = netflow.net_flow_usd >= 0 ? 'bullish' : 'bearish';
  const absFlow = Math.abs(netflow.net_flow_usd);
  const baseFactor = Math.min(absFlow / 2_000_000, 1.0) * 60;
  const traderBonus = Math.min(netflow.trader_count / 8, 1.0) * 40;
  const confidence = Math.round(Math.min(baseFactor + traderBonus, 100));
  return { direction, confidence };
}

/**
 * Fetch active crypto-related markets from Polymarket's Gamma API.
 * Searches through paginated results and filters for crypto token mentions.
 */
export async function fetchCryptoMarkets(): Promise<PolymarketPosition[]> {
  const IS_MOCK = process.env.NANSEN_MOCK === 'true';

  if (IS_MOCK) {
    return getMockPolymarketData();
  }

  const positions: PolymarketPosition[] = [];
  const seenIds = new Set<string>();
  const pageSize = 100;
  const maxPages = 5; // Cap at 500 markets to avoid excessive requests

  for (let page = 0; page < maxPages; page++) {
    const url = `${GAMMA_API}/markets?limit=${pageSize}&offset=${page * pageSize}&active=true&closed=false`;

    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      if (page === 0) {
        throw new Error(`Polymarket API error: ${response.status} ${response.statusText}`);
      }
      break; // Partial results are acceptable for subsequent pages
    }

    const markets: GammaMarket[] = await response.json();

    if (markets.length === 0) break;

    for (const market of markets) {
      if (seenIds.has(market.id)) continue;
      seenIds.add(market.id);

      const token = matchTokenFromQuestion(market.question);
      if (!token) continue;

      const prices = market.outcomePrices || [];
      const yesPrice = parseFloat(prices[0] || '0');
      const noPrice = parseFloat(prices[1] || '0');
      const vol24h = parseFloat(market.volume24hr || '0');

      positions.push({
        market_id: market.id,
        question: market.question,
        yes_price: yesPrice,
        no_price: noPrice,
        volume_24h: vol24h,
        token_related: token,
      });
    }

    // If we got fewer results than page size, no more pages
    if (markets.length < pageSize) break;
  }

  return positions;
}

/**
 * Calculate divergence between Nansen smart money netflows and Polymarket crowd sentiment.
 *
 * Algorithm:
 * 1. For each token with both netflow data and a Polymarket market, compare signals
 * 2. Smart money direction: positive netflow = bullish, negative = bearish
 * 3. Polymarket sentiment: yes_price as percentage (50 = neutral)
 * 4. Divergence = weighted difference between the two signals
 * 5. Score 0-100 where 100 = maximum disagreement
 */
export function calculateDivergence(
  netflows: Array<{ token: string; net_flow_usd: number; trader_count: number }>,
  markets: PolymarketPosition[],
): Divergence[] {
  const divergences: Divergence[] = [];

  // Index markets by token (use highest-volume market per token)
  const marketByToken = new Map<string, PolymarketPosition>();
  for (const market of markets) {
    const existing = marketByToken.get(market.token_related);
    if (!existing || market.volume_24h > existing.volume_24h) {
      marketByToken.set(market.token_related, market);
    }
  }

  for (const flow of netflows) {
    const market = marketByToken.get(flow.token);
    if (!market) continue;

    const { direction, confidence } = deriveSmartMoneySignal(flow);
    const polymarketSentiment = extractSentiment(market);

    // Convert SM direction + confidence to a 0-100 sentiment scale
    // bullish @ 80% confidence = 80, bearish @ 80% confidence = 20
    const smSentiment = direction === 'bullish' ? 50 + confidence / 2 : 50 - confidence / 2;

    // Divergence: absolute difference between the two sentiment readings
    // Normalized to 0-100 scale (max possible difference is 100)
    const rawDivergence = Math.abs(smSentiment - polymarketSentiment);
    const divergenceScore = Math.round(Math.min(rawDivergence * 2, 100));

    const explanation = generateExplanation(
      flow.token,
      direction,
      confidence,
      polymarketSentiment,
      divergenceScore,
      market.question,
    );

    divergences.push({
      token: flow.token,
      smart_money_direction: direction,
      smart_money_confidence: confidence,
      polymarket_sentiment: polymarketSentiment,
      divergence_score: divergenceScore,
      market_question: market.question,
      explanation,
    });
  }

  return divergences.sort((a, b) => b.divergence_score - a.divergence_score);
}

function generateExplanation(
  token: string,
  direction: 'bullish' | 'bearish',
  confidence: number,
  polymarketSentiment: number,
  divergenceScore: number,
  question: string,
): string {
  const smLabel = direction === 'bullish' ? 'accumulating' : 'distributing';
  const crowdLabel =
    polymarketSentiment >= 60
      ? 'optimistic'
      : polymarketSentiment <= 40
        ? 'pessimistic'
        : 'neutral';

  if (divergenceScore >= 70) {
    return (
      `Strong divergence on ${token}: Smart money is ${smLabel} (${confidence}% confidence) ` +
      `while Polymarket crowd is ${crowdLabel} (${polymarketSentiment}%) on "${question}". ` +
      `This level of disagreement historically precedes significant price moves.`
    );
  }

  if (divergenceScore >= 40) {
    return (
      `Moderate divergence on ${token}: Smart money ${smLabel} at ${confidence}% confidence ` +
      `vs crowd sentiment at ${polymarketSentiment}% on "${question}".`
    );
  }

  return (
    `Low divergence on ${token}: Smart money and Polymarket crowd roughly agree. ` +
    `SM ${direction} (${confidence}%), crowd at ${polymarketSentiment}%.`
  );
}

/**
 * Mock data for demo mode showing realistic divergences.
 */
function getMockPolymarketData(): PolymarketPosition[] {
  return [
    {
      market_id: 'mock-btc-100k',
      question: 'Will Bitcoin be above $120,000 by July 2026?',
      yes_price: 0.42,
      no_price: 0.58,
      volume_24h: 2_450_000,
      token_related: 'BTC',
    },
    {
      market_id: 'mock-eth-5k',
      question: 'Will Ethereum reach $5,000 before September 2026?',
      yes_price: 0.35,
      no_price: 0.65,
      volume_24h: 1_890_000,
      token_related: 'ETH',
    },
    {
      market_id: 'mock-sol-300',
      question: 'Will Solana be above $300 by June 2026?',
      yes_price: 0.55,
      no_price: 0.45,
      volume_24h: 980_000,
      token_related: 'SOL',
    },
    {
      market_id: 'mock-link-50',
      question: 'Will Chainlink reach $50 by end of 2026?',
      yes_price: 0.28,
      no_price: 0.72,
      volume_24h: 340_000,
      token_related: 'LINK',
    },
    {
      market_id: 'mock-avax-100',
      question: 'Will Avalanche exceed $100 by Q3 2026?',
      yes_price: 0.31,
      no_price: 0.69,
      volume_24h: 210_000,
      token_related: 'AVAX',
    },
    {
      market_id: 'mock-arb-3',
      question: 'Will Arbitrum token reach $3 by July 2026?',
      yes_price: 0.48,
      no_price: 0.52,
      volume_24h: 150_000,
      token_related: 'ARB',
    },
  ];
}
