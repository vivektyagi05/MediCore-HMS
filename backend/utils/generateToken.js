import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const generateToken = (user, { sessionId, jti } = {}) =>
  jwt.sign(
    {
      userId: user._id.toString(),
      role: user.role,
      // Phase P15 — embedded so authMiddleware can reject tokens issued
      // before the account's most recent password reset.
      securityVersion: user.securityVersion || 0,
      ...(sessionId ? { sid: sessionId } : {}),
      jti: jti || crypto.randomUUID(),
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    },
  );

export const hashRefreshToken = (rawToken) =>
  crypto.createHash("sha256").update(String(rawToken || "")).digest("hex");

export const generateRefreshToken = () => {
  const rawToken = crypto.randomBytes(48).toString("base64url");
  return {
    rawToken,
    tokenHash: hashRefreshToken(rawToken),
  };
};
