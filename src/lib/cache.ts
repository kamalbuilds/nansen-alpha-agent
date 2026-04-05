interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class TTLCache<T = unknown> {
  private map = new Map<string, CacheEntry<T>>();
  private defaultTTL: number;

  constructor(ttlMs: number = 60_000) {
    this.defaultTTL = ttlMs;
  }

  set(key: string, value: T, ttlMs?: number): void {
    this.map.set(key, {
      value,
      expiresAt: Date.now() + (ttlMs ?? this.defaultTTL),
    });
  }

  get(key: string): T | undefined {
    const entry = this.map.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.map.delete(key);
      return undefined;
    }
    return entry.value;
  }

  async getOrFetch(key: string, fetcher: () => Promise<T>): Promise<T> {
    const cached = this.get(key);
    if (cached !== undefined) return cached;
    const fresh = await fetcher();
    this.set(key, fresh);
    return fresh;
  }

  has(key: string): boolean {
    return this.get(key) !== undefined;
  }

  clear(): void {
    this.map.clear();
  }

  size(): number {
    // Clean expired entries first
    for (const [key, entry] of this.map.entries()) {
      if (Date.now() > entry.expiresAt) {
        this.map.delete(key);
      }
    }
    return this.map.size;
  }
}
