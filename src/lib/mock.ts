import type { Chain } from './nansen.js';

// Mock data matching real Nansen CLI JSON output format exactly
const MOCK_NETFLOW: Record<string, any[]> = {
  ethereum: [
    { token_symbol: 'ETH', token_address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', net_flow_1h_usd: 120000, net_flow_24h_usd: 2450000, net_flow_7d_usd: 5200000, net_flow_30d_usd: 12400000, chain: 'ethereum', trader_count: 12, market_cap_usd: 244000000000 },
    { token_symbol: 'PEPE', token_address: '0x6982508145454ce325ddbe47a25d4ec3d2311933', net_flow_1h_usd: 45000, net_flow_24h_usd: 890000, net_flow_7d_usd: 1500000, net_flow_30d_usd: 3200000, chain: 'ethereum', trader_count: 7, market_cap_usd: 3700000000 },
    { token_symbol: 'LINK', token_address: '0x514910771af9ca656af840dff83e8264ecf986ca', net_flow_1h_usd: 0, net_flow_24h_usd: 560000, net_flow_7d_usd: 1200000, net_flow_30d_usd: 2800000, chain: 'ethereum', trader_count: 5, market_cap_usd: 11200000000 },
    { token_symbol: 'UNI', token_address: '0x1f9840a85d5af5bf1d1762f925bdaddc4201f984', net_flow_1h_usd: 0, net_flow_24h_usd: 340000, net_flow_7d_usd: 780000, net_flow_30d_usd: 1900000, chain: 'ethereum', trader_count: 4, market_cap_usd: 7400000000 },
    { token_symbol: 'AAVE', token_address: '0x7fc66500c84a76ad7e9c93437bfc5ac33e2ddae9', net_flow_1h_usd: 0, net_flow_24h_usd: 210000, net_flow_7d_usd: 450000, net_flow_30d_usd: 980000, chain: 'ethereum', trader_count: 3, market_cap_usd: 1385000000 },
  ],
  solana: [
    { token_symbol: 'SOL', token_address: 'So11111111111111111111111111111111111111112', net_flow_1h_usd: 89000, net_flow_24h_usd: 1870000, net_flow_7d_usd: 4100000, net_flow_30d_usd: 9800000, chain: 'solana', trader_count: 9, market_cap_usd: 78000000000 },
    { token_symbol: 'JUP', token_address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', net_flow_1h_usd: 12000, net_flow_24h_usd: 720000, net_flow_7d_usd: 1800000, net_flow_30d_usd: 4200000, chain: 'solana', trader_count: 6, market_cap_usd: 1700000000 },
    { token_symbol: 'BONK', token_address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', net_flow_1h_usd: 34000, net_flow_24h_usd: 430000, net_flow_7d_usd: 920000, net_flow_30d_usd: 2100000, chain: 'solana', trader_count: 8, market_cap_usd: 1500000000 },
    { token_symbol: 'PYTH', token_address: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3', net_flow_1h_usd: 0, net_flow_24h_usd: 280000, net_flow_7d_usd: 650000, net_flow_30d_usd: 1400000, chain: 'solana', trader_count: 4, market_cap_usd: 890000000 },
  ],
  base: [
    { token_symbol: 'ETH', token_address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', net_flow_1h_usd: 56000, net_flow_24h_usd: 1120000, net_flow_7d_usd: 2800000, net_flow_30d_usd: 6700000, chain: 'base', trader_count: 8, market_cap_usd: 244000000000 },
    { token_symbol: 'AERO', token_address: '0x940181a94a35a4569e4529a3cdfb74e38fd98631', net_flow_1h_usd: 0, net_flow_24h_usd: 560000, net_flow_7d_usd: 1200000, net_flow_30d_usd: 2900000, chain: 'base', trader_count: 5, market_cap_usd: 780000000 },
    { token_symbol: 'BRETT', token_address: '0x532f27101965dd16442e59d40670faf5ebb142e4', net_flow_1h_usd: 18000, net_flow_24h_usd: 340000, net_flow_7d_usd: 780000, net_flow_30d_usd: 1600000, chain: 'base', trader_count: 6, market_cap_usd: 450000000 },
  ],
  arbitrum: [
    { token_symbol: 'ETH', token_address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', net_flow_1h_usd: 42000, net_flow_24h_usd: 980000, net_flow_7d_usd: 2200000, net_flow_30d_usd: 5400000, chain: 'arbitrum', trader_count: 7, market_cap_usd: 244000000000 },
    { token_symbol: 'ARB', token_address: '0x912ce59144191c1204e64559fe8253a0e49e6548', net_flow_1h_usd: 0, net_flow_24h_usd: 420000, net_flow_7d_usd: 890000, net_flow_30d_usd: 2100000, chain: 'arbitrum', trader_count: 4, market_cap_usd: 3400000000 },
    { token_symbol: 'GMX', token_address: '0xfc5a1a6eb076a2c7ad06ed22c90d7e710e35ad0a', net_flow_1h_usd: 0, net_flow_24h_usd: 310000, net_flow_7d_usd: 720000, net_flow_30d_usd: 1500000, chain: 'arbitrum', trader_count: 3, market_cap_usd: 380000000 },
    { token_symbol: 'LINK', token_address: '0x514910771af9ca656af840dff83e8264ecf986ca', net_flow_1h_usd: 0, net_flow_24h_usd: 190000, net_flow_7d_usd: 420000, net_flow_30d_usd: 980000, chain: 'arbitrum', trader_count: 2, market_cap_usd: 11200000000 },
  ],
  polygon: [
    { token_symbol: 'MATIC', token_address: '0x7d1afa7b718fb893db30a3abc0cfc608aacfebb0', net_flow_1h_usd: 0, net_flow_24h_usd: 450000, net_flow_7d_usd: 980000, net_flow_30d_usd: 2300000, chain: 'polygon', trader_count: 5, market_cap_usd: 4200000000 },
    { token_symbol: 'LINK', token_address: '0x514910771af9ca656af840dff83e8264ecf986ca', net_flow_1h_usd: 0, net_flow_24h_usd: 180000, net_flow_7d_usd: 390000, net_flow_30d_usd: 890000, chain: 'polygon', trader_count: 3, market_cap_usd: 11200000000 },
  ],
  optimism: [
    { token_symbol: 'ETH', token_address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', net_flow_1h_usd: 28000, net_flow_24h_usd: 670000, net_flow_7d_usd: 1500000, net_flow_30d_usd: 3600000, chain: 'optimism', trader_count: 5, market_cap_usd: 244000000000 },
    { token_symbol: 'OP', token_address: '0x4200000000000000000000000000000000000042', net_flow_1h_usd: 0, net_flow_24h_usd: 290000, net_flow_7d_usd: 620000, net_flow_30d_usd: 1400000, chain: 'optimism', trader_count: 3, market_cap_usd: 2800000000 },
  ],
  avalanche: [
    { token_symbol: 'AVAX', token_address: '0xB31f66AA3C1e785363F0875A1B74E27b85FD66c7', net_flow_1h_usd: 0, net_flow_24h_usd: 380000, net_flow_7d_usd: 810000, net_flow_30d_usd: 1900000, chain: 'avalanche', trader_count: 4, market_cap_usd: 12000000000 },
  ],
  bnb: [
    { token_symbol: 'BNB', token_address: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c', net_flow_1h_usd: 0, net_flow_24h_usd: 520000, net_flow_7d_usd: 1100000, net_flow_30d_usd: 2600000, chain: 'bnb', trader_count: 4, market_cap_usd: 89000000000 },
    { token_symbol: 'CAKE', token_address: '0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82', net_flow_1h_usd: 0, net_flow_24h_usd: 180000, net_flow_7d_usd: 420000, net_flow_30d_usd: 950000, chain: 'bnb', trader_count: 3, market_cap_usd: 980000000 },
  ],
};

const MOCK_DEX_TRADES: Record<string, any[]> = {
  ethereum: [
    { token_bought_symbol: 'PEPE', token_bought_address: '0x6982508145454ce325ddbe47a25d4ec3d2311933', token_sold_symbol: 'USDC', token_sold_address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', trade_value_usd: 450000, trader_address: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045', trader_address_label: 'Smart Trader', chain: 'ethereum', block_timestamp: new Date().toISOString() },
    { token_bought_symbol: 'ETH', token_bought_address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', token_sold_symbol: 'USDC', token_sold_address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', trade_value_usd: 1200000, trader_address: '0x28C6c06298d514Db089934071355E5743bf21d60', trader_address_label: 'Fund', chain: 'ethereum', block_timestamp: new Date().toISOString() },
    { token_bought_symbol: 'LINK', token_bought_address: '0x514910771af9ca656af840dff83e8264ecf986ca', token_sold_symbol: 'ETH', token_sold_address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', trade_value_usd: 280000, trader_address: '0xAb5801a7D398351b8bE11C439e05C5B3259aeC9B', trader_address_label: '90D Trader', chain: 'ethereum', block_timestamp: new Date().toISOString() },
    { token_bought_symbol: 'UNI', token_bought_address: '0x1f9840a85d5af5bf1d1762f925bdaddc4201f984', token_sold_symbol: 'USDT', token_sold_address: '0xdac17f958d2ee523a2206206994597c13d831ec7', trade_value_usd: 190000, trader_address: '0xFe2e15D4A5B9BbC7A63B7A4e3E17b42B24a75cf4', trader_address_label: 'Whale', chain: 'ethereum', block_timestamp: new Date().toISOString() },
  ],
  solana: [
    { token_bought_symbol: 'JUP', token_bought_address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', token_sold_symbol: 'USDC', token_sold_address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', trade_value_usd: 380000, trader_address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU', trader_address_label: 'Smart Trader', chain: 'solana', block_timestamp: new Date().toISOString() },
    { token_bought_symbol: 'SOL', token_bought_address: 'So11111111111111111111111111111111111111112', token_sold_symbol: 'USDC', token_sold_address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', trade_value_usd: 890000, trader_address: 'DYw5HsfYFmNmCPWMqkqPATCB5C9P4q6WaLcmE7bxCJrS', trader_address_label: 'Fund', chain: 'solana', block_timestamp: new Date().toISOString() },
    { token_bought_symbol: 'BONK', token_bought_address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', token_sold_symbol: 'SOL', token_sold_address: 'So11111111111111111111111111111111111111112', trade_value_usd: 120000, trader_address: '3KzvtnCq1uhqBWLqZ9LY4bR8EB1K8YcKR2q4j6H9Vcbk', trader_address_label: '30D Trader', chain: 'solana', block_timestamp: new Date().toISOString() },
  ],
  base: [
    { token_bought_symbol: 'ETH', token_bought_address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', token_sold_symbol: 'USDC', token_sold_address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', trade_value_usd: 560000, trader_address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F', trader_address_label: 'Fund', chain: 'base', block_timestamp: new Date().toISOString() },
    { token_bought_symbol: 'AERO', token_bought_address: '0x940181a94a35a4569e4529a3cdfb74e38fd98631', token_sold_symbol: 'ETH', token_sold_address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', trade_value_usd: 230000, trader_address: '0xDe9018BfF1bCc43e3BD09e3db0FAb367E32CfB47', trader_address_label: 'Smart Trader', chain: 'base', block_timestamp: new Date().toISOString() },
  ],
  arbitrum: [
    { token_bought_symbol: 'ETH', token_bought_address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', token_sold_symbol: 'USDC', token_sold_address: '0xaf88d065e77c8cc2239327c5edb3a432268e5831', trade_value_usd: 420000, trader_address: '0x4A8e60D8CB3C782D0D3c4C04be0C0C8D04f1D1f5', trader_address_label: 'Fund', chain: 'arbitrum', block_timestamp: new Date().toISOString() },
    { token_bought_symbol: 'GMX', token_bought_address: '0xfc5a1a6eb076a2c7ad06ed22c90d7e710e35ad0a', token_sold_symbol: 'ETH', token_sold_address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', trade_value_usd: 180000, trader_address: '0xBb2b8038a1640196FbE3e38816F3e67Cba72D940', trader_address_label: '90D Trader', chain: 'arbitrum', block_timestamp: new Date().toISOString() },
  ],
  polygon: [
    { token_bought_symbol: 'MATIC', token_bought_address: '0x7d1afa7b718fb893db30a3abc0cfc608aacfebb0', token_sold_symbol: 'USDC', token_sold_address: '0x2791bca1f2de4661ed88a30c99a7a9449aa84174', trade_value_usd: 210000, trader_address: '0x9F3BfC5D88afC0E4C0E3Ac7e93aDe842E5d4F3b2', trader_address_label: 'Whale', chain: 'polygon', block_timestamp: new Date().toISOString() },
  ],
  optimism: [
    { token_bought_symbol: 'ETH', token_bought_address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', token_sold_symbol: 'USDC', token_sold_address: '0x7f5c764cbc14f9669b88837ca1490cca17c31607', trade_value_usd: 340000, trader_address: '0x2Ce21976443622ab8F0B7F6fa3aF953ff9BCd5A7', trader_address_label: 'Smart Trader', chain: 'optimism', block_timestamp: new Date().toISOString() },
    { token_bought_symbol: 'OP', token_bought_address: '0x4200000000000000000000000000000000000042', token_sold_symbol: 'ETH', token_sold_address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', trade_value_usd: 150000, trader_address: '0xA7f29A37aE42B6D27B5b5E5dFd12d3A89b8a14f8', trader_address_label: '30D Trader', chain: 'optimism', block_timestamp: new Date().toISOString() },
  ],
  avalanche: [
    { token_bought_symbol: 'AVAX', token_bought_address: '0xB31f66AA3C1e785363F0875A1B74E27b85FD66c7', token_sold_symbol: 'USDC', token_sold_address: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E', trade_value_usd: 170000, trader_address: '0x5Dd596C901987A2b28C38A9C1DfBf86fFFc15d77', trader_address_label: 'Fund', chain: 'avalanche', block_timestamp: new Date().toISOString() },
  ],
  bnb: [
    { token_bought_symbol: 'BNB', token_bought_address: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c', token_sold_symbol: 'USDT', token_sold_address: '0x55d398326f99059ff775485246999027b3197955', trade_value_usd: 290000, trader_address: '0x8C2D48ea5DcD3c5e2f3c6FC02CA4D16e3B0e22F1', trader_address_label: 'Whale', chain: 'bnb', block_timestamp: new Date().toISOString() },
  ],
};

const MOCK_SCREENER: Record<string, any[]> = {
  ethereum: [
    { symbol: 'PEPE', price_usd: '0.0000089', change_24h: '+12.4%', volume_24h: '890000000', market_cap: '3700000000' },
    { symbol: 'LINK', price_usd: '18.45', change_24h: '+5.2%', volume_24h: '450000000', market_cap: '11200000000' },
    { symbol: 'UNI', price_usd: '12.30', change_24h: '+3.1%', volume_24h: '280000000', market_cap: '7400000000' },
  ],
  solana: [
    { symbol: 'JUP', price_usd: '1.23', change_24h: '+8.7%', volume_24h: '340000000', market_cap: '1700000000' },
    { symbol: 'BONK', price_usd: '0.0000234', change_24h: '+15.3%', volume_24h: '560000000', market_cap: '1500000000' },
  ],
  base: [
    { symbol: 'AERO', price_usd: '1.87', change_24h: '+6.2%', volume_24h: '120000000', market_cap: '780000000' },
  ],
  arbitrum: [
    { symbol: 'GMX', price_usd: '42.50', change_24h: '+2.8%', volume_24h: '89000000', market_cap: '380000000' },
    { symbol: 'ARB', price_usd: '1.05', change_24h: '+4.1%', volume_24h: '320000000', market_cap: '3400000000' },
  ],
  polygon: [],
  optimism: [
    { symbol: 'OP', price_usd: '2.15', change_24h: '+3.9%', volume_24h: '210000000', market_cap: '2800000000' },
  ],
  avalanche: [],
  bnb: [
    { symbol: 'CAKE', price_usd: '3.40', change_24h: '+1.2%', volume_24h: '95000000', market_cap: '980000000' },
  ],
};

const MOCK_ACCOUNT = { plan: 'pro', credits_remaining: 470 };

export function getMockData(command: string, args: string[]): unknown {
  const chain = args.find((_, i, arr) => arr[i - 1] === '--chain') || 'ethereum';

  if (command.includes('netflow')) {
    return MOCK_NETFLOW[chain] || [];
  }
  if (command.includes('dex-trades')) {
    return MOCK_DEX_TRADES[chain] || [];
  }
  if (command.includes('screener')) {
    return MOCK_SCREENER[chain] || [];
  }
  if (command.includes('holdings')) {
    return MOCK_NETFLOW[chain]?.slice(0, 3) || [];
  }
  if (command === 'account') {
    return MOCK_ACCOUNT;
  }
  if (command.includes('token info')) {
    const token = args.find((_, i, arr) => arr[i - 1] === '--token');
    return { symbol: token || 'ETH', price_usd: '3245.50', market_cap: '390000000000', volume_24h: '12000000000' };
  }
  if (command.includes('profiler labels')) {
    return { labels: ['Smart Trader', 'Fund'], first_seen: '2023-01-15' };
  }
  if (command.includes('trade quote')) {
    return { price: '3245.50', price_impact: '0.12%', gas_estimate: '0.003 ETH', route: 'Uniswap V3' };
  }

  return [];
}
