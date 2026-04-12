export interface TelemetryEntry {
  endpoint: string;
  method: 'EXEC' | 'STREAM';
  latency_ms: number;
  status: string;
  cache: 'HIT' | 'MISS' | 'N/A';
  role: string;
  chain?: string;
  timestamp: number;
}

const entries: TelemetryEntry[] = [];
let startTime = Date.now();

export function recordCall(entry: Omit<TelemetryEntry, 'timestamp'>): void {
  entries.push({ ...entry, timestamp: Date.now() });
}

export function getCallCount(): number {
  return entries.length;
}

export function getEntries(): TelemetryEntry[] {
  return [...entries];
}

export function resetTelemetry(): void {
  entries.length = 0;
  startTime = Date.now();
}

export function getUptimeSeconds(): number {
  return Math.floor((Date.now() - startTime) / 1000);
}

export function classifyRole(command: string): string {
  if (command.includes('netflow')) return 'SM Netflow';
  if (command.includes('dex-trades')) return 'SM DEX Trades';
  if (command.includes('perp-trades')) return 'SM Perp Trades';
  if (command.includes('holdings')) return 'SM Holdings';
  if (command.includes('dcas')) return 'SM DCAs';
  if (command.includes('historical-holdings')) return 'SM Historical';
  if (command.includes('profiler')) return 'Wallet Profiler';
  if (command.includes('token info')) return 'Token Info';
  if (command.includes('token screener') || command.includes('screener')) return 'Token Screener';
  if (command.includes('token flows') || command.includes('flow-intelligence')) return 'Token Flows';
  if (command.includes('token holders')) return 'Token Holders';
  if (command.includes('who-bought-sold')) return 'Buy/Sell Analysis';
  if (command.includes('indicators')) return 'Token Indicators';
  if (command.includes('ohlcv')) return 'Price Data';
  if (command.includes('trade quote')) return 'Trade Quote';
  if (command.includes('trade execute')) return 'Trade Exec';
  if (command.includes('account')) return 'Account';
  if (command.includes('alerts')) return 'Alerts';
  if (command.includes('related-wallets')) return 'Related Wallets';
  if (command.includes('trace')) return 'Wallet Trace';
  if (command.includes('compare')) return 'Wallet Compare';
  if (command.includes('transactions')) return 'Transactions';
  if (command.includes('historical-balances')) return 'Historical Balances';
  if (command.includes('search')) return 'Search';
  if (command.includes('perp screener')) return 'Perp Screener';
  if (command.includes('perp leaderboard')) return 'Perp Leaderboard';
  if (command.includes('perp-positions')) return 'Perp Positions';
  if (command.includes('perp-trades')) return 'Perp Trades';
  if (command.includes('jup-dca')) return 'Jupiter DCA';
  if (command.includes('portfolio')) return 'DeFi Portfolio';
  if (command.includes('agent')) return 'AI Agent';
  if (command.includes('prediction-market')) return 'Prediction Market';
  if (command.includes('wallet')) return 'Wallet';
  return 'Other';
}

export function getTelemetrySummary(): {
  totalCalls: number;
  byRole: Record<string, number>;
  byChain: Record<string, number>;
  avgLatency: number;
  cacheHitRate: number;
  uptimeSeconds: number;
} {
  const byRole: Record<string, number> = {};
  const byChain: Record<string, number> = {};
  let totalLatency = 0;
  let cacheHits = 0;
  let cacheMisses = 0;

  for (const entry of entries) {
    byRole[entry.role] = (byRole[entry.role] || 0) + 1;
    if (entry.chain) {
      byChain[entry.chain] = (byChain[entry.chain] || 0) + 1;
    }
    totalLatency += entry.latency_ms;
    if (entry.cache === 'HIT') cacheHits++;
    if (entry.cache === 'MISS') cacheMisses++;
  }

  const total = cacheHits + cacheMisses;
  return {
    totalCalls: entries.length,
    byRole,
    byChain,
    avgLatency: entries.length > 0 ? Math.round(totalLatency / entries.length) : 0,
    cacheHitRate: total > 0 ? Math.round((cacheHits / total) * 100) : 0,
    uptimeSeconds: getUptimeSeconds(),
  };
}
