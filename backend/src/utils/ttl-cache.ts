/**
 * Bounded in-memory TTL cache for expensive public read paths.
 *
 * Entries expire lazily on read; when the map is full the oldest inserted
 * key is evicted (Map preserves insertion order). Values are stored as-is —
 * callers must only cache immutable, publicly shareable data.
 */
export interface TtlCache<T> {
  get(key: string): T | undefined;
  set(key: string, value: T): void;
  clear(): void;
  readonly size: number;
}

export function createTtlCache<T>(options: {
  ttlMs: number;
  maxEntries: number;
}): TtlCache<T> {
  const entries = new Map<string, { value: T; expiresAt: number }>();
  const now = () => Date.now();

  function purgeExpired(): void {
    const at = now();
    for (const [key, entry] of entries) {
      if (entry.expiresAt <= at) {
        entries.delete(key);
      }
    }
  }

  return {
    get(key: string): T | undefined {
      const entry = entries.get(key);
      if (!entry) {
        return undefined;
      }
      if (entry.expiresAt <= now()) {
        entries.delete(key);
        return undefined;
      }
      return entry.value;
    },

    set(key: string, value: T): void {
      if (entries.size >= options.maxEntries) {
        purgeExpired();
        if (entries.size >= options.maxEntries && !entries.has(key)) {
          const oldest = entries.keys().next().value;
          if (oldest !== undefined) {
            entries.delete(oldest);
          }
        }
      }
      entries.set(key, { value, expiresAt: now() + options.ttlMs });
    },

    clear(): void {
      entries.clear();
    },

    get size(): number {
      return entries.size;
    },
  };
}
