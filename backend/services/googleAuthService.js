import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";
import FeatureToggle from "../models/FeatureToggle.js";
import { env } from "../config/env.js";
import { ROLES } from "../constants/roles.js";
import { LEGAL_DOCUMENTS } from "../../shared/legalDocuments.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { createUserSession } from "./sessionAuthService.js";
import { formatUserWithMemberships } from "./tenantAccessService.js";
import { ensureDoctorProfileForUser } from "./doctorProfileService.js";
import { notificationEmitter } from "../realtime/notificationEmitter.js";
import { writeSystemLog } from "../utils/adminAudit.js";
import { logger } from "../utils/logger.js";

const VALID_ISSUERS = new Set(["accounts.google.com", "https://accounts.google.com"]);
let sharedOAuthClient = null;

function getDefaultOAuthClient() {
  if (!sharedOAuthClient) {
    sharedOAuthClient = new OAuth2Client();
  }
  return sharedOAuthClient;
}

function normalizeDisplayName(rawName, email) {
  const fallback = String(email || "patient").split("@")[0].replace(/[^a-zA-Z0-9 ._-]+/g, " ").trim() || "Patient";
  const candidate = typeof rawName === "string" && rawName.trim().length >= 2 ? rawName.trim() : fallback;
  const clamped = candidate.slice(0, 80).trim();
  return clamped.length >= 2 ? clamped : "Patient User";
}

function sanitizeAvatarUrl(rawUrl) {
  if (typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("https://")) return "";
  return trimmed.slice(0, 500);
}

export async function verifyGoogleCredential(
  credential,
  { clientId = env.googleClientId, oauthClient = getDefaultOAuthClient() } = {},
) {
  if (!clientId) {
    throw new AppError("Google sign-in is not configured on the server.", 503);
  }

  if (typeof credential !== "string" || credential.trim().length < 20) {
    throw new AppError("Unable to verify Google credential.", 401);
  }

  let ticket;
  try {
    ticket = await oauthClient.verifyIdToken({
      idToken: credential.trim(),
      audience: clientId,
    });
  } catch {
    throw new AppError("Unable to verify Google credential.", 401);
  }

  const payload = ticket?.getPayload?.();
  if (!payload || typeof payload !== "object") {
    throw new AppError("Unable to verify Google credential.", 401);
  }

  const audienceMatches =
    payload.aud === clientId ||
    (Array.isArray(payload.aud) && payload.aud.includes(clientId));
  const issuerValid = VALID_ISSUERS.has(payload.iss);
  const notExpired = typeof payload.exp === "number" && payload.exp * 1000 > Date.now();
  const sub = typeof payload.sub === "string" ? payload.sub.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.toLowerCase().trim() : "";

  if (!audienceMatches || !issuerValid || !notExpired || !sub || !email) {
    throw new AppError("Unable to verify Google credential.", 401);
  }

  if (payload.email_verified !== true) {
    throw new AppError("Google account email must be verified.", 401);
  }

  return {
    sub,
    email,
    name: normalizeDisplayName(payload.name, email),
    picture: sanitizeAvatarUrl(payload.picture),
    emailVerified: true,
  };
}

export async function authenticateWithGoogle({
  credential,
  reqMeta = {},
  clientId = env.googleClientId,
  oauthClient,
} = {}) {
  const profile = await verifyGoogleCredential(credential, { clientId, oauthClient });

  let isNewUser = false;
  let linkedExisting = false;
  let user = await User.findOne({ googleId: profile.sub });

  if (!user) {
    user = await User.findOne({ email: profile.email });

    if (user) {
      if (!user.isActive || user.doctorOnboardingStatus === "rejected") {
        throw new AppError("Unable to sign in with Google.", 401);
      }
      if (user.googleId && user.googleId !== profile.sub) {
        throw new AppError("Unable to sign in with Google.", 401);
      }

      user.googleId = profile.sub;
      user.emailVerified = true;
      if (!user.avatarUrl && profile.picture) {
        user.avatarUrl = profile.picture;
      }
      await user.save();
      linkedExisting = true;
    } else {
      const pauseToggle = await FeatureToggle.findOne({ key: "registrations_paused" }).lean();
      if (pauseToggle?.isEnabled) {
        throw new AppError("New registrations are temporarily paused. Please try again later.", 503);
      }

      user = await User.create({
        name: profile.name,
        email: profile.email,
        googleId: profile.sub,
        authProvider: "google",
        avatarUrl: profile.picture,
        role: ROLES.PATIENT,
        emailVerified: true,
        termsAcceptedAt: new Date(),
        termsVersion: LEGAL_DOCUMENTS.terms.version,
        privacyPolicyVersion: LEGAL_DOCUMENTS.privacy.version,
      });
      isNewUser = true;
    }
  }

  if (!user.isActive || user.doctorOnboardingStatus === "rejected") {
    throw new AppError("Unable to sign in with Google.", 401);
  }

  if (user.role === ROLES.DOCTOR) {
    await ensureDoctorProfileForUser(user);
  }

  if (isNewUser) {
    try {
      await notificationEmitter.emitToAdmins({
        type: "user_registered",
        title: "New Google registration",
        message: `${user.name} joined MediCore using Google Sign-In.`,
        entityType: "User",
        entityId: user._id,
        severity: "info",
        eventKey: `user-registration:${user._id}`,
        metadata: {
          action: { to: "/admin/user-management" },
          userName: user.name,
          userRole: user.role,
          authProvider: "google",
        },
      });
    } catch (error) {
      logger.warn("Google signup admin notification failed", {
        userId: user._id.toString(),
        message: error?.message,
      });
    }
  }

  try {
    await writeSystemLog({
      action: isNewUser ? "google_signup" : linkedExisting ? "google_account_linked" : "google_login",
      resourceType: "User",
      resourceId: user._id,
      severity: "info",
      metadata: {
        role: user.role,
        authProvider: user.authProvider,
        linkedExisting,
      },
    });
  } catch (error) {
    logger.warn("Google auth audit log write failed", {
      userId: user._id.toString(),
      message: error?.message,
    });
  }

  const session = await createUserSession(user, {
    userAgent: reqMeta.userAgent,
    ipAddress: reqMeta.ipAddress,
  });
  const formattedUser = await formatUserWithMemberships(user);

  return {
    user: formattedUser,
    token: session.accessToken,
    refreshToken: session.refreshToken,
    sessionId: session.sessionId,
    expiresAt: session.expiresAt,
    isNewUser,
  };
}
