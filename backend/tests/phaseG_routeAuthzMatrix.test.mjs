import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
process.env.MONGO_URI ||= "mongodb://127.0.0.1:27017/hms_test";
process.env.JWT_SECRET ||= "route_authz_guard_test_secret_123456";

const { collectRegisteredApiRoutes } = await import("../utils/routeIntrospection.js");
const { ADMIN_ROLES, ROLES } = await import("../constants/roles.js");

const EXPLICIT_PUBLIC_ROUTES = new Set([
  "GET /api/health",
  "GET /api/health/ready",
  "POST /api/payments/webhooks/razorpay",
  "POST /api/auth/register",
  "POST /api/auth/login",
  "POST /api/auth/google",
  "POST /api/auth/refresh",
  "POST /api/auth/verify-email",
  "POST /api/auth/resend-verification",
  "POST /api/auth/forgot-password",
  "POST /api/auth/verify-password-reset-otp",
  "POST /api/auth/reset-password",
  "GET /api/files/signed/:token",
  "GET /api/privacy/public-config",
  "POST /api/privacy/grievance",
  "POST /api/leads",
  "GET /api/doctors",
  "GET /api/interop/fhir/metadata",
  "GET /api/master-data/specializations",
  "GET /api/master-data/states",
  "GET /api/master-data/districts",
  "GET /api/master-data/cities",
]);

const routes = collectRegisteredApiRoutes();
assert.ok(routes.length >= 600, `Expected full MediCore route tree (>= 600 routes), got ${routes.length}`);

for (const route of routes) {
  const sig = `${route.method} ${route.fullPath}`;

  if (route.authN !== "required") {
    const allowedPublic =
      EXPLICIT_PUBLIC_ROUTES.has(sig) ||
      (route.method === "GET" && route.fullPath.startsWith("/api/public/"));
    assert.ok(allowedPublic, `Unprotected route detected without explicit public allowlist: ${sig} (authN=${route.authN})`);
  }

  if (route.fullPath.startsWith("/api/admin/")) {
    assert.equal(route.authN, "required", `Admin route must require protect(): ${sig}`);
    assert.ok(route.roles.length > 0, `Admin route must restrict roles: ${sig}`);
    for (const r of route.roles) {
      assert.ok(ADMIN_ROLES.includes(r), `Admin route ${sig} must not grant non-admin role ${r}`);
    }
  }
}

const patientForbiddenClinicalOps = routes.filter(
  (r) =>
    r.fullPath.startsWith("/api/clinical-ops/") &&
    (r.fullPath.includes("/directory/lookup") ||
      r.fullPath.includes("/queue") ||
      r.fullPath.includes("/emergency") ||
      r.fullPath.includes("/pharmacy/inventory") ||
      r.method !== "GET"),
);

for (const r of patientForbiddenClinicalOps) {
  assert.ok(!r.roles.includes(ROLES.PATIENT), `Clinical Ops non-patient route ${r.method} ${r.fullPath} must not admit ROLES.PATIENT`);
}

console.log(`PASS: Verified ${routes.length} routes (${routes.filter((r) => r.authN === "required").length} protected, zero unguarded private routes)`);
