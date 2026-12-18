// ─────────────────────────────────────────────────────────────────────────
// Clinical Data Privacy Gateway
//
// Centralizes:
//   1. Purpose-scoped authorization before clinical/patient data leaves the
//      domain or reaches an external AI provider.
//   2. Patient PrivacyPreference enforcement (e.g., AI personalization opt-out
//      or analytics consent).
//   3. Structured + free-text PHI minimization & reversible name tokenization.
//   4. Non-PHI audit logging of privacy-sensitive clinical dispatches.
// ─────────────────────────────────────────────────────────────────────────
import mongoose from "mongoose";
import PrivacyPreference from "../models/PrivacyPreference.js";
import AdminActivityLog from "../models/AdminActivityLog.js";
import { ADMIN_ROLES, ROLES } from "../constants/roles.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { assertDoctorPatientRecordAccess } from "./clinicalAccessService.js";
import { minimizeForExternalAI, restoreTokens } from "../ai/providers/phiMinimizer.js";

export const PRIVACY_PURPOSES = Object.freeze({
  CLINICAL_CARE_DRAFT: "clinical_care_draft",
  PATIENT_SELF_ASSIST: "patient_self_assist",
  OPERATIONAL_ANALYTICS: "operational_analytics",
});

/**
 * Authorize access, check patient privacy preferences when applicable, and
 * produce a PHI-minimized payload safe for external AI processing.
 */
export async function prepareClinicalAIContext({
  actor,
  doctor = null,
  patientId = null,
  purpose = PRIVACY_PURPOSES.CLINICAL_CARE_DRAFT,
  payload,
  respectPersonalizationOptOut = false,
}) {
  if (!actor?._id) {
    throw new AppError("Authentication context is required for clinical data access", 401);
  }

  if (actor.role === ROLES.DOCTOR && patientId) {
    await assertDoctorPatientRecordAccess(doctor, patientId);
  } else if (actor.role === ROLES.PATIENT && patientId && String(actor._id) !== String(patientId)) {
    throw new AppError("Patients may only access their own clinical data", 403);
  } else if (actor.role === ROLES.STAFF && purpose === PRIVACY_PURPOSES.OPERATIONAL_ANALYTICS && !patientId) {
    // Staff operational telemetry only — never individual patient records via gateway
  } else if (!ADMIN_ROLES.includes(actor.role) && actor.role !== ROLES.DOCTOR && actor.role !== ROLES.PATIENT) {
    throw new AppError("Role is not authorized for clinical data gateway access", 403);
  }

  if (patientId && respectPersonalizationOptOut) {
    const prefs = await PrivacyPreference.findOne({ userId: patientId })
      .select("aiPersonalization analyticsConsent")
      .lean();
    if (prefs && prefs.aiPersonalization === false) {
      throw new AppError("Patient has opted out of AI personalization features", 403, {
        code: "AI_PERSONALIZATION_OPTED_OUT",
      });
    }
  }

  const { sanitized, tokens, removedKeys, redactedStrings } = minimizeForExternalAI(payload ?? {}, {
    scrubFreeText: true,
  });

  // Best-effort non-PHI audit record (identifiers and counts only, never clinical text)
  if (mongoose.connection.readyState === 1) {
    try {
      await AdminActivityLog.create({
        actorId: actor._id,
        action: "clinical.privacy_gateway_dispatch",
        resourceType: "ClinicalPrivacyGateway",
        resourceId: patientId ? String(patientId) : String(actor._id),
        severity: "info",
        metadata: {
          purpose,
          actorRole: actor.role,
          removedKeys,
          redactedStrings,
          tokenizedNames: tokens.size,
        },
      });
    } catch {
      // Non-blocking audit best-effort
    }
  }

  return {
    sanitized,
    tokens,
    metrics: { removedKeys, redactedStrings, tokenizedNames: tokens.size },
    restore: (output) => restoreTokens(output, tokens),
  };
}
