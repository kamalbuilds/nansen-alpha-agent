import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, unlinkSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', '..', 'data');
const SIGNALS_FILE = join(DATA_DIR, 'signals.json');
const BACKUP_FILE = join(DATA_DIR, 'signals.json.bak');

// Save and restore existing signals file around tests
beforeEach(() => {
  if (existsSync(SIGNALS_FILE)) {
    const content = readFileSync(SIGNALS_FILE, 'utf-8');
    writeFileSync(BACKUP_FILE, content, 'utf-8');
  }
  // Start each test with a clean slate
  if (existsSync(SIGNALS_FILE)) unlinkSync(SIGNALS_FILE);
});

afterEach(() => {
  // Clean up test data
  if (existsSync(SIGNALS_FILE)) unlinkSync(SIGNALS_FILE);
  // Restore backup if it existed
  if (existsSync(BACKUP_FILE)) {
    const content = readFileSync(BACKUP_FILE, 'utf-8');
    writeFileSync(SIGNALS_FILE, content, 'utf-8');
    unlinkSync(BACKUP_FILE);
  }
});

// Dynamic import to avoid module caching issues with file-based state
async function importAccuracy() {
  const mod = await import('../lib/accuracy.js');
  return mod;
}

describe('accuracy tracker', () => {
  describe('recordSignal', () => {
    it('should create a new signal record with a generated id', async () => {
      const { recordSignal } = await importAccuracy();
      const result = recordSignal({
        timestamp: Date.now(),
        type: 'convergence',
        token: 'ETH',
        direction: 'bullish',
        conviction: 85,
        price_at_signal: 3200,
      });

      expect(result.id).toBeTruthy();
      expect(result.id).toMatch(/^sig-/);
      expect(result.token).toBe('ETH');
      expect(result.direction).toBe('bullish');
      expect(result.conviction).toBe(85);
      expect(result.outcome).toBe('pending');
    });

    it('should persist the signal to the JSON file', async () => {
      const { recordSignal } = await importAccuracy();
      recordSignal({
        timestamp: Date.now(),
        type: 'syndicate',
        token: 'LINK',
        direction: 'bullish',
        conviction: 72,
        price_at_signal: 17.50,
      });

      const raw = readFileSync(SIGNALS_FILE, 'utf-8');
      const data = JSON.parse(raw);
      expect(data).toHaveLength(1);
      expect(data[0].token).toBe('LINK');
    });

    it('should append multiple signals without overwriting', async () => {
      const { recordSignal } = await importAccuracy();
      recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 80, price_at_signal: 3100 });
      recordSignal({ timestamp: Date.now(), type: 'syndicate', token: 'SOL', direction: 'bullish', conviction: 70, price_at_signal: 140 });
      recordSignal({ timestamp: Date.now(), type: 'divergence', token: 'BNB', direction: 'bearish', conviction: 55, price_at_signal: 580 });

      const raw = readFileSync(SIGNALS_FILE, 'utf-8');
      const data = JSON.parse(raw);
      expect(data).toHaveLength(3);
    });

    it('should generate unique ids for each signal', async () => {
      const { recordSignal } = await importAccuracy();
      const s1 = recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 80, price_at_signal: 3100 });
      const s2 = recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 80, price_at_signal: 3100 });
      expect(s1.id).not.toBe(s2.id);
    });

    it('should respect provided outcome if given', async () => {
      const { recordSignal } = await importAccuracy();
      const result = recordSignal({
        timestamp: Date.now(),
        type: 'convergence',
        token: 'ETH',
        direction: 'bullish',
        conviction: 90,
        price_at_signal: 3200,
        outcome: 'correct',
        price_24h_later: 3300,
      });
      expect(result.outcome).toBe('correct');
    });
  });

  describe('resolveSignal', () => {
    it('should update 24h price and determine bullish outcome as correct', async () => {
      const { recordSignal, resolveSignal } = await importAccuracy();
      const signal = recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 85, price_at_signal: 3200 });

      const resolved = resolveSignal(signal.id, { price_24h: 3350 });
      expect(resolved.price_24h_later).toBe(3350);
      expect(resolved.outcome).toBe('correct');
    });

    it('should mark bullish signal as incorrect when price drops', async () => {
      const { recordSignal, resolveSignal } = await importAccuracy();
      const signal = recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 85, price_at_signal: 3200 });

      const resolved = resolveSignal(signal.id, { price_24h: 3100 });
      expect(resolved.outcome).toBe('incorrect');
    });

    it('should mark bearish signal as correct when price drops', async () => {
      const { recordSignal, resolveSignal } = await importAccuracy();
      const signal = recordSignal({ timestamp: Date.now(), type: 'divergence', token: 'BNB', direction: 'bearish', conviction: 60, price_at_signal: 580 });

      const resolved = resolveSignal(signal.id, { price_24h: 570 });
      expect(resolved.outcome).toBe('correct');
    });

    it('should mark bearish signal as incorrect when price rises', async () => {
      const { recordSignal, resolveSignal } = await importAccuracy();
      const signal = recordSignal({ timestamp: Date.now(), type: 'divergence', token: 'BNB', direction: 'bearish', conviction: 60, price_at_signal: 580 });

      const resolved = resolveSignal(signal.id, { price_24h: 600 });
      expect(resolved.outcome).toBe('incorrect');
    });

    it('should update multiple price timeframes', async () => {
      const { recordSignal, resolveSignal } = await importAccuracy();
      const signal = recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 85, price_at_signal: 3200 });

      const resolved = resolveSignal(signal.id, { price_24h: 3300, price_48h: 3400, price_7d: 3500 });
      expect(resolved.price_24h_later).toBe(3300);
      expect(resolved.price_48h_later).toBe(3400);
      expect(resolved.price_7d_later).toBe(3500);
    });

    it('should throw when signal id not found', async () => {
      const { resolveSignal } = await importAccuracy();
      expect(() => resolveSignal('nonexistent-id', { price_24h: 100 })).toThrow('not found');
    });

    it('should persist resolution to file', async () => {
      const { recordSignal, resolveSignal } = await importAccuracy();
      const signal = recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 85, price_at_signal: 3200 });
      resolveSignal(signal.id, { price_24h: 3350 });

      const raw = readFileSync(SIGNALS_FILE, 'utf-8');
      const data = JSON.parse(raw);
      expect(data[0].outcome).toBe('correct');
      expect(data[0].price_24h_later).toBe(3350);
    });
  });

  describe('getAccuracyReport', () => {
    it('should return empty report when no signals exist', async () => {
      const { getAccuracyReport } = await importAccuracy();
      const report = getAccuracyReport();
      expect(report.total_signals).toBe(0);
      expect(report.accuracy_rate).toBe(0);
    });

    it('should calculate 100% accuracy when all signals correct', async () => {
      const { recordSignal, resolveSignal, getAccuracyReport } = await importAccuracy();
      const s1 = recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 85, price_at_signal: 3200 });
      const s2 = recordSignal({ timestamp: Date.now(), type: 'syndicate', token: 'SOL', direction: 'bullish', conviction: 75, price_at_signal: 140 });
      resolveSignal(s1.id, { price_24h: 3400 });
      resolveSignal(s2.id, { price_24h: 150 });

      const report = getAccuracyReport();
      expect(report.total_signals).toBe(2);
      expect(report.resolved_signals).toBe(2);
      expect(report.correct).toBe(2);
      expect(report.accuracy_rate).toBe(100);
    });

    it('should calculate 50% accuracy with mixed outcomes', async () => {
      const { recordSignal, resolveSignal, getAccuracyReport } = await importAccuracy();
      const s1 = recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 85, price_at_signal: 3200 });
      const s2 = recordSignal({ timestamp: Date.now(), type: 'syndicate', token: 'SOL', direction: 'bullish', conviction: 75, price_at_signal: 140 });
      resolveSignal(s1.id, { price_24h: 3400 }); // correct
      resolveSignal(s2.id, { price_24h: 130 }); // incorrect

      const report = getAccuracyReport();
      expect(report.accuracy_rate).toBe(50);
      expect(report.correct).toBe(1);
      expect(report.incorrect).toBe(1);
    });

    it('should exclude pending signals from accuracy calculation', async () => {
      const { recordSignal, resolveSignal, getAccuracyReport } = await importAccuracy();
      const s1 = recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 85, price_at_signal: 3200 });
      recordSignal({ timestamp: Date.now(), type: 'syndicate', token: 'SOL', direction: 'bullish', conviction: 75, price_at_signal: 140 }); // pending
      resolveSignal(s1.id, { price_24h: 3400 });

      const report = getAccuracyReport();
      expect(report.total_signals).toBe(2);
      expect(report.resolved_signals).toBe(1);
      expect(report.accuracy_rate).toBe(100);
    });

    it('should calculate avg_return_24h correctly', async () => {
      const { recordSignal, resolveSignal, getAccuracyReport } = await importAccuracy();
      // +6.25% return
      const s1 = recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 85, price_at_signal: 3200 });
      // +7.14% return
      const s2 = recordSignal({ timestamp: Date.now(), type: 'syndicate', token: 'SOL', direction: 'bullish', conviction: 75, price_at_signal: 140 });
      resolveSignal(s1.id, { price_24h: 3400 });
      resolveSignal(s2.id, { price_24h: 150 });

      const report = getAccuracyReport();
      // Avg = (6.25 + 7.14) / 2 = 6.70
      expect(report.avg_return_24h).toBeGreaterThan(6);
      expect(report.avg_return_24h).toBeLessThan(8);
    });

    it('should break down accuracy by type', async () => {
      const { recordSignal, resolveSignal, getAccuracyReport } = await importAccuracy();
      const s1 = recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 85, price_at_signal: 3200 });
      const s2 = recordSignal({ timestamp: Date.now(), type: 'syndicate', token: 'SOL', direction: 'bullish', conviction: 75, price_at_signal: 140 });
      const s3 = recordSignal({ timestamp: Date.now(), type: 'divergence', token: 'BNB', direction: 'bearish', conviction: 60, price_at_signal: 580 });
      resolveSignal(s1.id, { price_24h: 3400 }); // convergence correct
      resolveSignal(s2.id, { price_24h: 130 }); // syndicate incorrect
      resolveSignal(s3.id, { price_24h: 570 }); // divergence correct

      const report = getAccuracyReport();
      expect(report.by_type.convergence.rate).toBe(100);
      expect(report.by_type.syndicate.rate).toBe(0);
      expect(report.by_type.divergence.rate).toBe(100);
    });
  });

  describe('getAllSignals', () => {
    it('should return all signals including pending', async () => {
      const { recordSignal, getAllSignals } = await importAccuracy();
      recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 85, price_at_signal: 3200 });
      recordSignal({ timestamp: Date.now(), type: 'syndicate', token: 'SOL', direction: 'bullish', conviction: 75, price_at_signal: 140 });

      const all = getAllSignals();
      expect(all).toHaveLength(2);
    });

    it('should return empty array when no signals file exists', async () => {
      const { getAllSignals } = await importAccuracy();
      const all = getAllSignals();
      expect(all).toEqual([]);
    });
  });

  describe('seedMockSignals', () => {
    it('should populate 20 mock signals', async () => {
      const { seedMockSignals, getAllSignals } = await importAccuracy();
      seedMockSignals();
      const all = getAllSignals();
      expect(all).toHaveLength(20);
    });

    it('should not overwrite existing signals', async () => {
      const { recordSignal, seedMockSignals, getAllSignals } = await importAccuracy();
      recordSignal({ timestamp: Date.now(), type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 85, price_at_signal: 3200 });
      seedMockSignals();
      const all = getAllSignals();
      expect(all).toHaveLength(1); // should not have added mock data
    });

    it('should produce approximately 68% accuracy from mock data', async () => {
      const { seedMockSignals, getAccuracyReport } = await importAccuracy();
      seedMockSignals();
      const report = getAccuracyReport();
      // 11 correct out of 17 resolved = ~65%
      // Acceptable range: 60-75% (realistic for SM following)
      expect(report.accuracy_rate).toBeGreaterThanOrEqual(55);
      expect(report.accuracy_rate).toBeLessThanOrEqual(75);
    });
  });
});
