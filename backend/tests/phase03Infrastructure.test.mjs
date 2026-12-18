// Phase 03 — Infrastructure & Scalability unit tests.
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
process.env.MONGO_URI ||= "mongodb://127.0.0.1:27017/hms_test";
process.env.JWT_SECRET ||= "phase03_infra_test_secret_not_real_123456";

const { createRedisRateLimitStore } = await import("../middleware/rateLimitStore.js");
const { recordHttpMetric, getMetricsSnapshot } = await import("../services/metricsService.js");
const { computeBackoffMs } = await import("../services/backgroundJobQueue.js");
const { checkRedisHealth } = await import("../config/redis.js");
const { FINANCIAL_JOBS } = await import("../cron/financialScheduler.js");

// 1. Redis rate-limit store in-memory fallback
{
  const store = createRedisRateLimitStore("test:rl:");
  store.init({ windowMs: 10_000 });
  const r1 = await store.increment("ip1");
  const r2 = await store.increment("ip1");
  assert.equal(r1.totalHits, 1);
  assert.equal(r2.totalHits, 2);
  await store.decrement("ip1");
  const r3 = await store.increment("ip1");
  assert.equal(r3.totalHits, 2);
  await store.resetKey("ip1");
  const r4 = await store.increment("ip1");
  assert.equal(r4.totalHits, 1);
  console.log("PASS: rate-limit store increments, decrements, resets cleanly in fallback mode");
}

// 2. Metrics collection
{
  recordHttpMetric({ method: "GET", route: "/api/health", statusCode: 200, durationMs: 12 });
  recordHttpMetric({ method: "POST", route: "/api/appointments", statusCode: 500, durationMs: 45 });
  const snap = getMetricsSnapshot();
  assert.ok(snap.http.httpRequestsTotal >= 2);
  assert.ok(snap.http.httpErrors5xx >= 1);
  assert.ok(Array.isArray(snap.topRoutes));
  console.log("PASS: metrics collector records latency and status counters");
}

// 3. Background job backoff & scheduler wiring
{
  assert.ok(computeBackoffMs(1) < computeBackoffMs(2));
  assert.ok(computeBackoffMs(3) <= 30 * 60_000);
  assert.ok(FINANCIAL_JOBS.some((j) => j.name === "processBackgroundJobs"));
  console.log("PASS: background job exponential backoff and scheduler registration verified");
}

// 4. Redis health check reports in_memory_fallback when REDIS_URL unset
{
  const health = await checkRedisHealth();
  assert.equal(health.configured, false);
  assert.equal(health.ok, true);
  assert.equal(health.mode, "in_memory_fallback");
  console.log("PASS: Redis health check gracefully reports fallback mode when REDIS_URL is unset");
}

console.log("ALL PHASE 03 INFRASTRUCTURE TESTS PASSED");
