import assert from "node:assert/strict";
import mongoose from "mongoose";
import express from "express";
import User from "../models/User.js";
import UserSession from "../models/UserSession.js";
import FeatureToggle from "../models/FeatureToggle.js";
import StaffMembership from "../models/StaffMembership.js";
import AdminActivityLog from "../models/AdminActivityLog.js";
import NotificationDelivery from "../models/NotificationDelivery.js";
import Doctor from "../models/Doctor.js";
import { ROLES } from "../constants/roles.js";
import { authenticateWithGoogle, verifyGoogleCredential } from "../services/googleAuthService.js";
import authRoutes from "../routes/authRoutes.js";
import { errorMiddleware } from "../middleware/errorMiddleware.js";

console.log("googleAuth.test.mjs");

const TEST_CLIENT_ID = "test-medicore-client-id.apps.googleusercontent.com";

// In-memory store backing User queries cleanly without requiring live mongod
const users = [];
const sessions = [];

function makeUserDoc(initial) {
  const doc = {
    ...initial,
    _id: initial._id || new mongoose.Types.ObjectId(),
    isActive: initial.isActive ?? true,
    securityVersion: initial.securityVersion ?? 0,
    emailVerified: initial.emailVerified ?? true,
    authProvider: initial.authProvider || "local",
    async save() {
      const idx = users.findIndex((u) => String(u._id) === String(this._id));
      if (idx >= 0) users[idx] = this;
      else users.push(this);
      return this;
    },
    toJSON() {
      const clone = { ...this };
      delete clone.password;
      delete clone.__v;
      return clone;
    },
  };
  return doc;
}

User.findOne = async (filter = {}) => {
  if (filter.googleId) {
    return users.find((u) => u.googleId === filter.googleId) || null;
  }
  if (filter.email) {
    return users.find((u) => u.email === filter.email) || null;
  }
  return null;
};
User.create = async (payload) => {
  const doc = makeUserDoc(payload);
  users.push(doc);
  return doc;
};
User.find = () => ({ select: () => ({ lean: async () => [] }) });
UserSession.create = async (payload) => {
  sessions.push(payload);
  return payload;
};
FeatureToggle.findOne = () => ({ lean: async () => null });
StaffMembership.find = () => ({ select: () => ({ lean: async () => [] }) });
AdminActivityLog.create = async (payload) => payload;
NotificationDelivery.create = async (payload) => payload;
Doctor.findOneAndUpdate = async () => ({ _id: new mongoose.Types.ObjectId(), onboardingStatus: "approved" });

const mockOAuthClientWith = (payloadOrError) => ({
  async verifyIdToken({ idToken, audience }) {
    assert.ok(idToken);
    assert.equal(audience, TEST_CLIENT_ID);
    if (payloadOrError instanceof Error) throw payloadOrError;
    return { getPayload: () => payloadOrError };
  },
});

// ── 1. Valid token creates a new patient user ──────────────────────────────
users.length = 0;
sessions.length = 0;
const validExp = Math.floor(Date.now() / 1000) + 3600;
const newUserResult = await authenticateWithGoogle({
  credential: "valid.mock.google.id.token.string",
  clientId: TEST_CLIENT_ID,
  reqMeta: { userAgent: "vitest-node", ipAddress: "127.0.0.1" },
  oauthClient: mockOAuthClientWith({
    iss: "https://accounts.google.com",
    aud: TEST_CLIENT_ID,
    exp: validExp,
    sub: "google-sub-1001",
    email: "Asha.Patel@Example.com",
    email_verified: true,
    name: "Asha Patel",
    picture: "https://lh3.googleusercontent.com/a/avatar-1",
  }),
});
assert.equal(newUserResult.isNewUser, true);
assert.equal(newUserResult.user.role, ROLES.PATIENT);
assert.equal(newUserResult.user.email, "asha.patel@example.com");
assert.equal(newUserResult.user.authProvider, "google");
assert.ok(newUserResult.token && newUserResult.refreshToken && newUserResult.sessionId);
assert.equal(users.length, 1);
console.log("PASS: valid token creates a new patient user with full session payload");

// ── 2. Valid token logs in an existing Google user ─────────────────────────
const repeatResult = await authenticateWithGoogle({
  credential: "valid.mock.google.id.token.string",
  clientId: TEST_CLIENT_ID,
  oauthClient: mockOAuthClientWith({
    iss: "accounts.google.com",
    aud: TEST_CLIENT_ID,
    exp: validExp,
    sub: "google-sub-1001",
    email: "asha.patel@example.com",
    email_verified: true,
    name: "Asha Patel",
  }),
});
assert.equal(repeatResult.isNewUser, false);
assert.equal(users.length, 1);
console.log("PASS: existing Google user logs in without creating duplicates");

// ── 3. Existing local email gets linked and preserves existing role & data ──
users.push(
  makeUserDoc({
    name: "Dr. Kabir Rao",
    email: "kabir.rao@medicore.test",
    role: ROLES.DOCTOR,
    authProvider: "local",
    emailVerified: false,
    doctorOnboardingStatus: "approved",
  }),
);
const linkedResult = await authenticateWithGoogle({
  credential: "valid.mock.google.id.token.link",
  clientId: TEST_CLIENT_ID,
  oauthClient: mockOAuthClientWith({
    iss: "https://accounts.google.com",
    aud: TEST_CLIENT_ID,
    exp: validExp,
    sub: "google-sub-doctor-2",
    email: "kabir.rao@medicore.test",
    email_verified: true,
    name: "Kabir Rao",
  }),
});
assert.equal(linkedResult.isNewUser, false);
assert.equal(linkedResult.user.role, ROLES.DOCTOR, "linking Google identity must preserve existing doctor role");
assert.equal(users.find((u) => u.email === "kabir.rao@medicore.test").googleId, "google-sub-doctor-2");
assert.equal(users.find((u) => u.email === "kabir.rao@medicore.test").emailVerified, true);
assert.equal(users.length, 2);
console.log("PASS: existing account with verified email gets linked while preserving role");

// ── 4. Unverified email refused ────────────────────────────────────────────
await assert.rejects(
  () =>
    verifyGoogleCredential("valid.mock.unverified.token", {
      clientId: TEST_CLIENT_ID,
      oauthClient: mockOAuthClientWith({
        iss: "https://accounts.google.com",
        aud: TEST_CLIENT_ID,
        exp: validExp,
        sub: "google-sub-unverified",
        email: "unverified@example.com",
        email_verified: false,
      }),
    }),
  (err) => err.statusCode === 401,
);
console.log("PASS: unverified Google email is rejected");

// ── 5. Wrong audience, expired, wrong issuer, and malformed tokens refused ─
for (const [label, payloadOrErr] of [
  ["wrong audience", { iss: "https://accounts.google.com", aud: "other-client", exp: validExp, sub: "s", email: "a@b.c", email_verified: true }],
  ["expired token", { iss: "https://accounts.google.com", aud: TEST_CLIENT_ID, exp: Math.floor(Date.now() / 1000) - 60, sub: "s", email: "a@b.c", email_verified: true }],
  ["wrong issuer", { iss: "https://evil.example.com", aud: TEST_CLIENT_ID, exp: validExp, sub: "s", email: "a@b.c", email_verified: true }],
  ["verify error", new Error("Invalid token signature")],
]) {
  await assert.rejects(
    () =>
      verifyGoogleCredential("token.payload.signature.1234567", {
        clientId: TEST_CLIENT_ID,
        oauthClient: mockOAuthClientWith(payloadOrErr),
      }),
    (err) => err.statusCode === 401,
    `${label} should be rejected with 401`,
  );
}
await assert.rejects(
  () => verifyGoogleCredential("short", { clientId: TEST_CLIENT_ID, oauthClient: mockOAuthClientWith({}) }),
  (err) => err.statusCode === 401,
);
console.log("PASS: wrong audience, expired, wrong issuer, and malformed tokens rejected");

// ── 6. Blocked / inactive and rejected doctor accounts refused ──────────────
users.push(
  makeUserDoc({
    name: "Blocked Patient",
    email: "blocked@example.com",
    googleId: "google-sub-blocked",
    role: ROLES.PATIENT,
    authProvider: "google",
    isActive: false,
  }),
  makeUserDoc({
    name: "Rejected Doctor",
    email: "rejected-doc@example.com",
    googleId: "google-sub-rejected-doc",
    role: ROLES.DOCTOR,
    authProvider: "google",
    isActive: true,
    doctorOnboardingStatus: "rejected",
  }),
);
for (const blockedSub of ["google-sub-blocked", "google-sub-rejected-doc"]) {
  await assert.rejects(
    () =>
      authenticateWithGoogle({
        credential: "valid.mock.blocked.user.token",
        clientId: TEST_CLIENT_ID,
        oauthClient: mockOAuthClientWith({
          iss: "https://accounts.google.com",
          aud: TEST_CLIENT_ID,
          exp: validExp,
          sub: blockedSub,
          email: "ignored@example.com",
          email_verified: true,
        }),
      }),
    (err) => err.statusCode === 401,
  );
}
console.log("PASS: blocked/inactive and rejected doctor accounts are refused");

// ── 7. Client-supplied role / admin flags are ignored ──────────────────────
const app = express();
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use(errorMiddleware);

function invokeRouter(router, { method = "POST", url = "/api/auth/google", body = {}, ip = "198.51.100.1" }) {
  return new Promise((resolve) => {
    const headers = {};
    const req = {
      method,
      url,
      originalUrl: url,
      baseUrl: "/api/auth",
      path: "/google",
      headers: { "user-agent": "unit-test" },
      ip,
      body,
    };
    const res = {
      statusCode: 200,
      headersSent: false,
      setHeader(k, v) { headers[k.toLowerCase()] = v; },
      getHeader(k) { return headers[k.toLowerCase()]; },
      removeHeader(k) { delete headers[k.toLowerCase()]; },
      set(k, v) { headers[k.toLowerCase()] = v; return this; },
      status(code) { this.statusCode = code; return this; },
      json(payload) { this.headersSent = true; resolve({ status: this.statusCode, body: payload, headers }); return this; },
    };
    router(req, res, (err) => {
      if (err) {
        errorMiddleware(err, req, res, () => {});
      }
    });
  });
}

const badPayloadRes = await invokeRouter(app, {
  body: { role: "super_admin", isAdmin: true, credential: "short" },
});
assert.equal(badPayloadRes.status, 400, "missing/malformed credential should return 400");

// Test that authenticateWithGoogle never grants role from external input (always ROLES.PATIENT on signup)
const safeSignup = await authenticateWithGoogle({
  credential: "valid.mock.privilege.escalation.attempt",
  clientId: TEST_CLIENT_ID,
  oauthClient: mockOAuthClientWith({
    iss: "https://accounts.google.com",
    aud: TEST_CLIENT_ID,
    exp: validExp,
    sub: "google-sub-patient-role-check",
    email: "escalation.check@example.com",
    email_verified: true,
    name: "Privilege Check",
    role: "super_admin",
  }),
});
assert.equal(safeSignup.user.role, ROLES.PATIENT);
console.log("PASS: client-supplied privilege/role fields are ignored; always defaults to patient");

// ── 8. Passwordless User schema & comparePassword safety ───────────────────
const passwordlessDoc = new User({
  name: "Google Only Patient",
  email: "google-only@example.com",
  googleId: "google-sub-schema-test",
  authProvider: "google",
  role: ROLES.PATIENT,
});
await passwordlessDoc.validate();
assert.equal(await passwordlessDoc.comparePassword("AnyPassword123!"), false);
assert.equal(await passwordlessDoc.comparePassword(null), false);

const localDocMissingPw = new User({
  name: "Local Missing Password",
  email: "local-missing@example.com",
  authProvider: "local",
  role: ROLES.PATIENT,
});
await assert.rejects(() => localDocMissingPw.validate(), /Password is required/);
console.log("PASS: passwordless Google user validates cleanly and comparePassword never throws");

// ── 9. Rate limit works on POST /api/auth/google ───────────────────────────
// We already made 1 request to /api/auth/google above; send 14 more (15 max/min), then assert 16th returns 429.
for (let i = 0; i < 14; i += 1) {
  const res = await invokeRouter(app, { body: { credential: "bad" } });
  assert.notEqual(res.status, 429, `request ${i + 2} should not be rate limited yet`);
}
const limitedRes = await invokeRouter(app, { body: { credential: "bad" } });
assert.equal(limitedRes.status, 429);
console.log("PASS: POST /api/auth/google rate limiter enforces 429 after threshold");
