import crypto from "crypto";
import { recordHttpMetric } from "../services/metricsService.js";

const formatLog = (level, message, meta = {}) =>
  JSON.stringify({
    level,
    message,
    time: new Date().toISOString(),
    ...meta,
  });

export const logger = {
  info(message, meta) {
    console.log(formatLog("info", message, meta));
  },
  warn(message, meta) {
    console.warn(formatLog("warn", message, meta));
  },
  error(message, meta) {
    console.error(formatLog("error", message, meta));
  },
};

export const requestLogger = (req, res, next) => {
  const startedAt = Date.now();
  const incomingId = req.headers?.["x-request-id"] || req.headers?.["x-correlation-id"];
  const correlationId = typeof incomingId === "string" && incomingId.trim()
    ? incomingId.trim().slice(0, 80)
    : crypto.randomUUID();

  req.correlationId = correlationId;
  res.setHeader("X-Request-Id", correlationId);

  res.on("finish", () => {
    const durationMs = Date.now() - startedAt;
    recordHttpMetric({
      method: req.method,
      route: req.baseUrl ? `${req.baseUrl}${req.path}` : req.originalUrl,
      statusCode: res.statusCode,
      durationMs,
    });
    logger.info("HTTP request", {
      correlationId,
      method: req.method,
      route: req.originalUrl,
      statusCode: res.statusCode,
      durationMs,
      ip: req.ip,
      userId: req.user?._id ? String(req.user._id) : undefined,
    });
  });

  next();
};
