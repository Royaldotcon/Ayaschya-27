/**
 * Multi-tier server cache with L1 in-memory TTL/SWR + optional L2 Upstash Redis REST API.
 *
 * - L1 (in-process Map): sub-millisecond reads on warm instances, bounded size.
 * - L2 (Upstash Redis REST): shared distributed cache across serverless instances
 *   whenever `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set.
 * - Single-flight coalescing: concurrent cold requests share one upstream fetch.
 * - Fail-open: Redis errors/timeouts gracefully fall back to L1/fetcher.
 */

interface CacheEnvelope<T> {
  value: T;
  freshUntil: number;
  staleUntil: number;
}

export interface CacheOptions {
  /** Fresh duration in seconds (default: 60s). */
  ttlSeconds?: number;
  /** Extra stale-while-revalidate window in seconds (default: 300s). */
  staleSeconds?: number;
}

const MAX_L1_ENTRIES = 200;
const REDIS_TIMEOUT_MS = 2000;
const KEY_PREFIX = 'ayaschya:v1:';

const l1Cache = new Map<string, CacheEnvelope<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url, token };
}

export function isRedisConfigured(): boolean {
  return getRedisConfig() !== null;
}

function setL1<T>(key: string, envelope: CacheEnvelope<T>): void {
  if (l1Cache.size >= MAX_L1_ENTRIES && !l1Cache.has(key)) {
    const oldestKey = l1Cache.keys().next().value;
    if (oldestKey) l1Cache.delete(oldestKey);
  }
  l1Cache.set(key, envelope);
}

async function redisGet<T>(fullKey: string): Promise<CacheEnvelope<T> | null> {
  const cfg = getRedisConfig();
  if (!cfg) return null;

  try {
    const res = await fetch(`${cfg.url}/get/${encodeURIComponent(fullKey)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${cfg.token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string | null };
    if (!data.result) return null;
    return JSON.parse(data.result) as CacheEnvelope<T>;
  } catch {
    return null;
  }
}

async function redisSet<T>(
  fullKey: string,
  envelope: CacheEnvelope<T>,
  expireSeconds: number
): Promise<void> {
  const cfg = getRedisConfig();
  if (!cfg) return;

  try {
    await fetch(`${cfg.url}/set/${encodeURIComponent(fullKey)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([JSON.stringify(envelope), 'EX', Math.max(10, Math.round(expireSeconds))]),
      cache: 'no-store',
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });
  } catch {
    // Fail open: cache write errors must never break rendering
  }
}

async function redisDel(fullKeys: string[]): Promise<void> {
  const cfg = getRedisConfig();
  if (!cfg || fullKeys.length === 0) return;

  try {
    await fetch(`${cfg.url}/del`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(fullKeys),
      cache: 'no-store',
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });
  } catch {
    // Fail open
  }
}

async function refreshKey<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlSeconds: number,
  staleSeconds: number
): Promise<T> {
  const existing = inFlight.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const fullKey = `${KEY_PREFIX}${key}`;
  const promise = (async () => {
    try {
      const value = await fetcher();
      const now = Date.now();
      const envelope: CacheEnvelope<T> = {
        value,
        freshUntil: now + ttlSeconds * 1000,
        staleUntil: now + (ttlSeconds + staleSeconds) * 1000,
      };
      setL1(key, envelope);
      void redisSet(fullKey, envelope, ttlSeconds + staleSeconds);
      return value;
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, promise);
  return promise;
}

/**
 * Retrieve a cached value using L1 memory -> L2 Upstash Redis -> single-flight fetcher.
 * Serves stale values immediately within `staleSeconds` while refreshing in the background.
 */
export async function cachedFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: CacheOptions = {}
): Promise<T> {
  const ttlSeconds = options.ttlSeconds ?? 60;
  const staleSeconds = options.staleSeconds ?? 300;
  const now = Date.now();

  // 1. L1 in-memory check
  const local = l1Cache.get(key) as CacheEnvelope<T> | undefined;
  if (local) {
    if (now < local.freshUntil) {
      return local.value;
    }
    if (now < local.staleUntil) {
      void refreshKey(key, fetcher, ttlSeconds, staleSeconds).catch(() => undefined);
      return local.value;
    }
  }

  // 2. L2 Upstash Redis check (when configured)
  const fullKey = `${KEY_PREFIX}${key}`;
  const remote = await redisGet<T>(fullKey);
  if (remote) {
    setL1(key, remote);
    if (now < remote.freshUntil) {
      return remote.value;
    }
    if (now < remote.staleUntil) {
      void refreshKey(key, fetcher, ttlSeconds, staleSeconds).catch(() => undefined);
      return remote.value;
    }
  }

  // 3. Cache miss or fully expired: coalesced upstream fetch
  return refreshKey(key, fetcher, ttlSeconds, staleSeconds);
}

/**
 * Invalidate one or more logical cache keys from both L1 memory and L2 Redis.
 */
export async function invalidateCache(keys: string[]): Promise<void> {
  const fullKeys: string[] = [];
  for (const key of keys) {
    l1Cache.delete(key);
    fullKeys.push(`${KEY_PREFIX}${key}`);
  }
  await redisDel(fullKeys);
}
