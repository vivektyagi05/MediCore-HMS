import crypto from "crypto";
import { exportPatientFhirBundle } from "./fhirExchangeService.js";
import { AppError } from "../middleware/errorMiddleware.js";

const ABHA_ADDRESS_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9._-]{2,64}@(abdm|sbx|ndhm)$/;

export const ABDM_HI_TYPES = Object.freeze([
  "DiagnosticReport",
  "Prescription",
  "DischargeSummary",
  "OPConsultation",
  "WellnessRecord",
]);

export function getAbdmGatewayCapabilities() {
  const configured = Boolean(process.env.ABDM_CLIENT_ID && process.env.ABDM_CLIENT_SECRET && process.env.ABDM_GATEWAY_URL);
  return {
    configured,
    mode: configured ? "gateway_credentials_present" : "offline_boundary",
    supportedProfiles: ["M1-ABHA-Validation", "M2-HIP-FHIR-Bundle", "M3-HIU-Consent-Artifact"],
    hiTypes: ABDM_HI_TYPES,
    note: configured
      ? "Gateway credentials configured; external ABDM HTTP calls must still be tested against sandbox."
      : "Running in offline interoperability boundary mode; no live ABDM sandbox connection is claimed.",
  };
}

export function validateAbhaAddressFormat(abhaAddress) {
  const normalized = String(abhaAddress || "").trim().toLowerCase();
  const valid = ABHA_ADDRESS_REGEX.test(normalized);
  return {
    abhaAddress: normalized,
    valid,
    environment: normalized.endsWith("@abdm") ? "production_format" : normalized.endsWith("@sbx") ? "sandbox_format" : "unknown",
  };
}

export async function prepareAbdmHipCareContextPackage({ actor, patientId, consentId = null, hiTypes = ["OPConsultation", "DiagnosticReport"], ip = "" }) {
  const invalidTypes = hiTypes.filter((t) => !ABDM_HI_TYPES.includes(t));
  if (invalidTypes.length > 0) {
    throw new AppError(`Unsupported ABDM HI types: ${invalidTypes.join(", ")}`, 400);
  }

  const { bundle, validation, accessMode } = await exportPatientFhirBundle({ actor, patientId, consentId, ip });

  return {
    gatewayStatus: getAbdmGatewayCapabilities(),
    requestId: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    careContextPackage: {
      hiTypes,
      accessMode,
      fhirVersion: "4.0.1",
      fhirBundleValidation: validation,
      bundle,
    },
  };
}
