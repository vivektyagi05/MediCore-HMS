import { rejectRepeatedQuery } from "./middleware/rejectRepeatedQuery.js";
import { getReadiness } from "./services/readinessService.js";
import { getMetricsSnapshot } from "./services/metricsService.js";
import { createRedisRateLimitStore } from "./middleware/rateLimitStore.js";
import { protect } from "./middleware/authMiddleware.js";
import { requireAdmin } from "./middleware/adminMiddleware.js";
import cors from "cors";
import path from "path";
import compression from "compression";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { env } from "./config/env.js";
import { API_ROUTE_MOUNTS } from "./routes/mountRegistry.js";
import leadRoutes from "./routes/leadRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import doctorWorkflowRoutes from "./routes/doctor/workflowRoutes.js";
import doctorPracticeRoutes from "./routes/doctor/practiceRoutes.js";
import doctorCommandCenterRoutes from "./routes/doctor/commandCenterRoutes.js";
import doctorOnboardingRoutes from "./routes/doctor/onboardingRoutes.js";
import { errorMiddleware, notFound } from "./middleware/errorMiddleware.js";
import { requestLogger } from "./utils/logger.js";
import { razorpayWebhookHandler } from "./payments/webhookHandler.js";
import { buildRobotsTxt, buildSitemapXml, getSeoOrigin } from "./services/seoInfrastructureService.js";
import { attachTenantContext } from "./middleware/tenantMiddleware.js";


const sanitizeValue = (value) => {
  if (Array.isArray(value)) return value.map(sanitizeValue);

  if (value && typeof value === "object") {
    return Object.entries(value).reduce((acc, [key, nestedValue]) => {
      if (!key.startsWith("$") && !key.includes(".")) {
        acc[key] = sanitizeValue(nestedValue);
      }

      return acc;
    }, {});
  }

  return value;
};

// PHASE 2-D — Section 1 bugfix (root cause of the reported 500 on
// PUT /api/doctors/:id/approve, doctorController.js "Cannot read
// properties of undefined (reading 'notes')"):
//
// express.json()/express.urlencoded() only populate req.body when the
// request actually carries a body-shaped Content-Type header. Any request
// that omits Content-Type entirely (a bare `fetch`/`curl`/`axios` call with
// no data and no explicit header, a proxy or client that strips it, an
// automated test hitting the route directly) reaches every controller
// with req.body left as `undefined`, not `{}`. Every controller in this
// codebase (approveDoctor's `req.body.notes`, rejectDoctor's
// `req.body.reason`, and dozens of others) was written assuming req.body
// is always an object -- a reasonable contract for an API, but one that
// was never actually enforced anywhere. This is the real, systemic
// contract mismatch: not a bug in approveDoctor specifically, but a
// missing invariant that every mutating controller silently depended on.
//
// Fixed once, here, at the single place that already normalizes
// req.body for every request (mass-assignment/NoSQL-operator
// sanitization), instead of scattering `req.body?.x` defensive checks
// across every controller that happens to read the body.
const sanitizeRequest = (req, _res, next) => {
  req.body = sanitizeValue(req.body ?? {});
  req.params = sanitizeValue(req.params);
  next();
};

const apiLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  limit: env.rateLimitMax,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  store: createRedisRateLimitStore("rl:api:"),
  skip: (req) => {
    const p = String(req.path || "").replace(/^\/v1(?=\/|$)/, "");
    return (
      p === "/health" ||
      p === "/health/ready" ||
      (p.startsWith("/auth/") && p !== "/auth/me") ||
      p.startsWith("/public/") ||
      p.startsWith("/realtime/") ||
      p === "/leads" ||
      p.startsWith("/leads/") ||
      p.startsWith("/privacy/")
    );
  },
  message: {
    success: false,
    message: "Too many requests, please try again later",
  },
});

const publicLimiter = rateLimit({
  windowMs: env.publicRateLimitWindowMs,
  limit: env.publicRateLimitMax,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  store: createRedisRateLimitStore("rl:public:"),
  message: {
    success: false,
    message: "Too many public requests, please try again later",
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  store: createRedisRateLimitStore("rl:auth:"),
  skip: (req) => req.path === "/forgot-password" || (req.method === "GET" && req.path === "/me"),
  message: {
    success: false,
    message: "Too many authentication attempts, please try again in 15 minutes",
  },
});

const forgotPasswordIpLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  store: createRedisRateLimitStore("rl:forgot:"),
  message: {
    success: false,
    message: "Too many password recovery requests from this network. Please slow down.",
  },
});

const realtimeLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 min
  limit: 120, // 2 requests/sec — enough for polling dashboards
  standardHeaders: "draft-8",
  legacyHeaders: false,
  store: createRedisRateLimitStore("rl:realtime:"),
  message: {
    success: false,
    message: "Too many requests, please slow down",
  },
});

const app = express();

// See config/env.js: without this, req.ip is always the reverse proxy's
// IP in production, silently breaking per-client rate limiting and any
// IP-based audit logging.
app.set("trust proxy", env.trustProxy);

app.use(
  helmet({
    // Pure JSON API origin: deny framing & arbitrary scripts while permitting
    // Google Identity Services & Open-Meteo directives when fronted on same origin.
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        scriptSrc: ["'self'", "https://accounts.google.com/gsi/client"],
        frameSrc: ["'self'", "https://accounts.google.com/gsi/"],
        connectSrc: ["'self'", "https://accounts.google.com/gsi/", "https://api.open-meteo.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://accounts.google.com/gsi/style"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors({
    origin: env.corsOrigins.length === 1 ? env.corsOrigins[0] : [...env.corsOrigins],
    credentials: true,
  }),
);
app.use(compression());
// DOCKER-PATH FIX: these used to be served from process.cwd()-relative
// "storage/..." (/app/storage/* inside the built image) while the Docker
// volume that is meant to persist uploads across deploys is mounted at
// /app/backend/storage (see docker-compose.yml). env.storage.localRoot
// resolves to that same volume mount point (config/env.js), so every
// upload category is now served from -- and, via storage/storageService.js
// or localCategoryDir(), written to -- the SAME absolute root.
app.use("/uploads/doctor-profile", express.static(path.resolve(env.storage.localRoot, "doctor-profile"), { index: false, dotfiles: "deny", fallthrough: false }));
app.use("/uploads/cms", express.static(path.resolve(env.storage.localRoot, "cms"), { index: false, dotfiles: "deny", fallthrough: false }));
app.post(["/api/payments/webhooks/razorpay", "/api/v1/payments/webhooks/razorpay"], express.raw({ type: "application/json" }), razorpayWebhookHandler);
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(sanitizeRequest);
app.use("/api", rejectRepeatedQuery);
app.use(attachTenantContext);
app.use(requestLogger);
app.use("/api", apiLimiter);

// Public and auth routes are excluded from the general bucket above and get
// their own purpose-specific policies across both /api and /api/v1.
app.use(["/api/public", "/api/v1/public"], publicLimiter);
app.use(["/api/auth/forgot-password", "/api/v1/auth/forgot-password"], forgotPasswordIpLimiter);
app.use(["/api/auth", "/api/v1/auth"], authLimiter);

// Real-time/polling endpoints get a relaxed limiter
app.use(["/api/realtime", "/api/v1/realtime"], realtimeLimiter);

app.get("/robots.txt", async (req, res) => {
  const origin = getSeoOrigin(req);
  res.set("Cache-Control", "no-cache, must-revalidate").type("text/plain").send(buildRobotsTxt(origin));
});

app.get("/sitemap.xml", async (req, res, next) => {
  try {
    const xml = await buildSitemapXml(req);
    if (!xml) return res.status(503).type("text/plain").send("Sitemap origin is not configured");
    return res.set("Cache-Control", "no-cache, must-revalidate").type("application/xml").send(xml);
  } catch (error) {
    return next(error);
  }
});

app.get(["/api/health", "/api/v1/health"], (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      service: "hms-pro-backend",
      status: "healthy",
      uptime: process.uptime(),
    },
    message: "Health check passed",
  });
});

// N-023: readiness (vs. liveness above). 503 when the DB is unreachable or a
// correctness-bearing index (scheduler lock, idempotency/uniqueness) is missing,
// so the platform stops routing to / flags a deployment whose migrations did not run.
app.get(["/api/health/ready", "/api/v1/health/ready"], async (_req, res, next) => {
  try {
    const readiness = await getReadiness();
    res.status(readiness.ready ? 200 : 503).json({
      success: readiness.ready,
      data: { service: "hms-pro-backend", ...readiness },
      message: readiness.ready ? "Ready" : "Not ready",
    });
  } catch (error) {
    next(error);
  }
});

app.get(["/api/health/metrics", "/api/v1/health/metrics"], protect, requireAdmin, (_req, res) => {
  res.status(200).json({
    success: true,
    data: { service: "hms-pro-backend", ...getMetricsSnapshot() },
    message: "Operational metrics snapshot",
  });
});

app.use("/api/leads", leadRoutes);
app.use("/api/doctor", rejectRepeatedQuery);
app.use("/api/appointments", rejectRepeatedQuery);
app.use("/api/doctor", doctorWorkflowRoutes);
app.use("/api/doctor", doctorPracticeRoutes);
app.use("/api/doctor", doctorCommandCenterRoutes);
app.use("/api/doctor", doctorOnboardingRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/admin", rejectRepeatedQuery);

for (const mount of API_ROUTE_MOUNTS) {
  if (mount.basePath !== "/leads" && mount.basePath !== "/doctor" && mount.basePath !== "/appointments") {
    app.use(`/api${mount.basePath}`, mount.router);
  }
  app.use(`/api/v1${mount.basePath}`, mount.router);
}

// BUGFIX: these were imported at the top of this file but never actually
// registered with the app. Every AppError thrown by every controller in the
// entire product (asyncHandler correctly forwards them via next(err)) was
// falling through to Express's own built-in default error handler instead —
// meaning every error response across the whole app was Express's generic
// HTML/plain-text output, not the { success:false, message, details } JSON
// contract every frontend error toast (getApiErrorMessage) depends on.
// These must be registered last, after every route.
app.use(notFound);
app.use(errorMiddleware);

export default app;
