import User from "../models/User.js";
import Appointment from "../models/Appointment.js";
import Admission from "../models/Admission.js";
import NursingRecord from "../models/NursingRecord.js";
import LabOrder from "../models/LabOrder.js";
import DiagnosticReport from "../models/DiagnosticReport.js";
import InteroperabilityConsent from "../models/InteroperabilityConsent.js";
import AdminActivityLog from "../models/AdminActivityLog.js";
import { ROLES } from "../constants/roles.js";
import { AppError } from "../middleware/errorMiddleware.js";
import {
  mapUserToFhirPatient,
  mapAppointmentToFhirAppointment,
  mapEncounterToFhirEncounter,
  mapNursingRecordToFhirObservations,
  mapDiagnosticReportToFhir,
  buildFhirBundle,
} from "./fhirR4Mappers.js";
import { validateFhirR4Resource } from "./fhirR4Validators.js";

export async function grantInteroperabilityConsent({
  actorId,
  patientId,
  hospitalId = null,
  grantedToOrgName,
  grantedToSystemId = "",
  purposeOfUse = "treatment",
  resourceTypes = ["Patient", "Appointment", "Encounter", "Observation", "DiagnosticReport"],
  validDays = 30,
  abdmArtifactId = "",
}) {
  if (!grantedToOrgName) throw new AppError("grantedToOrgName is required", 400);
  const validUntil = new Date(Date.now() + Math.max(1, Number(validDays || 30)) * 24 * 60 * 60 * 1000);
  return InteroperabilityConsent.create({
    patientId,
    hospitalId,
    grantedToOrgName,
    grantedToSystemId,
    purposeOfUse,
    resourceTypes,
    abdmArtifactId,
    validFrom: new Date(),
    validUntil,
    status: "active",
    grantedByUserId: actorId,
    auditTrail: [{ action: "granted", actorId, note: `Consent granted to ${grantedToOrgName} (${purposeOfUse})` }],
  });
}

export async function revokeInteroperabilityConsent({ consentId, actorId, note = "Revoked by patient/admin" }) {
  const consent = await InteroperabilityConsent.findById(consentId);
  if (!consent) throw new AppError("Consent record not found", 404);
  consent.status = "revoked";
  consent.revokedAt = new Date();
  consent.auditTrail.push({ action: "revoked", actorId, note });
  await consent.save();
  return consent;
}

export async function listPatientConsents(patientId) {
  return InteroperabilityConsent.find({ patientId }).sort({ createdAt: -1 }).lean();
}

export async function assertConsentOrSelfAccess({ actor, patientId, consentId = null, requiredResourceType = "Patient" }) {
  if (!actor) throw new AppError("Authentication required", 401);
  if (String(actor._id) === String(patientId)) {
    return { mode: "patient_self" };
  }

  if (consentId) {
    const consent = await InteroperabilityConsent.findOne({
      _id: consentId,
      patientId,
      status: "active",
      validUntil: { $gt: new Date() },
    }).lean();
    if (!consent) throw new AppError("Consent artifact is missing, revoked, or expired", 403);
    if (!consent.resourceTypes.includes(requiredResourceType)) {
      throw new AppError(`Consent excludes resourceType ${requiredResourceType}`, 403);
    }
    return { mode: "explicit_consent", consent };
  }

  if ([ROLES.SUPER_ADMIN, ROLES.DOCTOR, ROLES.STAFF].includes(actor.role)) {
    // External / cross-org export requires an active consent unless super_admin clinical audit
    const activeConsent = await InteroperabilityConsent.findOne({
      patientId,
      status: "active",
      validUntil: { $gt: new Date() },
      resourceTypes: requiredResourceType,
    }).lean();
    if (!activeConsent && actor.role !== ROLES.SUPER_ADMIN) {
      throw new AppError(
        "Active patient InteroperabilityConsent is required before exporting FHIR clinical bundles",
        403,
      );
    }
    return { mode: activeConsent ? "active_consent" : "admin_override", consent: activeConsent };
  }

  throw new AppError("Forbidden: unauthorized interoperability exchange", 403);
}

export async function exportPatientFhirBundle({ actor, patientId, consentId = null, ip = "" }) {
  const authContext = await assertConsentOrSelfAccess({
    actor,
    patientId,
    consentId,
    requiredResourceType: "Patient",
  });

  const patient = await User.findById(patientId).lean();
  if (!patient) throw new AppError("Patient not found", 404);

  const [appointments, admissions, nursingRecords, labOrders, reports] = await Promise.all([
    Appointment.find({ patientId }).sort({ date: -1 }).limit(25).lean(),
    Admission.find({ patientId }).sort({ admittedAt: -1 }).limit(10).lean(),
    NursingRecord.find({ patientId, entryType: "vitals" }).sort({ recordedAt: -1 }).limit(20).lean(),
    LabOrder.find({ patientId }).sort({ createdAt: -1 }).limit(20).lean(),
    DiagnosticReport.find({ patientId, status: { $in: ["verified", "amended"] } }).sort({ verifiedAt: -1 }).limit(20).lean(),
  ]);

  const orderById = new Map(labOrders.map((o) => [String(o._id), o]));
  const resources = [mapUserToFhirPatient(patient)];

  for (const appt of appointments) {
    resources.push(mapAppointmentToFhirAppointment(appt));
    resources.push(mapEncounterToFhirEncounter({ appointment: appt }));
  }
  for (const adm of admissions) {
    resources.push(mapEncounterToFhirEncounter({ admission: adm }));
  }
  for (const nr of nursingRecords) {
    resources.push(...mapNursingRecordToFhirObservations(nr));
  }
  for (const rep of reports) {
    const mapped = mapDiagnosticReportToFhir(rep, orderById.get(String(rep.labOrderId)));
    if (mapped) {
      resources.push(...mapped.observations);
      resources.push(mapped.diagnosticReport);
    }
  }

  const bundle = buildFhirBundle({ entries: resources, type: "collection" });
  const validation = validateFhirR4Resource(bundle);

  await AdminActivityLog.create({
    actorId: actor._id,
    action: "fhir_bundle_exported",
    resourceType: "Patient",
    resourceId: String(patientId),
    severity: "info",
    ip,
    metadata: {
      accessMode: authContext.mode,
      consentId: authContext.consent?._id || null,
      resourceCount: bundle.total,
      validationPassed: validation.valid,
    },
  }).catch(() => {});

  return { bundle, validation, accessMode: authContext.mode };
}
