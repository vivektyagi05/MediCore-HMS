import Redis from "ioredis";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

let primaryClient = null;
let pubClient = null;
let subClient = null;

const createClient = (label) => {
  const client = new Redis(env.redisUrl, {
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
    lazyConnect: true,
    retryStrategy: (times) => Math.min(times * 250, 3000),
  });
  client.on("error", (err) => {
    logger.warn(`Redis ${label} error`, { message: err?.message });
  });
  return client;
};

export function isRedisConfigured() {
  return Boolean(env.redisUrl);
}

export async function getRedisClient() {
  if (!isRedisConfigured()) return null;
  if (!primaryClient) {
    primaryClient = createClient("primary");
    await primaryClient.connect();
    logger.info("Redis primary client connected");
  }
  return primaryClient;
}

export async function getRedisPubSubPair() {
  if (!isRedisConfigured()) return null;
  if (!pubClient || !subClient) {
    pubClient = createClient("pub");
    subClient = pubClient.duplicate();
    await Promise.all([pubClient.connect(), subClient.connect()]);
    logger.info("Redis pub/sub clients connected for Socket.IO adapter");
  }
  return { pubClient, subClient };
}

export async function checkRedisHealth() {
  if (!isRedisConfigured()) {
    return { configured: false, ok: true, mode: "in_memory_fallback" };
  }
  try {
    const client = await getRedisClient();
    const pong = await client.ping();
    return { configured: true, ok: pong === "PONG", mode: "redis" };
  } catch (error) {
    return { configured: true, ok: false, mode: "redis", error: String(error?.message || error).slice(0, 120) };
  }
}

export async function disconnectRedis() {
  const clients = [primaryClient, pubClient, subClient].filter(Boolean);
  primaryClient = null;
  pubClient = null;
  subClient = null;
  await Promise.allSettled(clients.map((c) => c.quit()));
}
