// ─────────────────────────────────────────────────────────────────────────
// ONE session-validity decision for REST (protect / optionalProtect) and
// Socket.IO (handshake + ongoing revalidation), plus session lifecycle
// management (refresh-token rotation, reuse detection, revocation, expiry).
// ─────────────────────────────────────────────────────────────────────────
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import User from "../models/User.js";
import UserSession from "../models/UserSession.js";
import { generateRefreshToken, generateToken, hashRefreshToken } from "../utils/generateToken.js";

export const SESSION_REJECTION = Object.freeze({
  TOKEN_INVALID: "TOKEN_INVALID",
  USER_INACTIVE: "USER_INACTIVE",
  SESSION_INVALIDATED: "SESSION_INVALIDATED",
});

export const SESSION_REJECTION_MESSAGES = Object.freeze({
  [SESSION_REJECTION.TOKEN_INVALID]: "Invalid or expired authentication token",
  [SESSION_REJECTION.USER_INACTIVE]: "Authenticated user is no longer active",
  [SESSION_REJECTION.SESSION_INVALIDATED]: "Session has been invalidated. Please log in again.",
});

export class SessionRejectedError extends Error {
  constructor(code) {
    super(SESSION_REJECTION_MESSAGES[code]);
    this.name = "SessionRejectedError";
    this.code = code;
  }
}

/** Pure: does a loaded user still satisfy the session? Returns a rejection code or null. */
export function evaluateSession(user, tokenSecurityVersion) {
  if (!user || user.isActive === false || user.isActive === undefined) return SESSION_REJECTION.USER_INACTIVE;
  if ((tokenSecurityVersion || 0) !== (user.securityVersion || 0)) return SESSION_REJECTION.SESSION_INVALIDATED;
  return null;
}

const sessionExpiryDate = () => new Date(Date.now() + env.refreshTokenExpiresDays * 24 * 60 * 60 * 1000);

/**
 * Create a durable session record and issue an access + refresh token pair.
 */
export async function createUserSession(user, { userAgent = "", ipAddress = "" } = {}) {
  const sessionId = crypto.randomUUID();
  const tokenFamilyId = crypto.randomUUID();
  const { rawToken: refreshToken, tokenHash } = generateRefreshToken();
  const expiresAt = sessionExpiryDate();

  await UserSession.create({
    sessionId,
    userId: user._id,
    tokenFamilyId,
    refreshTokenHash: tokenHash,
    securityVersion: user.securityVersion || 0,
    userAgent: String(userAgent || "").slice(0, 400),
    ipAddress: String(ipAddress || "").slice(0, 100),
    lastUsedAt: new Date(),
    expiresAt,
  });

  const accessToken = generateToken(user, { sessionId });
  return { accessToken, refreshToken, sessionId, expiresAt };
}

/**
 * Rotate a refresh token with atomic claim & reuse detection.
 * If a previously rotated refresh token is replayed, the entire token family
 * is revoked immediately.
 */
export async function rotateRefreshSession(rawRefreshToken, { userAgent = "", ipAddress = "" } = {}) {
  if (!rawRefreshToken || typeof rawRefreshToken !== "string") {
    throw new SessionRejectedError(SESSION_REJECTION.TOKEN_INVALID);
  }
  const tokenHash = hashRefreshToken(rawRefreshToken.trim());
  const now = new Date();

  const current = await UserSession.findOne({ refreshTokenHash: tokenHash });
  if (!current) {
    // Reuse detection: check whether this token was already rotated earlier
    const replayed = await UserSession.findOne({ previousRefreshTokenHash: tokenHash }).select("tokenFamilyId").lean();
    if (replayed?.tokenFamilyId) {
      await UserSession.updateMany(
        { tokenFamilyId: replayed.tokenFamilyId, revokedAt: null },
        { $set: { revokedAt: now, revokedReason: "refresh_token_reuse_detected" } },
      );
    }
    throw new SessionRejectedError(SESSION_REJECTION.SESSION_INVALIDATED);
  }

  if (current.revokedAt || current.expiresAt <= now) {
    throw new SessionRejectedError(SESSION_REJECTION.SESSION_INVALIDATED);
  }

  const user = await User.findById(current.userId).select("-password");
  const rejection = evaluateSession(user, current.securityVersion);
  if (rejection) {
    await UserSession.updateOne(
      { _id: current._id, revokedAt: null },
      { $set: { revokedAt: now, revokedReason: rejection.toLowerCase() } },
    );
    throw new SessionRejectedError(rejection);
  }

  const { rawToken: nextRefreshToken, tokenHash: nextHash } = generateRefreshToken();
  const nextExpiry = sessionExpiryDate();

  // Atomic rotation: only one concurrent refresh with the same tokenHash can win.
  const rotated = await UserSession.findOneAndUpdate(
    { _id: current._id, refreshTokenHash: tokenHash, revokedAt: null, expiresAt: { $gt: now } },
    {
      $set: {
        refreshTokenHash: nextHash,
        previousRefreshTokenHash: tokenHash,
        lastUsedAt: now,
        expiresAt: nextExpiry,
        ...(userAgent ? { userAgent: String(userAgent).slice(0, 400) } : {}),
        ...(ipAddress ? { ipAddress: String(ipAddress).slice(0, 100) } : {}),
      },
    },
    { returnDocument: "after" },
  );

  if (!rotated) {
    throw new SessionRejectedError(SESSION_REJECTION.SESSION_INVALIDATED);
  }

  const accessToken = generateToken(user, { sessionId: rotated.sessionId });
  return { user, accessToken, refreshToken: nextRefreshToken, sessionId: rotated.sessionId, expiresAt: nextExpiry };
}

export async function revokeSessionById(sessionId, userId, reason = "user_logout") {
  if (!sessionId) return null;
  const filter = userId ? { sessionId, userId, revokedAt: null } : { sessionId, revokedAt: null };
  return UserSession.findOneAndUpdate(
    filter,
    { $set: { revokedAt: new Date(), revokedReason: reason } },
    { returnDocument: "after" },
  ).lean();
}

export async function revokeAllUserSessions(userId, reason = "logout_all") {
  if (!userId) return { modifiedCount: 0 };
  return UserSession.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: reason } },
  );
}

export async function listActiveUserSessions(userId) {
  return UserSession.find({
    userId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .select("sessionId userAgent ipAddress lastUsedAt createdAt expiresAt")
    .sort({ lastUsedAt: -1 })
    .lean();
}

/**
 * Verify a bearer token and load the user.
 * @throws {SessionRejectedError}
 * @returns {Promise<{ user: object, payload: object }>}
 */
export async function authenticateAccessToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new SessionRejectedError(SESSION_REJECTION.TOKEN_INVALID);
  }
  const user = await User.findById(payload.userId).select("-password");
  const rejection = evaluateSession(user, payload.securityVersion);
  if (rejection) throw new SessionRejectedError(rejection);

  if (payload.sid) {
    const session = await UserSession.findOne({ sessionId: payload.sid, userId: payload.userId })
      .select("revokedAt expiresAt")
      .lean();
    if (!session || session.revokedAt || new Date(session.expiresAt) <= new Date()) {
      throw new SessionRejectedError(SESSION_REJECTION.SESSION_INVALIDATED);
    }
  }

  return { user, payload };
}

/**
 * Re-check an ALREADY-authenticated session against the database (used by
 * long-lived socket connections). Returns a rejection code or null.
 */
export async function revalidateSession(userId, tokenSecurityVersion, sessionId = null) {
  const user = await User.findById(userId).select("isActive securityVersion role").lean();
  const rejection = evaluateSession(user, tokenSecurityVersion);
  if (rejection) return rejection;
  if (sessionId) {
    const session = await UserSession.findOne({ sessionId, userId }).select("revokedAt expiresAt").lean();
    if (!session || session.revokedAt || new Date(session.expiresAt) <= new Date()) {
      return SESSION_REJECTION.SESSION_INVALIDATED;
    }
  }
  return null;
}
