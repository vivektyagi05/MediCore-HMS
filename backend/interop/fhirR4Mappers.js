import {
  CODE_SYSTEMS,
  ENCOUNTER_CLASS_MAP,
  INTERPRETATION_MAP,
  VITAL_LOINC_MAP,
  lookupLabLoinc,
} from "./terminologyMapper.js";

const toIso = (val) => {
  if (!val) return undefined;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
};

const idStr = (doc) => String(doc?._id || doc?.id || "");

const normalizeGender = (raw) => {
  const g = String(raw || "").trim().toLowerCase();
  if (["male", "female", "other"].includes(g)) return g;
  return "unknown";
};

export function mapUserToFhirPatient(user) {
  if (!user) return null;
  const fullName = String(user.name || "Unknown Patient").trim();
  const parts = fullName.split(/\s+/);
  const family = parts.length > 1 ? parts[parts.length - 1] : undefined;
  const given = parts.length > 1 ? parts.slice(0, -1) : [fullName];

  const profile = user.patientProfile || {};
  const birthDate = profile.dateOfBirth ? toIso(profile.dateOfBirth)?.slice(0, 10) : undefined;

  return {
    resourceType: "Patient",
    id: idStr(user),
    meta: {
      profile: ["http://hl7.org/fhir/StructureDefinition/Patient"],
      lastUpdated: toIso(user.updatedAt || user.createdAt),
    },
    identifier: [
      {
        system: "https://medicore.hms/fhir/patient-id",
        value: idStr(user),
      },
      ...(profile.abhaAddress
        ? [{ system: "https://healthid.abdm.gov.in", value: String(profile.abhaAddress) }]
        : []),
    ],
    active: user.isActive !== false,
    name: [{ use: "official", text: fullName, ...(family ? { family } : {}), given }],
    ...(profile.phone ? { telecom: [{ system: "phone", value: profile.phone, use: "mobile" }] } : {}),
    gender: normalizeGender(profile.gender),
    ...(birthDate ? { birthDate } : {}),
  };
}

const APPOINTMENT_STATUS_MAP = Object.freeze({
  pending: "pending",
  approved: "booked",
  payment_pending: "pending",
  payment_completed: "booked",
  checked_in: "arrived",
  consultation_started: "arrived",
  consultation_completed: "fulfilled",
  completed: "fulfilled",
  review_eligible: "fulfilled",
  cancelled: "cancelled",
  rejected: "cancelled",
  expired: "noshow",
  no_show: "noshow",
});

export function mapAppointmentToFhirAppointment(appointment) {
  if (!appointment) return null;
  const patientId = idStr(appointment.patientId);
  const doctorId = idStr(appointment.doctorId);
  const dateStr = toIso(appointment.date)?.slice(0, 10);

  return {
    resourceType: "Appointment",
    id: idStr(appointment),
    meta: {
      profile: ["http://hl7.org/fhir/StructureDefinition/Appointment"],
      lastUpdated: toIso(appointment.updatedAt || appointment.createdAt),
    },
    status: APPOINTMENT_STATUS_MAP[appointment.status] || "proposed",
    description: appointment.reason || appointment.notes || "Outpatient consultation",
    ...(dateStr && appointment.timeSlot
      ? { start: `${dateStr}T${String(appointment.timeSlot).slice(0, 5)}:00Z` }
      : {}),
    participant: [
      {
        actor: { reference: `Patient/${patientId}` },
        required: "required",
        status: "accepted",
      },
      ...(doctorId
        ? [
            {
              actor: { reference: `Practitioner/${doctorId}` },
              required: "required",
              status: "accepted",
            },
          ]
        : []),
    ],
  };
}

export function mapEncounterToFhirEncounter({ appointment = null, admission = null, emergencyVisit = null }) {
  if (admission) {
    const statusMap = {
      requested: "planned",
      admitted: "in-progress",
      transferred: "in-progress",
      discharge_pending: "in-progress",
      discharged: "finished",
      cancelled: "cancelled",
    };
    return {
      resourceType: "Encounter",
      id: `adm-${idStr(admission)}`,
      meta: { profile: ["http://hl7.org/fhir/StructureDefinition/Encounter"] },
      status: statusMap[admission.status] || "in-progress",
      class: ENCOUNTER_CLASS_MAP.inpatient,
      subject: { reference: `Patient/${idStr(admission.patientId)}` },
      period: {
        start: toIso(admission.admittedAt),
        ...(admission.dischargedAt ? { end: toIso(admission.dischargedAt) } : {}),
      },
      reasonCode: admission.primaryDiagnosis ? [{ text: admission.primaryDiagnosis }] : [],
    };
  }

  if (emergencyVisit) {
    const statusMap = {
      registered: "arrived",
      triaged: "triaged",
      under_treatment: "in-progress",
      admitted: "finished",
      discharged: "finished",
      transferred: "finished",
      left_against_advice: "cancelled",
    };
    return {
      resourceType: "Encounter",
      id: `er-${idStr(emergencyVisit)}`,
      meta: { profile: ["http://hl7.org/fhir/StructureDefinition/Encounter"] },
      status: statusMap[emergencyVisit.status] || "triaged",
      class: ENCOUNTER_CLASS_MAP.emergency,
      ...(emergencyVisit.patientId ? { subject: { reference: `Patient/${idStr(emergencyVisit.patientId)}` } } : {}),
      period: { start: toIso(emergencyVisit.createdAt) },
      reasonCode: emergencyVisit.chiefComplaint ? [{ text: emergencyVisit.chiefComplaint }] : [],
    };
  }

  if (appointment) {
    const mode = appointment.consultationMode === "video" ? ENCOUNTER_CLASS_MAP.video : ENCOUNTER_CLASS_MAP.in_person;
    const isFinished = ["consultation_completed", "completed", "review_eligible"].includes(appointment.status);
    return {
      resourceType: "Encounter",
      id: `appt-${idStr(appointment)}`,
      meta: { profile: ["http://hl7.org/fhir/StructureDefinition/Encounter"] },
      status: isFinished ? "finished" : appointment.status === "cancelled" ? "cancelled" : "planned",
      class: mode,
      subject: { reference: `Patient/${idStr(appointment.patientId)}` },
      appointment: [{ reference: `Appointment/${idStr(appointment)}` }],
      period: { start: toIso(appointment.date) },
      reasonCode: appointment.reason ? [{ text: appointment.reason }] : [],
    };
  }

  return null;
}

export function mapNursingRecordToFhirObservations(record) {
  if (!record?.vitals) return [];
  const patientRef = `Patient/${idStr(record.patientId)}`;
  const effectiveDateTime = toIso(record.recordedAt || record.createdAt);
  const out = [];

  for (const [field, loinc] of Object.entries(VITAL_LOINC_MAP)) {
    const numericVal = record.vitals[field];
    if (numericVal === undefined || numericVal === null || Number.isNaN(Number(numericVal))) continue;
    out.push({
      resourceType: "Observation",
      id: `obs-${idStr(record)}-${field}`,
      meta: { profile: ["http://hl7.org/fhir/StructureDefinition/vitalsigns"] },
      status: "final",
      category: [
        {
          coding: [
            {
              system: CODE_SYSTEMS.HL7_OBS_CATEGORY,
              code: "vital-signs",
              display: "Vital Signs",
            },
          ],
        },
      ],
      code: {
        coding: [{ system: CODE_SYSTEMS.LOINC, code: loinc.code, display: loinc.display }],
        text: loinc.display,
      },
      subject: { reference: patientRef },
      effectiveDateTime,
      valueQuantity: {
        value: Number(numericVal),
        unit: loinc.unit,
        system: "http://unitsofmeasure.org",
        code: loinc.ucumCode,
      },
    });
  }
  return out;
}

export function mapDiagnosticReportToFhir(report, labOrder = null) {
  if (!report) return null;
  const patientRef = `Patient/${idStr(report.patientId)}`;
  const statusMap = { draft: "preliminary", verified: "final", amended: "amended" };

  const observations = (report.findings || []).map((f, idx) => {
    const loinc = lookupLabLoinc(f.parameter, f.loincCode);
    const interp = INTERPRETATION_MAP[f.flag] || INTERPRETATION_MAP.normal;
    return {
      resourceType: "Observation",
      id: `labobs-${idStr(report)}-${idx + 1}`,
      status: report.status === "verified" ? "final" : "preliminary",
      category: [
        {
          coding: [{ system: CODE_SYSTEMS.HL7_OBS_CATEGORY, code: "laboratory", display: "Laboratory" }],
        },
      ],
      code: { coding: [loinc], text: f.parameter },
      subject: { reference: patientRef },
      effectiveDateTime: toIso(report.verifiedAt || report.updatedAt || report.createdAt),
      valueString: `${f.value}${f.unit ? ` ${f.unit}` : ""}`,
      interpretation: [
        {
          coding: [{ system: CODE_SYSTEMS.HL7_OBS_INTERPRETATION, code: interp.code, display: interp.display }],
        },
      ],
      ...(f.referenceRange ? { referenceRange: [{ text: f.referenceRange }] } : {}),
    };
  });

  const diagnosticReport = {
    resourceType: "DiagnosticReport",
    id: idStr(report),
    meta: { profile: ["http://hl7.org/fhir/StructureDefinition/DiagnosticReport"] },
    status: statusMap[report.status] || "preliminary",
    category: [
      {
        coding: [{ system: CODE_SYSTEMS.HL7_DIAG_SERVICE, code: "LAB", display: "Laboratory" }],
      },
    ],
    code: {
      text: labOrder?.tests?.map((t) => t.name).join(", ") || `Diagnostic Report ${report.reportNumber}`,
    },
    subject: { reference: patientRef },
    effectiveDateTime: toIso(report.verifiedAt || report.updatedAt || report.createdAt),
    issued: toIso(report.verifiedAt || report.updatedAt || report.createdAt),
    result: observations.map((obs) => ({ reference: `Observation/${obs.id}`, display: obs.code.text })),
    conclusion: report.impression || "",
  };

  return { diagnosticReport, observations };
}

export function buildFhirBundle({ entries = [], type = "collection", bundleId = null }) {
  return {
    resourceType: "Bundle",
    id: bundleId || `bundle-${Date.now().toString(36)}`,
    type,
    timestamp: new Date().toISOString(),
    total: entries.length,
    entry: entries
      .filter(Boolean)
      .map((resource) => ({
        fullUrl: `urn:medicore:fhir:${resource.resourceType}:${resource.id}`,
        resource,
      })),
  };
}
