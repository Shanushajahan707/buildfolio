import { createTtlCache } from '../utils/ttl-cache.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('createTtlCache', () => {
  it('returns stored values until the TTL expires', async () => {
    const cache = createTtlCache<string>({ ttlMs: 40, maxEntries: 10 });
    cache.set('a', 'value-a');
    expect(cache.get('a')).toBe('value-a');

    await sleep(60);
    expect(cache.get('a')).toBeUndefined();
  });

  it('keeps values fresh inside the TTL window', async () => {
    const cache = createTtlCache<string>({ ttlMs: 10_000, maxEntries: 10 });
    cache.set('a', 'value-a');
    await sleep(20);
    expect(cache.get('a')).toBe('value-a');
  });

  it('evicts the oldest entry when maxEntries is reached', () => {
    const cache = createTtlCache<number>({ ttlMs: 60_000, maxEntries: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);

    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe(2);
    expect(cache.get('c')).toBe(3);
    expect(cache.size).toBe(2);
  });

  it('purges expired entries before evicting live ones', async () => {
    const cache = createTtlCache<number>({ ttlMs: 30, maxEntries: 2 });
    cache.set('old', 1);
    await sleep(60);
    cache.set('b', 2);
    cache.set('c', 3);

    expect(cache.get('b')).toBe(2);
    expect(cache.get('c')).toBe(3);
    expect(cache.size).toBe(2);
  });

  it('overwrites an existing key without growing the map', () => {
    const cache = createTtlCache<string>({ ttlMs: 60_000, maxEntries: 2 });
    cache.set('a', 'first');
    cache.set('a', 'second');
    cache.set('b', 'third');

    expect(cache.get('a')).toBe('second');
    expect(cache.get('b')).toBe('third');
    expect(cache.size).toBe(2);
  });

  it('clear removes all entries', () => {
    const cache = createTtlCache<string>({ ttlMs: 60_000, maxEntries: 10 });
    cache.set('a', '1');
    cache.set('b', '2');
    cache.clear();
    expect(cache.size).toBe(0);
    expect(cache.get('a')).toBeUndefined();
  });
});
