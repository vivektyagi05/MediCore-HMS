import { getRedisClient, isRedisConfigured } from "../config/redis.js";

const buckets = new Map();

const prune = (timestamps, windowMs, now) => timestamps.filter((ts) => now - ts < windowMs);

const SWEEP_INTERVAL_MS = 60_000;
const sweepTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, timestamps] of buckets) {
    const latest = timestamps[timestamps.length - 1];
    if (!latest || now - latest >= 15 * 60 * 1000) buckets.delete(key);
  }
}, SWEEP_INTERVAL_MS);
sweepTimer.unref?.();

/**
 * Shared Redis-capable account-keyed rate limiter with automatic in-memory fallback.
 */
export const accountRateLimit = ({ windowMs, max, keyFn, message }) => async (req, res, next) => {
  const identity = keyFn(req);
  if (!identity) return next();

  const key = `arl:${req.baseUrl}${req.path}:${identity}`;
  const now = Date.now();

  if (isRedisConfigured()) {
    try {
      const client = await getRedisClient();
      const count = await client.incr(key);
      let ttlMs = await client.pttl(key);
      if (ttlMs < 0) {
        await client.pexpire(key, windowMs);
        ttlMs = windowMs;
      }
      if (count > max) {
        const retryAfterSeconds = Math.max(1, Math.ceil(ttlMs / 1000));
        res.set("Retry-After", String(retryAfterSeconds));
        return res.status(429).json({ success: false, message, retryAfterSeconds });
      }
      return next();
    } catch {
      // Fall through to process-local limiter on transient Redis error
    }
  }

  const existing = prune(buckets.get(key) || [], windowMs, now);

  if (existing.length >= max) {
    const oldest = existing[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    res.set("Retry-After", String(retryAfterSeconds));
    res.status(429).json({
      success: false,
      message,
      retryAfterSeconds,
    });
    return;
  }

  existing.push(now);
  buckets.set(key, existing);
  return next();
};

export const normalizeEmailKey = (req) => {
  const email = req.body?.email;
  return typeof email === "string" ? email.trim().toLowerCase() : "";
};
