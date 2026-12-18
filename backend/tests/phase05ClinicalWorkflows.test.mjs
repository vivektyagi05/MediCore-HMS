import assert from "node:assert/strict";
import mongoose from "mongoose";
import CheckInQueue, { QUEUE_STATUS, QUEUE_TRANSITIONS } from "../models/CheckInQueue.js";
import EmergencyVisit, { EMERGENCY_STATUS, EMERGENCY_TRANSITIONS } from "../models/EmergencyVisit.js";
import Admission, { ADMISSION_STATUS, ADMISSION_TRANSITIONS } from "../models/Admission.js";
import NursingRecord from "../models/NursingRecord.js";
import LabTestCatalog from "../models/LabTestCatalog.js";
import LabOrder, { LAB_ORDER_STATUS, LAB_ORDER_TRANSITIONS } from "../models/LabOrder.js";
import DiagnosticReport from "../models/DiagnosticReport.js";
import MedicineInventory from "../models/MedicineInventory.js";
import PharmacyDispense from "../models/PharmacyDispense.js";
import { assertValidTransition } from "../services/clinicalOps/receptionAndEmergencyService.js";
import { buildInventory, lintInventory } from "../migrations/lib/indexInventory.js";

console.log("Running Phase 05 Advanced Clinical Workflow Tests...");

// 1. State transition machines reject illegal transitions & accept valid ones
assertValidTransition(QUEUE_STATUS.WAITING, QUEUE_STATUS.CALLED, QUEUE_TRANSITIONS, "queue entry");
assert.throws(
  () => assertValidTransition(QUEUE_STATUS.COMPLETED, QUEUE_STATUS.WAITING, QUEUE_TRANSITIONS, "queue entry"),
  /Invalid queue entry status transition/i,
);

assertValidTransition(EMERGENCY_STATUS.REGISTERED, EMERGENCY_STATUS.TRIAGED, EMERGENCY_TRANSITIONS, "emergency visit");
assert.throws(
  () => assertValidTransition(EMERGENCY_STATUS.DISCHARGED, EMERGENCY_STATUS.UNDER_TREATMENT, EMERGENCY_TRANSITIONS, "emergency visit"),
  /Invalid emergency visit status transition/i,
);

assertValidTransition(ADMISSION_STATUS.ADMITTED, ADMISSION_STATUS.DISCHARGED, ADMISSION_TRANSITIONS, "admission");
assert.throws(
  () => assertValidTransition(ADMISSION_STATUS.DISCHARGED, ADMISSION_STATUS.ADMITTED, ADMISSION_TRANSITIONS, "admission"),
  /Invalid admission status transition/i,
);

assertValidTransition(LAB_ORDER_STATUS.ORDERED, LAB_ORDER_STATUS.SAMPLE_COLLECTED, LAB_ORDER_TRANSITIONS, "lab order");
assert.throws(
  () => assertValidTransition(LAB_ORDER_STATUS.CANCELLED, LAB_ORDER_STATUS.COMPLETED, LAB_ORDER_TRANSITIONS, "lab order"),
  /Invalid lab order status transition/i,
);
console.log("  PASS: All 4 clinical state machines enforce valid transitions");

// 2. Schema validation for all 9 clinical operations models
const oid = () => new mongoose.Types.ObjectId();
const samples = [
  new CheckInQueue({
    hospitalId: oid(), facilityId: oid(), patientId: oid(), queueDate: "2026-12-11", tokenNumber: 1, tokenCode: "OPD-001", checkedInBy: oid(),
  }),
  new EmergencyVisit({
    hospitalId: oid(), facilityId: oid(), visitCode: "ER-001", chiefComplaint: "Chest tightness", acuityLevel: 2, registeredBy: oid(),
  }),
  new Admission({
    admissionNumber: "ADM-001", hospitalId: oid(), facilityId: oid(), departmentId: oid(), wardId: oid(), roomId: oid(), bedId: oid(), patientId: oid(), attendingDoctorId: oid(), primaryDiagnosis: "Acute coronary observation", admittedBy: oid(),
  }),
  new NursingRecord({
    hospitalId: oid(), facilityId: oid(), patientId: oid(), nurseUserId: oid(), entryType: "vitals", vitals: { spo2Percent: 98, heartRateBpm: 76 },
  }),
  new LabTestCatalog({
    code: "CBC", name: "Complete Blood Count", category: "hematology", loincCode: "58410-2", priceInr: 450,
  }),
  new LabOrder({
    orderNumber: "LAB-001", hospitalId: oid(), facilityId: oid(), patientId: oid(), orderedByUserId: oid(), tests: [{ code: "CBC", name: "Complete Blood Count", priceInr: 450 }],
  }),
  new DiagnosticReport({
    reportNumber: "DRP-001", labOrderId: oid(), hospitalId: oid(), facilityId: oid(), patientId: oid(), preparedBy: oid(), findings: [{ parameter: "Hemoglobin", value: "13.8", unit: "g/dL", flag: "normal" }],
  }),
  new MedicineInventory({
    hospitalId: oid(), facilityId: oid(), sku: "PAR-500", genericName: "Paracetamol", batchNumber: "B2026", expiryDate: new Date("2028-01-01"), quantityAvailable: 500, unitPriceInr: 2.5,
  }),
  new PharmacyDispense({
    dispenseNumber: "PHM-001", hospitalId: oid(), facilityId: oid(), patientId: oid(), items: [{ inventoryId: oid(), sku: "PAR-500", medicineName: "Paracetamol (500mg)", batchNumber: "B2026", quantity: 10, unitPriceInr: 2.5, lineTotalInr: 25 }], totalAmountInr: 25, dispensedBy: oid(),
  }),
];

for (const doc of samples) {
  await doc.validate();
}
console.log("  PASS: All 9 clinical ops schemas validate cleanly");

// 3. Index inventory lint check across all backend models
const inventory = await buildInventory();
const issues = lintInventory(inventory).filter((i) => i.severity === "error");
assert.equal(issues.length, 0, `Expected zero indexInventory errors, got: ${JSON.stringify(issues)}`);
console.log("  PASS: indexInventory lint passed across all models including Phase 05 models");
console.log("ALL PHASE 05 ADVANCED CLINICAL WORKFLOW TESTS PASSED");
