import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.MONGO_URI ||= "mongodb://127.0.0.1:1/unused";
process.env.JWT_SECRET ||= "phaseG-security-hardening-secret-key-123456";
process.env.CORS_ORIGIN = "http://localhost:5173,https://portal.medicore.example";
process.env.RAZORPAY_WEBHOOK_SECRET ||= "webhook_hmac_test_secret_123";
mongoose.set("bufferCommands", false);

const { default: User } = await import("../models/User.js");
const { default: UserSession } = await import("../models/UserSession.js");
const { installMemoryModels, newId } = await import("./helpers/memoryModels.mjs");
const { generateToken } = await import("../utils/generateToken.js");
const { parseCorsOrigins } = await import("../config/env.js");
const { default: app } = await import("../app.js");

const mem = installMemoryModels([{ model: User }, { model: UserSession }]);

const createActorAndToken = async (role, extra = {}) => {
  const user = await User.create({
    name: `${role} user`,
    email: `${role}-${newId()}@security.test`,
    password: "StrongPassword#2026",
    role,
    isActive: true,
    securityVersion: 0,
    ...extra,
  });
  return { user, token: generateToken(user) };
};

try {
  // 1. Multi-origin CORS parsing & Express header validation
  const parsedOrigins = parseCorsOrigins("http://localhost:5173, https://portal.medicore.example ");
  assert.deepEqual([...parsedOrigins], ["http://localhost:5173", "https://portal.medicore.example"]);

  const corsAllowed = await request(app)
    .get("/api/health")
    .set("Origin", "https://portal.medicore.example");
  assert.equal(corsAllowed.status, 200);
  assert.equal(corsAllowed.headers["access-control-allow-origin"], "https://portal.medicore.example");

  const corsDisallowed = await request(app)
    .get("/api/health")
    .set("Origin", "https://evil.attacker.example");
  assert.equal(corsDisallowed.headers["access-control-allow-origin"], undefined);
  console.log("  PASS: Multi-origin CORS allowlist enforced");

  // 2. Security Headers (Helmet CSP & nosniff)
  assert.equal(corsAllowed.headers["x-content-type-options"], "nosniff");
  assert.ok(String(corsAllowed.headers["content-security-policy"] || "").includes("default-src 'none'"));
  console.log("  PASS: Helmet strict API headers present");

  // 3. Unauthenticated rejection (401) across protected subsystems
  for (const path of ["/api/admin/users", "/api/clinical-ops/admissions", "/api/appointments", "/api/wallet", "/api/hospitals/list"]) {
    const res = await request(app).get(path);
    assert.equal(res.status, 401, `Expected 401 for unauthenticated ${path}, got ${res.status}`);
  }
  console.log("  PASS: Unauthenticated access blocked (401)");

  // 4. Patient strictly blocked (403) from clinical ops directory, queue, emergency, and pharmacy inventory
  mem.reset();
  const { token: patientToken, user: patientUser } = await createActorAndToken("patient", {
    hospitalId: new mongoose.Types.ObjectId(),
  });
  for (const path of [
    "/api/clinical-ops/directory/lookup",
    "/api/clinical-ops/queue",
    "/api/clinical-ops/emergency",
    "/api/clinical-ops/pharmacy/inventory",
  ]) {
    const res = await request(app).get(path).set("Authorization", `Bearer ${patientToken}`);
    assert.equal(res.status, 403, `Expected 403 for patient on ${path}, got ${res.status}`);
  }
  const postAdmRes = await request(app)
    .post("/api/clinical-ops/admissions")
    .set("Authorization", `Bearer ${patientToken}`)
    .send({ patientId: patientUser._id });
  assert.equal(postAdmRes.status, 403);
  console.log("  PASS: ROLES.PATIENT blocked (403) from non-patient clinical-ops endpoints");

  // 5. NoSQL Query Operator & Array Pollution Protection
  const nosqlRes = await request(app).get("/api/doctors?userId[$ne]=anything");
  assert.equal(nosqlRes.status, 400);
  const pollRes = await request(app).get("/api/public/doctors?specialization[]=Cardiology");
  assert.equal(pollRes.status, 400);
  console.log("  PASS: NoSQL query operator injection rejected (400)");

  // 6. Cross-Tenant Header Spoofing Blocked (403)
  const otherHospitalId = String(new mongoose.Types.ObjectId());
  const spoofRes = await request(app)
    .get("/api/appointments")
    .set("Authorization", `Bearer ${patientToken}`)
    .set("x-hospital-id", otherHospitalId);
  assert.equal(spoofRes.status, 403);
  console.log("  PASS: Non-admin forged x-hospital-id header rejected (403)");

  // 7. Signed File Path-Traversal / Tamper Rejection + No Webhook Forgery
  const fileRes = await request(app).get("/api/files/signed/..%2F..%2Fetc%2Fpasswd");
  assert.ok([401, 403, 404].includes(fileRes.status), `Expected blocked status, got ${fileRes.status}`);

  const badWebhook = await request(app)
    .post("/api/payments/webhooks/razorpay")
    .set("Content-Type", "application/json")
    .set("x-razorpay-signature", "deadbeef_invalid_sig")
    .send(JSON.stringify({ event: "payment.captured" }));
  assert.ok([400, 401, 403].includes(badWebhook.status), `Expected forged webhook rejection, got ${badWebhook.status}`);
  console.log("  PASS: Tampered file tokens & forged Razorpay webhooks rejected");

  // 8. Versioned API (/api/v1) parity check
  const v1Health = await request(app).get("/api/v1/health");
  assert.equal(v1Health.status, 200);
  assert.equal(v1Health.body.success, true);
  console.log("  PASS: /api/v1 parity verified");
} finally {
  mem.restore?.();
}
