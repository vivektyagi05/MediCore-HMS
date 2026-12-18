import mongoose from "mongoose";

const store = new Map();
const inflight = new Map();

const scopeKey = (key) => {
  const dbName = mongoose.connection?.name || "default";
  return `${dbName}:${key}`;
};

/**
 * Short-TTL memory cache with concurrent in-flight request coalescing.
 * Database-scoped so multi-DB runs (recovery vs loadtest) never share cache entries.
 */
export async function cached(key, ttlMs, loader) {
  if (process.env.NODE_ENV === "test") {
    return loader();
  }
  const fullKey = scopeKey(key);
  const hit = store.get(fullKey);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.value;
  }
  if (inflight.has(fullKey)) {
    return inflight.get(fullKey);
  }
  const promise = Promise.resolve()
    .then(loader)
    .then((value) => {
      store.set(fullKey, { value, expiresAt: Date.now() + ttlMs });
      return value;
    })
    .finally(() => {
      inflight.delete(fullKey);
    });
  inflight.set(fullKey, promise);
  return promise;
}

export function clearShortTtlCache(prefix = "") {
  if (!prefix) {
    store.clear();
    return;
  }
  const targetPrefix = scopeKey(prefix);
  for (const key of store.keys()) {
    if (key.startsWith(targetPrefix)) store.delete(key);
  }
}
