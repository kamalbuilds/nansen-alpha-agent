import {
  fetchNetflow, fetchDexTrades, fetchSmHoldings,
  fetchTokenScreener, fetchTokenInfo,
  SUPPORTED_CHAINS, type Chain
} from './nansen.js';

export interface ChainScanResult {
  chain: Chain;
  netflow: any[];
  dexTrades: any[];
  topTokens: any[];
  scannedAt: number;
}

export interface TokenAccumulation {
  token: string;
  symbol: string;
  chains: Chain[];
  totalNetflow: number;
  totalBuyVolume: number;
  smartMoneyBuyers: number;
  firstSeenAt: number;
}

export async function scanChain(chain: Chain): Promise<ChainScanResult> {
  const [netflowRes, dexTradesRes, screenerRes] = await Promise.allSettled([
    fetchNetflow(chain, 20),
    fetchDexTrades(chain, 20),
    fetchTokenScreener(chain, '24h', 20),
  ]);

  return {
    chain,
    netflow: netflowRes.status === 'fulfilled' && netflowRes.value.success
      ? (netflowRes.value.data?.data as any[] ?? []) : [],
    dexTrades: dexTradesRes.status === 'fulfilled' && dexTradesRes.value.success
      ? (dexTradesRes.value.data?.data as any[] ?? []) : [],
    topTokens: screenerRes.status === 'fulfilled' && screenerRes.value.success
      ? (screenerRes.value.data?.data as any[] ?? []) : [],
    scannedAt: Date.now(),
  };
}

export async function scanAllChains(chains?: Chain[]): Promise<ChainScanResult[]> {
  const targetChains = chains ?? [...SUPPORTED_CHAINS];
  // Scan in batches of 4 to avoid overwhelming the API
  const results: ChainScanResult[] = [];
  const batchSize = 4;

  for (let i = 0; i < targetChains.length; i += batchSize) {
    const batch = targetChains.slice(i, i + batchSize);
    const batchResults = await Promise.allSettled(batch.map(scanChain));
    for (const result of batchResults) {
      if (result.status === 'fulfilled') {
        results.push(result.value);
      }
    }
  }

  return results;
}

export function detectAccumulations(scanResults: ChainScanResult[]): TokenAccumulation[] {
  // Aggregate tokens across all chains by symbol/name
  const tokenMap = new Map<string, TokenAccumulation>();

  for (const scan of scanResults) {
    // Process netflow data: tokens with positive smart money netflow
    for (const item of scan.netflow) {
      const symbol = item.symbol || item.token_symbol || item.name || 'UNKNOWN';
      const key = symbol.toUpperCase();

      if (!tokenMap.has(key)) {
        tokenMap.set(key, {
          token: item.token_address || item.contract_address || key,
          symbol: key,
          chains: [],
          totalNetflow: 0,
          totalBuyVolume: 0,
          smartMoneyBuyers: 0,
          firstSeenAt: Date.now(),
        });
      }

      const entry = tokenMap.get(key)!;
      if (!entry.chains.includes(scan.chain)) {
        entry.chains.push(scan.chain);
      }

      // Real API fields: net_flow_24h_usd, net_flow_7d_usd, net_flow_30d_usd, trader_count
      // Use most recent non-zero flow
      const raw24h = parseFloat(item.net_flow_24h_usd ?? '0');
      const raw7d = parseFloat(item.net_flow_7d_usd ?? '0');
      const raw30d = parseFloat(item.net_flow_30d_usd ?? '0');
      const netflow = raw24h !== 0 ? raw24h : raw7d !== 0 ? raw7d : raw30d;
      entry.totalNetflow += netflow;
      entry.smartMoneyBuyers += parseInt(item.trader_count ?? item.buyers ?? item.smart_money_count ?? '1', 10);
    }

    // Process DEX trades: real API has token_bought_symbol, token_sold_symbol, trade_value_usd
    for (const trade of scan.dexTrades) {
      // The "bought" token is what smart money is accumulating
      const symbol = trade.token_bought_symbol || trade.token_symbol || trade.symbol || 'UNKNOWN';
      const key = symbol.toUpperCase();

      if (!tokenMap.has(key)) {
        tokenMap.set(key, {
          token: trade.token_bought_address || trade.token_address || key,
          symbol: key,
          chains: [],
          totalNetflow: 0,
          totalBuyVolume: 0,
          smartMoneyBuyers: 0,
          firstSeenAt: Date.now(),
        });
      }

      const entry = tokenMap.get(key)!;
      if (!entry.chains.includes(scan.chain)) {
        entry.chains.push(scan.chain);
      }

      const volume = parseFloat(trade.trade_value_usd ?? trade.value_usd ?? trade.amount_usd ?? '0');
      entry.totalBuyVolume += volume;
      entry.smartMoneyBuyers += 1;
    }
  }

  // Sort by number of chains (cross-chain convergence), then by absolute flow magnitude
  return Array.from(tokenMap.values())
    .filter(t => t.totalNetflow !== 0 || t.totalBuyVolume > 0)
    .sort((a, b) => {
      if (b.chains.length !== a.chains.length) return b.chains.length - a.chains.length;
      return Math.abs(b.totalNetflow) - Math.abs(a.totalNetflow);
    });
}
