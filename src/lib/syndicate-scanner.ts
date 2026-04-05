import { fetchDexTrades, SUPPORTED_CHAINS, isMockMode, type Chain } from './nansen.js';
import { detectSyndicates, formatSyndicateReport, type WalletTrade, type SyndicateReport } from './syndicate.js';

const MOCK_SYNDICATE_TRADES: WalletTrade[] = [
  // Syndicate 1: 4 wallets buying PEPE within 8 minutes across ethereum + base
  { wallet_address: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045', token_symbol: 'PEPE', chain: 'ethereum', timestamp: Date.now() - 480_000, trade_value_usd: 450_000, side: 'buy', nansen_label: 'Smart Trader' },
  { wallet_address: '0x28C6c06298d514Db089934071355E5743bf21d60', token_symbol: 'PEPE', chain: 'ethereum', timestamp: Date.now() - 360_000, trade_value_usd: 380_000, side: 'buy', nansen_label: 'Fund' },
  { wallet_address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F', token_symbol: 'PEPE', chain: 'base', timestamp: Date.now() - 240_000, trade_value_usd: 290_000, side: 'buy', nansen_label: 'Fund' },
  { wallet_address: '0xAb5801a7D398351b8bE11C439e05C5B3259aeC9B', token_symbol: 'PEPE', chain: 'ethereum', timestamp: Date.now() - 120_000, trade_value_usd: 210_000, side: 'buy', nansen_label: '90D Trader' },

  // Syndicate 2: 3 wallets buying JUP within 15 minutes on solana
  { wallet_address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU', token_symbol: 'JUP', chain: 'solana', timestamp: Date.now() - 900_000, trade_value_usd: 380_000, side: 'buy', nansen_label: 'Smart Trader' },
  { wallet_address: 'DYw5HsfYFmNmCPWMqkqPATCB5C9P4q6WaLcmE7bxCJrS', token_symbol: 'JUP', chain: 'solana', timestamp: Date.now() - 600_000, trade_value_usd: 520_000, side: 'buy', nansen_label: 'Fund' },
  { wallet_address: '3KzvtnCq1uhqBWLqZ9LY4bR8EB1K8YcKR2q4j6H9Vcbk', token_symbol: 'JUP', chain: 'solana', timestamp: Date.now() - 300_000, trade_value_usd: 170_000, side: 'buy', nansen_label: '30D Trader' },

  // Syndicate 3: 3 wallets buying ETH across 3 chains within 20 minutes
  { wallet_address: '0x4A8e60D8CB3C782D0D3c4C04be0C0C8D04f1D1f5', token_symbol: 'ETH', chain: 'arbitrum', timestamp: Date.now() - 1_200_000, trade_value_usd: 890_000, side: 'buy', nansen_label: 'Fund' },
  { wallet_address: '0x2Ce21976443622ab8F0B7F6fa3aF953ff9BCd5A7', token_symbol: 'ETH', chain: 'optimism', timestamp: Date.now() - 720_000, trade_value_usd: 560_000, side: 'buy', nansen_label: 'Smart Trader' },
  { wallet_address: '0xDe9018BfF1bCc43e3BD09e3db0FAb367E32CfB47', token_symbol: 'ETH', chain: 'base', timestamp: Date.now() - 360_000, trade_value_usd: 720_000, side: 'buy', nansen_label: 'Fund' },

  // Non-syndicate noise: isolated trades spread far apart
  { wallet_address: '0x9F3BfC5D88afC0E4C0E3Ac7e93aDe842E5d4F3b2', token_symbol: 'LINK', chain: 'polygon', timestamp: Date.now() - 7_200_000, trade_value_usd: 120_000, side: 'buy', nansen_label: 'Whale' },
  { wallet_address: '0xFe2e15D4A5B9BbC7A63B7A4e3E17b42B24a75cf4', token_symbol: 'UNI', chain: 'ethereum', timestamp: Date.now() - 3_600_000, trade_value_usd: 95_000, side: 'sell', nansen_label: 'Whale' },
];

/**
 * Scan multiple chains for DEX trades, map them to WalletTrade[], and run syndicate detection.
 */
export async function scanForSyndicates(chains?: Chain[]): Promise<SyndicateReport> {
  if (isMockMode()) {
    return detectSyndicates(MOCK_SYNDICATE_TRADES);
  }

  const targetChains = chains ?? [...SUPPORTED_CHAINS];
  const allTrades: WalletTrade[] = [];
  const batchSize = 4;

  for (let i = 0; i < targetChains.length; i += batchSize) {
    const batch = targetChains.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      batch.map((chain) => fetchDexTrades(chain, 50)),
    );

    for (let j = 0; j < results.length; j++) {
      const result = results[j];
      const chain = batch[j];
      if (result.status !== 'fulfilled' || !result.value.success) continue;

      const rawTrades = (result.value.data?.data as any[]) ?? [];
      for (const raw of rawTrades) {
        const trade = mapRawToWalletTrade(raw, chain);
        if (trade) allTrades.push(trade);
      }
    }
  }

  return detectSyndicates(allTrades);
}

/**
 * Map raw Nansen DEX trade JSON to WalletTrade.
 * Handles the real API fields: token_bought_symbol, trader_address, trade_value_usd, block_timestamp, trader_address_label.
 */
function mapRawToWalletTrade(raw: any, chain: Chain): WalletTrade | null {
  const wallet = raw.trader_address || raw.wallet_address;
  const symbol = raw.token_bought_symbol || raw.token_symbol || raw.symbol;
  const value = parseFloat(raw.trade_value_usd ?? raw.value_usd ?? raw.amount_usd ?? '0');
  const tsRaw = raw.block_timestamp || raw.timestamp;

  if (!wallet || !symbol || value <= 0) return null;

  let timestamp: number;
  if (typeof tsRaw === 'number') {
    timestamp = tsRaw;
  } else if (typeof tsRaw === 'string') {
    timestamp = new Date(tsRaw).getTime();
  } else {
    timestamp = Date.now();
  }

  return {
    wallet_address: wallet,
    token_symbol: symbol.toUpperCase(),
    chain,
    timestamp,
    trade_value_usd: value,
    side: 'buy', // DEX trades from smart-money dex-trades endpoint are buys (token_bought)
    nansen_label: raw.trader_address_label || raw.label || undefined,
  };
}

export { formatSyndicateReport };
