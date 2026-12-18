import assert from "node:assert/strict";
import mongoose from "mongoose";
import InteroperabilityConsent from "../models/InteroperabilityConsent.js";
import {
  mapUserToFhirPatient,
  mapAppointmentToFhirAppointment,
  mapEncounterToFhirEncounter,
  mapNursingRecordToFhirObservations,
  mapDiagnosticReportToFhir,
  buildFhirBundle,
} from "../interop/fhirR4Mappers.js";
import { validateFhirR4Resource } from "../interop/fhirR4Validators.js";
import { validateAbhaAddressFormat, getAbdmGatewayCapabilities } from "../interop/abdmBoundaryService.js";
import { buildInventory, lintInventory } from "../migrations/lib/indexInventory.js";

console.log("Running Phase 06 Healthcare Interoperability Tests...");

const patientId = new mongoose.Types.ObjectId();
const doctorId = new mongoose.Types.ObjectId();
const apptId = new mongoose.Types.ObjectId();
const orderId = new mongoose.Types.ObjectId();
const reportId = new mongoose.Types.ObjectId();

// 1. Map & validate Patient
const patientRes = mapUserToFhirPatient({
  _id: patientId,
  name: "Aarav Sharma",
  isActive: true,
  patientProfile: { gender: "male", dateOfBirth: "1992-05-14", phone: "+919876543210", abhaAddress: "aarav.sharma@abdm" },
});
assert.equal(patientRes.resourceType, "Patient");
assert.equal(validateFhirR4Resource(patientRes).valid, true);

// 2. Map & validate Appointment & Encounter
const apptDoc = {
  _id: apptId,
  patientId,
  doctorId,
  date: "2026-12-15",
  timeSlot: "10:30",
  status: "approved",
  consultationMode: "video",
  reason: "Follow-up cardiology review",
};
const apptRes = mapAppointmentToFhirAppointment(apptDoc);
const encRes = mapEncounterToFhirEncounter({ appointment: apptDoc });
assert.equal(validateFhirR4Resource(apptRes).valid, true);
assert.equal(encRes.class.code, "VR");
assert.equal(validateFhirR4Resource(encRes).valid, true);

// 3. Map & validate Vital Observations (LOINC)
const obsList = mapNursingRecordToFhirObservations({
  _id: new mongoose.Types.ObjectId(),
  patientId,
  recordedAt: new Date().toISOString(),
  vitals: { bpSystolic: 122, bpDiastolic: 78, spo2Percent: 98, temperatureC: 36.8 },
});
assert.equal(obsList.length, 4);
assert.ok(obsList.every((o) => validateFhirR4Resource(o).valid));
assert.ok(obsList.some((o) => o.code.coding[0].code === "2708-6"));

// 4. Map & validate DiagnosticReport + contained Observation interpretations
const mappedDiag = mapDiagnosticReportToFhir(
  {
    _id: reportId,
    reportNumber: "DRP-TEST-01",
    labOrderId: orderId,
    patientId,
    status: "verified",
    verifiedAt: new Date().toISOString(),
    impression: "Mild anemia; clinical correlation advised.",
    findings: [{ parameter: "Hemoglobin", value: "10.8", unit: "g/dL", referenceRange: "13.0-17.0", flag: "low" }],
  },
  { _id: orderId, tests: [{ name: "Complete Blood Count" }] },
);
assert.equal(validateFhirR4Resource(mappedDiag.diagnosticReport).valid, true);
assert.equal(mappedDiag.observations[0].code.coding[0].code, "718-7");
assert.equal(mappedDiag.observations[0].interpretation[0].coding[0].code, "L");

// 5. Bundle validation & failure detection on malformed resource
const bundle = buildFhirBundle({
  entries: [patientRes, apptRes, encRes, ...obsList, ...mappedDiag.observations, mappedDiag.diagnosticReport],
});
assert.equal(validateFhirR4Resource(bundle).valid, true);
const invalidCheck = validateFhirR4Resource({ resourceType: "Observation", id: "bad-obs" });
assert.equal(invalidCheck.valid, false);
console.log("  PASS: HL7 FHIR R4 mappers & structural validators verified");

// 6. Consent schema + ABDM offline boundary verification
const consentDoc = new InteroperabilityConsent({
  patientId,
  grantedToOrgName: "Apollo Partner Diagnostics",
  purposeOfUse: "diagnostic_referral",
  validUntil: new Date(Date.now() + 86400_000),
  grantedByUserId: patientId,
});
await consentDoc.validate();

assert.equal(validateAbhaAddressFormat("aarav.sharma@abdm").valid, true);
assert.equal(validateAbhaAddressFormat("invalid handle").valid, false);
assert.equal(["offline_boundary", "gateway_credentials_present"].includes(getAbdmGatewayCapabilities().mode), true);
console.log("  PASS: Consent model, ABHA validation & honest ABDM boundary verified");

// 7. Index inventory check
const inventory = await buildInventory();
const errors = lintInventory(inventory).filter((i) => i.severity === "error");
assert.equal(errors.length, 0);
console.log("  PASS: indexInventory lint clean");
console.log("ALL PHASE 06 HEALTHCARE INTEROPERABILITY TESTS PASSED");
