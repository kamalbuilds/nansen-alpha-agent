import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  formatAlert,
  sendAlert,
  broadcastAlert,
  updateScanStatus,
  getSubscriberCount,
  getSubscribers,
  type AlertMessage,
} from '../lib/telegram.js';

function alert(overrides: Partial<AlertMessage> = {}): AlertMessage {
  return {
    type: 'divergence',
    title: 'ETH Divergence Detected',
    body: 'Smart money accumulating while crowd is bearish. 85% confidence.',
    conviction: 78,
    tokens: ['ETH'],
    chains: ['ethereum', 'base', 'arbitrum'],
    ...overrides,
  };
}

describe('telegram', () => {
  beforeEach(() => {
    vi.stubEnv('NANSEN_MOCK', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('formatAlert', () => {
    it('includes the title', () => {
      const formatted = formatAlert(alert());
      expect(formatted).toContain('ETH Divergence Detected');
    });

    it('includes the body text', () => {
      const formatted = formatAlert(alert());
      expect(formatted).toContain('Smart money accumulating');
    });

    it('includes conviction score', () => {
      const formatted = formatAlert(alert({ conviction: 92 }));
      expect(formatted).toContain('92/100');
    });

    it('includes token list', () => {
      const formatted = formatAlert(alert({ tokens: ['ETH', 'BTC'] }));
      expect(formatted).toContain('ETH, BTC');
    });

    it('includes chain list', () => {
      const formatted = formatAlert(alert({ chains: ['ethereum', 'solana'] }));
      expect(formatted).toContain('ethereum, solana');
    });

    it('uses warning emoji for divergence type', () => {
      const formatted = formatAlert(alert({ type: 'divergence' }));
      expect(formatted).toContain('\u{26A0}');
    });

    it('uses alert emoji for syndicate type', () => {
      const formatted = formatAlert(alert({ type: 'syndicate' }));
      expect(formatted).toContain('\u{1F6A8}');
    });

    it('uses checkmark emoji for convergence type', () => {
      const formatted = formatAlert(alert({ type: 'convergence' }));
      expect(formatted).toContain('\u{2705}');
    });

    it('builds a conviction bar with filled and empty blocks', () => {
      const formatted = formatAlert(alert({ conviction: 70 }));
      // 70/100 = 7 filled blocks, 3 empty
      expect(formatted).toContain('\u{2588}'.repeat(7));
      expect(formatted).toContain('\u{2591}'.repeat(3));
    });

    it('includes the Nansen Alpha Agent signature', () => {
      const formatted = formatAlert(alert());
      expect(formatted).toContain('Nansen Alpha Agent');
    });

    it('handles empty tokens and chains', () => {
      const formatted = formatAlert(alert({ tokens: [], chains: [] }));
      expect(formatted).toContain('Tokens');
      expect(formatted).toContain('Chains');
    });
  });

  describe('sendAlert', () => {
    it('logs to console in mock mode instead of sending', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      await sendAlert('12345', alert());
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[TELEGRAM] Alert to 12345'),
      );
      consoleSpy.mockRestore();
    });

    it('does not throw in mock mode', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => {});
      await expect(sendAlert('12345', alert())).resolves.toBeUndefined();
      vi.restoreAllMocks();
    });
  });

  describe('broadcastAlert', () => {
    it('returns 0 when no subscribers', async () => {
      const sent = await broadcastAlert(alert());
      expect(sent).toBe(0);
    });
  });

  describe('updateScanStatus', () => {
    it('does not throw', () => {
      expect(() => updateScanStatus('Found 3 divergences on ETH, LINK, SOL')).not.toThrow();
    });
  });

  describe('getSubscriberCount', () => {
    it('returns a number', () => {
      expect(typeof getSubscriberCount()).toBe('number');
    });
  });

  describe('getSubscribers', () => {
    it('returns an array', () => {
      expect(Array.isArray(getSubscribers())).toBe(true);
    });
  });
});
