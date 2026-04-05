import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AlphaSignal } from './signal-engine.js';
import { fetchTokenInfo, isMockMode } from './nansen.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', '..', 'data');
const SIGNALS_FILE = join(DATA_DIR, 'signal-history.json');

export interface TrackedSignal extends AlphaSignal {
  priceAtDetection?: number;
  priceAfter24h?: number;
  priceAfter72h?: number;
  priceAfter7d?: number;
  returnPct24h?: number;
  returnPct72h?: number;
  returnPct7d?: number;
  outcome?: 'WIN' | 'LOSS' | 'PENDING';
  checkedAt?: number;
}

export interface PerformanceStats {
  totalSignals: number;
  resolved: number;
  pending: number;
  wins: number;
  losses: number;
  winRate: number;
  avgReturn24h: number;
  avgReturn72h: number;
  strongBuyWinRate: number;
  buyWinRate: number;
}

let signalHistory: TrackedSignal[] = [];

export async function loadHistory(): Promise<void> {
  try {
    const data = await readFile(SIGNALS_FILE, 'utf-8');
    signalHistory = JSON.parse(data);
  } catch {
    signalHistory = [];
  }
}

export async function saveHistory(): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(SIGNALS_FILE, JSON.stringify(signalHistory, null, 2));
}

export async function trackSignal(signal: AlphaSignal): Promise<TrackedSignal> {
  const tracked: TrackedSignal = {
    ...signal,
    outcome: 'PENDING',
  };

  try {
    const chain = signal.chains[0] || 'ethereum';
    const priceRes = await fetchTokenInfo(chain as any, signal.symbol);
    if (priceRes.success && priceRes.data?.data) {
      const data = priceRes.data.data as any;
      tracked.priceAtDetection = parseFloat(data.price_usd || data.price || '0');
    }
  } catch {
    // Price fetch failed, continue without it
  }

  signalHistory.push(tracked);
  await saveHistory();
  return tracked;
}

export async function checkSignalPerformance(): Promise<number> {
  let updated = 0;
  const now = Date.now();

  for (const signal of signalHistory) {
    if (signal.outcome !== 'PENDING') continue;
    if (!signal.priceAtDetection) continue;

    const ageHours = (now - signal.detectedAt) / (1000 * 60 * 60);

    if (ageHours >= 24 && signal.priceAfter24h === undefined) {
      try {
        const chain = signal.chains[0] || 'ethereum';
        const priceRes = await fetchTokenInfo(chain as any, signal.symbol);
        if (priceRes.success && priceRes.data?.data) {
          const data = priceRes.data.data as any;
          const currentPrice = parseFloat(data.price_usd || data.price || '0');
          signal.priceAfter24h = currentPrice;
          signal.returnPct24h = ((currentPrice - signal.priceAtDetection) / signal.priceAtDetection) * 100;
          signal.checkedAt = now;
          updated++;
        }
      } catch {
        // Skip this signal for now
      }
    }

    if (ageHours >= 72 && signal.priceAfter72h === undefined) {
      try {
        const chain = signal.chains[0] || 'ethereum';
        const priceRes = await fetchTokenInfo(chain as any, signal.symbol);
        if (priceRes.success && priceRes.data?.data) {
          const data = priceRes.data.data as any;
          const currentPrice = parseFloat(data.price_usd || data.price || '0');
          signal.priceAfter72h = currentPrice;
          signal.returnPct72h = ((currentPrice - signal.priceAtDetection) / signal.priceAtDetection) * 100;
          signal.checkedAt = now;
          updated++;
        }
      } catch {
        // Skip
      }
    }

    if (signal.returnPct72h !== undefined && signal.outcome === 'PENDING') {
      signal.outcome = signal.returnPct72h > 0 ? 'WIN' : 'LOSS';
      updated++;
    }
  }

  if (updated > 0) {
    await saveHistory();
  }

  return updated;
}

export function getPerformanceStats(): PerformanceStats {
  const resolved = signalHistory.filter(s => s.outcome !== 'PENDING');
  const pending = signalHistory.filter(s => s.outcome === 'PENDING');
  const wins = resolved.filter(s => s.outcome === 'WIN');
  const losses = resolved.filter(s => s.outcome === 'LOSS');

  const strongBuySignals = resolved.filter(s => s.classification === 'STRONG_BUY');
  const strongBuyWins = strongBuySignals.filter(s => s.outcome === 'WIN');

  const buySignals = resolved.filter(s => s.classification === 'BUY');
  const buyWins = buySignals.filter(s => s.outcome === 'WIN');

  const returns24h = resolved.filter(s => s.returnPct24h !== undefined).map(s => s.returnPct24h!);
  const returns72h = resolved.filter(s => s.returnPct72h !== undefined).map(s => s.returnPct72h!);

  return {
    totalSignals: signalHistory.length,
    resolved: resolved.length,
    pending: pending.length,
    wins: wins.length,
    losses: losses.length,
    winRate: resolved.length > 0 ? Math.round((wins.length / resolved.length) * 100) : 0,
    avgReturn24h: returns24h.length > 0 ? Number((returns24h.reduce((a, b) => a + b, 0) / returns24h.length).toFixed(2)) : 0,
    avgReturn72h: returns72h.length > 0 ? Number((returns72h.reduce((a, b) => a + b, 0) / returns72h.length).toFixed(2)) : 0,
    strongBuyWinRate: strongBuySignals.length > 0 ? Math.round((strongBuyWins.length / strongBuySignals.length) * 100) : 0,
    buyWinRate: buySignals.length > 0 ? Math.round((buyWins.length / buySignals.length) * 100) : 0,
  };
}

export function getSignalHistory(): TrackedSignal[] {
  return [...signalHistory];
}

export function getRecentSignals(hours = 24): TrackedSignal[] {
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  return signalHistory.filter(s => s.detectedAt >= cutoff);
}
