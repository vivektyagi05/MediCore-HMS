// In-process HTTP & system telemetry collector (non-PII operational metrics).
const startedAt = Date.now();
const counters = {
  httpRequestsTotal: 0,
  httpErrors4xx: 0,
  httpErrors5xx: 0,
};
const routeStats = new Map(); // "METHOD /base" -> { count, totalMs, maxMs, errors }

export function recordHttpMetric({ method, route, statusCode, durationMs }) {
  counters.httpRequestsTotal += 1;
  if (statusCode >= 400 && statusCode < 500) counters.httpErrors4xx += 1;
  if (statusCode >= 500) counters.httpErrors5xx += 1;

  const key = `${method} ${String(route || "").split("?")[0].slice(0, 80)}`;
  const prev = routeStats.get(key) || { count: 0, totalMs: 0, maxMs: 0, errors: 0 };
  prev.count += 1;
  prev.totalMs += durationMs;
  if (durationMs > prev.maxMs) prev.maxMs = durationMs;
  if (statusCode >= 500) prev.errors += 1;
  if (routeStats.size > 500 && !routeStats.has(key)) {
    const oldest = routeStats.keys().next().value;
    routeStats.delete(oldest);
  }
  routeStats.set(key, prev);
}

export function getMetricsSnapshot() {
  const mem = process.memoryUsage();
  return {
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    memoryMB: {
      rss: Math.round(mem.rss / (1024 * 1024)),
      heapUsed: Math.round(mem.heapUsed / (1024 * 1024)),
      heapTotal: Math.round(mem.heapTotal / (1024 * 1024)),
    },
    http: { ...counters },
    topRoutes: [...routeStats.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 20)
      .map(([route, s]) => ({
        route,
        count: s.count,
        avgMs: s.count ? Number((s.totalMs / s.count).toFixed(1)) : 0,
        maxMs: s.maxMs,
        errors: s.errors,
      })),
  };
}
