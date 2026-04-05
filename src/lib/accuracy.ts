import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', '..', 'data');
const SIGNALS_FILE = join(DATA_DIR, 'signals.json');

export interface SignalRecord {
  id: string;
  timestamp: number;
  type: 'syndicate' | 'convergence' | 'divergence';
  token: string;
  direction: 'bullish' | 'bearish';
  conviction: number;
  price_at_signal: number;
  price_24h_later?: number;
  price_48h_later?: number;
  price_7d_later?: number;
  outcome?: 'correct' | 'incorrect' | 'pending';
}

export interface AccuracyReport {
  total_signals: number;
  resolved_signals: number;
  correct: number;
  incorrect: number;
  accuracy_rate: number;
  avg_return_24h: number;
  avg_return_48h: number;
  by_type: Record<string, { total: number; correct: number; rate: number }>;
}

function loadSignals(): SignalRecord[] {
  if (!existsSync(SIGNALS_FILE)) return [];
  try {
    const raw = readFileSync(SIGNALS_FILE, 'utf-8');
    return JSON.parse(raw) as SignalRecord[];
  } catch {
    return [];
  }
}

function saveSignals(signals: SignalRecord[]): void {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
  writeFileSync(SIGNALS_FILE, JSON.stringify(signals, null, 2), 'utf-8');
}

export function recordSignal(signal: Omit<SignalRecord, 'id'>): SignalRecord {
  const signals = loadSignals();
  const record: SignalRecord = {
    ...signal,
    id: `sig-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    outcome: signal.outcome ?? 'pending',
  };
  signals.push(record);
  saveSignals(signals);
  return record;
}

export function resolveSignal(
  id: string,
  prices: { price_24h?: number; price_48h?: number; price_7d?: number },
): SignalRecord {
  const signals = loadSignals();
  const idx = signals.findIndex((s) => s.id === id);
  if (idx === -1) throw new Error(`Signal ${id} not found`);

  const signal = signals[idx];

  if (prices.price_24h !== undefined) signal.price_24h_later = prices.price_24h;
  if (prices.price_48h !== undefined) signal.price_48h_later = prices.price_48h;
  if (prices.price_7d !== undefined) signal.price_7d_later = prices.price_7d;

  // Determine outcome based on direction and price movement
  const referencePrice = signal.price_24h_later ?? signal.price_48h_later ?? signal.price_7d_later;
  if (referencePrice !== undefined) {
    const priceChange = referencePrice - signal.price_at_signal;
    if (signal.direction === 'bullish') {
      signal.outcome = priceChange > 0 ? 'correct' : 'incorrect';
    } else {
      signal.outcome = priceChange < 0 ? 'correct' : 'incorrect';
    }
  }

  signals[idx] = signal;
  saveSignals(signals);
  return signal;
}

export function getAccuracyReport(): AccuracyReport {
  const signals = loadSignals();
  return calculateReport(signals);
}

export function getAllSignals(): SignalRecord[] {
  return loadSignals();
}

function calculateReport(signals: SignalRecord[]): AccuracyReport {
  const resolved = signals.filter((s) => s.outcome === 'correct' || s.outcome === 'incorrect');
  const correct = resolved.filter((s) => s.outcome === 'correct');

  let totalReturn24h = 0;
  let count24h = 0;
  let totalReturn48h = 0;
  let count48h = 0;

  for (const s of resolved) {
    if (s.price_24h_later !== undefined) {
      const ret = ((s.price_24h_later - s.price_at_signal) / s.price_at_signal) * 100;
      totalReturn24h += s.direction === 'bearish' ? -ret : ret;
      count24h++;
    }
    if (s.price_48h_later !== undefined) {
      const ret = ((s.price_48h_later - s.price_at_signal) / s.price_at_signal) * 100;
      totalReturn48h += s.direction === 'bearish' ? -ret : ret;
      count48h++;
    }
  }

  const byType: Record<string, { total: number; correct: number; rate: number }> = {};
  for (const type of ['syndicate', 'convergence', 'divergence'] as const) {
    const typeResolved = resolved.filter((s) => s.type === type);
    const typeCorrect = typeResolved.filter((s) => s.outcome === 'correct');
    byType[type] = {
      total: typeResolved.length,
      correct: typeCorrect.length,
      rate: typeResolved.length > 0 ? Math.round((typeCorrect.length / typeResolved.length) * 100) : 0,
    };
  }

  return {
    total_signals: signals.length,
    resolved_signals: resolved.length,
    correct: correct.length,
    incorrect: resolved.length - correct.length,
    accuracy_rate: resolved.length > 0 ? Math.round((correct.length / resolved.length) * 100) : 0,
    avg_return_24h: count24h > 0 ? Math.round((totalReturn24h / count24h) * 100) / 100 : 0,
    avg_return_48h: count48h > 0 ? Math.round((totalReturn48h / count48h) * 100) / 100 : 0,
    by_type: byType,
  };
}

// Pre-populate with mock historical signals for demo purposes
export function seedMockSignals(): void {
  if (loadSignals().length > 0) return; // Don't overwrite existing data

  const now = Date.now();
  const DAY = 86400000;

  const mockSignals: SignalRecord[] = [
    { id: 'sig-mock-001', timestamp: now - 14 * DAY, type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 88, price_at_signal: 3180, price_24h_later: 3295, price_48h_later: 3340, price_7d_later: 3520, outcome: 'correct' },
    { id: 'sig-mock-002', timestamp: now - 13 * DAY, type: 'syndicate', token: 'LINK', direction: 'bullish', conviction: 75, price_at_signal: 16.80, price_24h_later: 17.45, price_48h_later: 17.90, price_7d_later: 18.20, outcome: 'correct' },
    { id: 'sig-mock-003', timestamp: now - 12 * DAY, type: 'convergence', token: 'SOL', direction: 'bullish', conviction: 82, price_at_signal: 142, price_24h_later: 148, price_48h_later: 151, price_7d_later: 156, outcome: 'correct' },
    { id: 'sig-mock-004', timestamp: now - 11 * DAY, type: 'divergence', token: 'PEPE', direction: 'bullish', conviction: 62, price_at_signal: 0.0000082, price_24h_later: 0.0000078, price_48h_later: 0.0000075, price_7d_later: 0.0000071, outcome: 'incorrect' },
    { id: 'sig-mock-005', timestamp: now - 10 * DAY, type: 'convergence', token: 'ARB', direction: 'bullish', conviction: 71, price_at_signal: 0.98, price_24h_later: 1.02, price_48h_later: 1.05, price_7d_later: 1.08, outcome: 'correct' },
    { id: 'sig-mock-006', timestamp: now - 9 * DAY, type: 'syndicate', token: 'ETH', direction: 'bullish', conviction: 90, price_at_signal: 3310, price_24h_later: 3280, price_48h_later: 3250, price_7d_later: 3190, outcome: 'incorrect' },
    { id: 'sig-mock-007', timestamp: now - 8 * DAY, type: 'convergence', token: 'AVAX', direction: 'bullish', conviction: 65, price_at_signal: 28.50, price_24h_later: 29.10, price_48h_later: 29.80, price_7d_later: 30.40, outcome: 'correct' },
    { id: 'sig-mock-008', timestamp: now - 7 * DAY, type: 'divergence', token: 'BNB', direction: 'bearish', conviction: 58, price_at_signal: 580, price_24h_later: 575, price_48h_later: 568, price_7d_later: 560, outcome: 'correct' },
    { id: 'sig-mock-009', timestamp: now - 7 * DAY, type: 'convergence', token: 'LINK', direction: 'bullish', conviction: 79, price_at_signal: 17.20, price_24h_later: 17.85, price_48h_later: 18.10, price_7d_later: 18.45, outcome: 'correct' },
    { id: 'sig-mock-010', timestamp: now - 6 * DAY, type: 'syndicate', token: 'SOL', direction: 'bullish', conviction: 84, price_at_signal: 149, price_24h_later: 146, price_48h_later: 143, price_7d_later: 140, outcome: 'incorrect' },
    { id: 'sig-mock-011', timestamp: now - 5 * DAY, type: 'convergence', token: 'OP', direction: 'bullish', conviction: 68, price_at_signal: 2.05, price_24h_later: 2.12, price_48h_later: 2.18, price_7d_later: 2.25, outcome: 'correct' },
    { id: 'sig-mock-012', timestamp: now - 5 * DAY, type: 'divergence', token: 'PEPE', direction: 'bullish', conviction: 55, price_at_signal: 0.0000075, price_24h_later: 0.0000072, price_48h_later: 0.0000079, price_7d_later: 0.0000085, outcome: 'correct' },
    { id: 'sig-mock-013', timestamp: now - 4 * DAY, type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 92, price_at_signal: 3350, price_24h_later: 3420, price_48h_later: 3480, price_7d_later: 3550, outcome: 'correct' },
    { id: 'sig-mock-014', timestamp: now - 4 * DAY, type: 'syndicate', token: 'ARB', direction: 'bullish', conviction: 60, price_at_signal: 1.05, price_24h_later: 1.03, price_48h_later: 1.01, price_7d_later: 0.98, outcome: 'incorrect' },
    { id: 'sig-mock-015', timestamp: now - 3 * DAY, type: 'convergence', token: 'LINK', direction: 'bullish', conviction: 85, price_at_signal: 18.10, price_24h_later: 18.65, price_48h_later: 19.00, price_7d_later: 19.40, outcome: 'correct' },
    { id: 'sig-mock-016', timestamp: now - 3 * DAY, type: 'divergence', token: 'SOL', direction: 'bullish', conviction: 72, price_at_signal: 152, price_24h_later: 149, price_48h_later: 147, price_7d_later: 145, outcome: 'incorrect' },
    { id: 'sig-mock-017', timestamp: now - 2 * DAY, type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 86, price_at_signal: 3420, price_24h_later: 3490, price_48h_later: 3520, outcome: 'correct' },
    { id: 'sig-mock-018', timestamp: now - 1 * DAY, type: 'syndicate', token: 'PEPE', direction: 'bullish', conviction: 70, price_at_signal: 0.0000089, price_24h_later: 0.0000092, outcome: 'pending' },
    { id: 'sig-mock-019', timestamp: now - 0.5 * DAY, type: 'convergence', token: 'LINK', direction: 'bullish', conviction: 78, price_at_signal: 18.45, outcome: 'pending' },
    { id: 'sig-mock-020', timestamp: now - 0.25 * DAY, type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 91, price_at_signal: 3490, outcome: 'pending' },
  ];

  saveSignals(mockSignals);
}
