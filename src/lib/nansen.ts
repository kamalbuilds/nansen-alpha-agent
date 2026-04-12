import { execFile } from 'node:child_process';
import { recordCall, classifyRole } from './telemetry.js';
import { TTLCache } from './cache.js';

export interface NansenResponse<T = unknown> {
  success: boolean;
  data?: { data: T; pagination?: { total: number; page: number; limit: number } };
  error?: string;
  code?: string;
}

const IS_MOCK = process.env.NANSEN_MOCK === 'true';
const cache = new TTLCache<string>(60_000); // 60s cache

export function isMockMode(): boolean {
  return IS_MOCK;
}

export async function execNansen<T = unknown>(
  command: string,
  args: string[] = [],
): Promise<NansenResponse<T>> {
  const cacheKey = `${command}:${args.join(':')}`;
  const startTime = Date.now();
  const chain = args.find((_, i, arr) => arr[i - 1] === '--chain') || undefined;

  // Check cache
  const cached = cache.get(cacheKey);
  if (cached) {
    recordCall({
      endpoint: command,
      method: 'EXEC',
      latency_ms: 0,
      status: 'CACHE',
      cache: 'HIT',
      role: classifyRole(command),
      chain,
    });
    return JSON.parse(cached) as NansenResponse<T>;
  }

  // Mock mode
  if (IS_MOCK) {
    const { getMockData } = await import('./mock.js');
    const mockData = getMockData(command, args);
    recordCall({
      endpoint: command,
      method: 'EXEC',
      latency_ms: 50,
      status: 'MOCK',
      cache: 'N/A',
      role: classifyRole(command),
      chain,
    });
    return { success: true, data: { data: mockData as T } };
  }

  // Real execution
  return new Promise((resolve) => {
    const fullArgs = [...command.split(' '), ...args, '--json'];

    execFile('nansen', fullArgs,
      { maxBuffer: 10 * 1024 * 1024, timeout: 30_000 },
      (error, stdout, stderr) => {
        const latency = Date.now() - startTime;

        if (error) {
          const errorText = stderr || stdout || error.message;
          recordCall({
            endpoint: command,
            method: 'EXEC',
            latency_ms: latency,
            status: 'ERROR',
            cache: 'MISS',
            role: classifyRole(command),
            chain,
          });
          try {
            const parsed = JSON.parse(errorText);
            resolve({ success: false, error: parsed.error || error.message, code: parsed.code });
          } catch {
            resolve({ success: false, error: errorText, code: 'EXEC_ERROR' });
          }
          return;
        }

        try {
          const parsed = JSON.parse(stdout) as NansenResponse<T>;
          cache.set(cacheKey, stdout);
          recordCall({
            endpoint: command,
            method: 'EXEC',
            latency_ms: latency,
            status: '200',
            cache: 'MISS',
            role: classifyRole(command),
            chain,
          });
          resolve(parsed);
        } catch {
          recordCall({
            endpoint: command,
            method: 'EXEC',
            latency_ms: latency,
            status: 'PARSE_ERROR',
            cache: 'MISS',
            role: classifyRole(command),
            chain,
          });
          resolve({ success: false, error: `Failed to parse: ${stdout.slice(0, 200)}`, code: 'PARSE_ERROR' });
        }
      }
    );
  });
}

// ---- Convenience wrappers for all endpoints we use ----

export const SUPPORTED_CHAINS = [
  'ethereum', 'solana', 'base', 'arbitrum', 'polygon',
  'optimism', 'avalanche', 'bnb',
] as const;

export type Chain = typeof SUPPORTED_CHAINS[number];

export async function fetchNetflow(chain: Chain, limit = 10) {
  return execNansen('research smart-money netflow', ['--chain', chain, '--limit', String(limit)]);
}

export async function fetchDexTrades(chain: Chain, limit = 10) {
  return execNansen('research smart-money dex-trades', ['--chain', chain, '--limit', String(limit)]);
}

export async function fetchPerpTrades(chain: Chain, limit = 10) {
  return execNansen('research smart-money perp-trades', ['--chain', chain, '--limit', String(limit)]);
}

export async function fetchSmHoldings(chain: Chain, limit = 10) {
  return execNansen('research smart-money holdings', ['--chain', chain, '--limit', String(limit)]);
}

export async function fetchSmDCAs(chain: Chain, limit = 10) {
  return execNansen('research smart-money dcas', ['--chain', chain, '--limit', String(limit)]);
}

export async function fetchTokenInfo(chain: Chain, token: string) {
  return execNansen('research token info', ['--chain', chain, '--token', token]);
}

export async function fetchTokenScreener(chain: Chain, timeframe = '24h', limit = 20) {
  return execNansen('research token screener', ['--chain', chain, '--timeframe', timeframe, '--limit', String(limit)]);
}

export async function fetchTokenFlows(chain: Chain, token: string) {
  return execNansen('research token flows', ['--chain', chain, '--token', token]);
}

export async function fetchTokenHolders(chain: Chain, token: string, limit = 20) {
  return execNansen('research token holders', ['--chain', chain, '--token', token, '--limit', String(limit)]);
}

export async function fetchWhoBoughtSold(chain: Chain, token: string) {
  return execNansen('research token who-bought-sold', ['--chain', chain, '--token', token]);
}

export async function fetchFlowIntelligence(chain: Chain, token: string) {
  return execNansen('research token flow-intelligence', ['--chain', chain, '--token', token]);
}

export async function fetchTokenIndicators(chain: Chain, token: string) {
  return execNansen('research token indicators', ['--chain', chain, '--token', token]);
}

export async function fetchProfilerLabels(address: string, chain: Chain) {
  return execNansen('research profiler labels', ['--address', address, '--chain', chain]);
}

export async function fetchProfilerPnl(address: string, chain: Chain) {
  return execNansen('research profiler pnl-summary', ['--address', address, '--chain', chain]);
}

export async function fetchProfilerBalance(address: string, chain: Chain) {
  return execNansen('research profiler balance', ['--address', address, '--chain', chain]);
}

export async function fetchTradeQuote(chain: string, from: string, to: string, amount: string) {
  return execNansen('trade quote', ['--chain', chain, '--from', from, '--to', to, '--amount', amount]);
}

export async function fetchAccount() {
  return execNansen('account', []);
}

export async function fetchWalletList() {
  return execNansen('wallet list', []);
}

export async function fetchWalletCreate(name: string) {
  return execNansen('wallet create', ['--name', name]);
}

export async function fetchWalletShow(name?: string) {
  const args = name ? ['--name', name] : [];
  return execNansen('wallet show', args);
}

export async function fetchTradeExecute(quoteId: string, wallet?: string) {
  const args = ['--quote', quoteId];
  if (wallet) args.push('--wallet', wallet);
  return execNansen('trade execute', args);
}

export async function fetchProfilerCounterparties(address: string, chain: Chain, limit = 10) {
  return execNansen('research profiler counterparties', ['--address', address, '--chain', chain, '--limit', String(limit)]);
}

export async function fetchSmartMoneyHistoricalHoldings(chain: Chain, limit = 5) {
  return execNansen('research smart-money historical-holdings', ['--chain', chain, '--limit', String(limit)]);
}
