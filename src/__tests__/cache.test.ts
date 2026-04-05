import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TTLCache } from '../lib/cache.js';

describe('TTLCache', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stores and retrieves a value', () => {
    const cache = new TTLCache<string>();
    cache.set('a', 'alpha');
    expect(cache.get('a')).toBe('alpha');
  });

  it('returns undefined for a missing key', () => {
    const cache = new TTLCache<string>();
    expect(cache.get('missing')).toBeUndefined();
  });

  it('uses the default TTL from the constructor', () => {
    const cache = new TTLCache<string>(1000);
    cache.set('a', 'alpha');
    vi.advanceTimersByTime(999);
    expect(cache.get('a')).toBe('alpha');
  });

  it('expires entries after the default TTL', () => {
    const cache = new TTLCache<string>(1000);
    cache.set('a', 'alpha');
    vi.advanceTimersByTime(1001);
    expect(cache.get('a')).toBeUndefined();
  });

  it('supports a per-entry TTL override', () => {
    const cache = new TTLCache<string>(10_000);
    cache.set('a', 'alpha', 500);
    vi.advanceTimersByTime(501);
    expect(cache.get('a')).toBeUndefined();
  });

  it('keeps entries alive before an override TTL expires', () => {
    const cache = new TTLCache<string>(10_000);
    cache.set('a', 'alpha', 500);
    vi.advanceTimersByTime(499);
    expect(cache.get('a')).toBe('alpha');
  });

  it('overwrites existing keys', () => {
    const cache = new TTLCache<string>();
    cache.set('a', 'alpha');
    cache.set('a', 'beta');
    expect(cache.get('a')).toBe('beta');
  });

  it('getOrFetch returns cached values without calling the fetcher', async () => {
    const cache = new TTLCache<string>();
    const fetcher = vi.fn(async () => 'fresh');
    cache.set('a', 'cached');

    await expect(cache.getOrFetch('a', fetcher)).resolves.toBe('cached');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('getOrFetch fetches and stores a fresh value when absent', async () => {
    const cache = new TTLCache<string>();
    const fetcher = vi.fn(async () => 'fresh');

    await expect(cache.getOrFetch('a', fetcher)).resolves.toBe('fresh');
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(cache.get('a')).toBe('fresh');
  });

  it('has returns true for a live entry', () => {
    const cache = new TTLCache<string>();
    cache.set('a', 'alpha');
    expect(cache.has('a')).toBe(true);
  });

  it('has returns false for an expired entry', () => {
    const cache = new TTLCache<string>(1000);
    cache.set('a', 'alpha');
    vi.advanceTimersByTime(1001);
    expect(cache.has('a')).toBe(false);
  });

  it('clear removes all entries', () => {
    const cache = new TTLCache<string>();
    cache.set('a', 'alpha');
    cache.set('b', 'beta');
    cache.clear();
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBeUndefined();
  });

  it('size counts only live entries', () => {
    const cache = new TTLCache<string>(1000);
    cache.set('a', 'alpha');
    cache.set('b', 'beta', 5000);
    vi.advanceTimersByTime(1001);
    expect(cache.size()).toBe(1);
  });

  it('size removes expired entries from the internal map', () => {
    const cache = new TTLCache<string>(1000);
    cache.set('a', 'alpha');
    vi.advanceTimersByTime(1001);
    expect(cache.size()).toBe(0);
    expect(cache.get('a')).toBeUndefined();
  });

  it('size is zero after clear', () => {
    const cache = new TTLCache<string>();
    cache.set('a', 'alpha');
    cache.clear();
    expect(cache.size()).toBe(0);
  });
});
