import { getRedisClient, isRedisConfigured } from "../config/redis.js";
import { logger } from "../utils/logger.js";

/**
 * Shared Redis-backed store for express-rate-limit v8.
 * Falls back transparently to in-memory increment when Redis is not configured
 * or temporarily unreachable, so single-instance dev/test never breaks.
 */
export function createRedisRateLimitStore(prefix = "rl:api:") {
  const memoryHits = new Map();
  let windowMs = 60_000;

  return {
    init(options) {
      windowMs = options.windowMs || 60_000;
    },

    async increment(key) {
      const fullKey = `${prefix}${key}`;
      if (isRedisConfigured()) {
        try {
          const client = await getRedisClient();
          const tx = client.multi();
          tx.incr(fullKey);
          tx.pttl(fullKey);
          const results = await tx.exec();
          const totalHits = Number(results?.[0]?.[1] || 1);
          let pttl = Number(results?.[1]?.[1] || -1);
          if (pttl < 0) {
            await client.pexpire(fullKey, windowMs);
            pttl = windowMs;
          }
          return {
            totalHits,
            resetTime: new Date(Date.now() + pttl),
          };
        } catch (error) {
          logger.warn("Redis rate-limit fallback to memory", { message: error?.message });
        }
      }

      const now = Date.now();
      const entry = memoryHits.get(fullKey);
      if (!entry || entry.resetAt <= now) {
        const next = { hits: 1, resetAt: now + windowMs };
        memoryHits.set(fullKey, next);
        return { totalHits: 1, resetTime: new Date(next.resetAt) };
      }
      entry.hits += 1;
      return { totalHits: entry.hits, resetTime: new Date(entry.resetAt) };
    },

    async decrement(key) {
      const fullKey = `${prefix}${key}`;
      if (isRedisConfigured()) {
        try {
          const client = await getRedisClient();
          await client.decr(fullKey);
          return;
        } catch {
          // ignore fallback
        }
      }
      const entry = memoryHits.get(fullKey);
      if (entry && entry.hits > 0) entry.hits -= 1;
    },

    async resetKey(key) {
      const fullKey = `${prefix}${key}`;
      if (isRedisConfigured()) {
        try {
          const client = await getRedisClient();
          await client.del(fullKey);
        } catch {
          // ignore
        }
      }
      memoryHits.delete(fullKey);
    },
  };
}
