import { asyncHandler } from "../../middleware/asyncHandler.js";
import { FACILITY_PERMISSIONS } from "../../constants/facilityRoles.js";
import { ROLES } from "../../constants/roles.js";
import { assertFacilityPermission } from "../../services/tenantAccessService.js";
import {
  checkInPatient,
  listReceptionQueue,
  advanceQueueEntry,
  registerEmergencyVisit,
  triageEmergencyVisit,
  transitionEmergencyVisit,
  listEmergencyVisits,
} from "../../services/clinicalOps/receptionAndEmergencyService.js";
import {
  admitPatient,
  transferPatientBed,
  dischargePatient,
  listAdmissions,
  recordNursingEntry,
  listNursingRecords,
} from "../../services/clinicalOps/ipdAndNursingService.js";
import {
  listLabCatalog,
  upsertLabTest,
  createLabOrder,
  transitionLabOrder,
  submitDiagnosticReport,
  listLabOrders,
  getDiagnosticReportByOrder,
} from "../../services/clinicalOps/laboratoryService.js";
import {
  listMedicineInventory,
  upsertMedicineBatch,
  dispenseMedicines,
  listPharmacyDispenses,
} from "../../services/clinicalOps/pharmacyService.js";
import Admission from "../../models/Admission.js";
import Appointment from "../../models/Appointment.js";
import Doctor from "../../models/Doctor.js";
import User from "../../models/User.js";
import { AppError } from "../../middleware/errorMiddleware.js";

const isClinicianOrAdmin = (user) =>
  user && (user.role === ROLES.SUPER_ADMIN || user.role === ROLES.DOCTOR);

async function authorizeOp(req, permission, scope = {}, { allowDoctor = false } = {}) {
  if (allowDoctor && isClinicianOrAdmin(req.user)) return;
  await assertFacilityPermission(req, permission, scope);
}

// ─── Staff & Clinician Directory Lookup ─────────────────────────────────────
export const getClinicalLookupController = asyncHandler(async (req, res) => {
  const q = String(req.query.q || "").trim();
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 25, 1), 50);
  const regex = q ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null;

  const patientFilter = { role: ROLES.PATIENT, isActive: true };
  if (regex) patientFilter.$or = [{ name: regex }, { email: regex }];

  const [patients, doctors, appointments] = await Promise.all([
    User.find(patientFilter).select("_id name email").sort({ createdAt: -1 }).limit(limit).lean(),
    Doctor.find({ isActive: true, verificationStatus: "approved" })
      .select("_id userId specialization hospitalName")
      .populate("userId", "name email")
      .limit(limit)
      .lean(),
    Appointment.find({
      status: { $in: ["approved", "payment_completed", "payment_pending", "pending"] },
    })
      .select("_id date timeSlot status patientId doctorId")
      .populate("patientId", "name email")
      .populate({ path: "doctorId", select: "userId", populate: { path: "userId", select: "name" } })
      .sort({ date: -1 })
      .limit(limit)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    data: { patients, doctors, appointments },
  });
});

// ─── Reception Queue ────────────────────────────────────────────────────────
export const getQueueController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_RECEPTION, {}, { allowDoctor: true });
  const data = await listReceptionQueue(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postCheckInController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_RECEPTION, { facilityId: req.body?.facilityId });
  const data = await checkInPatient({ actorId: req.user._id, ...req.body });
  res.status(201).json({ success: true, data, message: "Patient checked into queue" });
});

export const patchQueueStatusController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_RECEPTION, {}, { allowDoctor: true });
  const data = await advanceQueueEntry({
    entryId: req.params.id,
    targetStatus: req.body.status,
    actorId: req.user._id,
    reason: req.body.reason || "",
  });
  res.status(200).json({ success: true, data, message: "Queue status updated" });
});

// ─── Emergency & Triage ─────────────────────────────────────────────────────
export const getEmergencyVisitsController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_TRIAGE, {}, { allowDoctor: true });
  const data = await listEmergencyVisits(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postEmergencyVisitController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_TRIAGE, { facilityId: req.body?.facilityId }, { allowDoctor: true });
  const data = await registerEmergencyVisit({ actorId: req.user._id, ...req.body });
  res.status(201).json({ success: true, data, message: "Emergency visit registered" });
});

export const patchEmergencyTriageController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_TRIAGE, {}, { allowDoctor: true });
  const data = await triageEmergencyVisit({
    visitId: req.params.id,
    actorId: req.user._id,
    ...req.body,
  });
  res.status(200).json({ success: true, data, message: "Emergency triage updated" });
});

export const patchEmergencyStatusController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_TRIAGE, {}, { allowDoctor: true });
  const data = await transitionEmergencyVisit({
    visitId: req.params.id,
    targetStatus: req.body.status,
    actorId: req.user._id,
    note: req.body.note || "",
  });
  res.status(200).json({ success: true, data, message: "Emergency status updated" });
});

// ─── IPD Admissions & Bed Transfers ─────────────────────────────────────────
export const getAdmissionsController = asyncHandler(async (req, res) => {
  if (req.user.role === ROLES.PATIENT) {
    const data = await listAdmissions(req.tenantContext, { ...req.query, patientId: req.user._id });
    return res.status(200).json({ success: true, data });
  }
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_ADMISSIONS, {}, { allowDoctor: true });
  const data = await listAdmissions(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postAdmitPatientController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_ADMISSIONS, {}, { allowDoctor: true });
  const data = await admitPatient({ actorId: req.user._id, ...req.body });
  res.status(201).json({ success: true, data, message: "Patient admitted and bed allocated" });
});

export const patchTransferBedController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_BEDS, {}, { allowDoctor: true });
  const data = await transferPatientBed({
    admissionId: req.params.id,
    targetBedId: req.body.targetBedId,
    actorId: req.user._id,
    reason: req.body.reason || "Bed transfer",
  });
  res.status(200).json({ success: true, data, message: "Patient transferred to new bed" });
});

export const patchDischargeController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_ADMISSIONS, {}, { allowDoctor: true });
  const data = await dischargePatient({
    admissionId: req.params.id,
    actorId: req.user._id,
    dischargeSummary: req.body.dischargeSummary || "",
    dischargeDisposition: req.body.dischargeDisposition || "home",
  });
  res.status(200).json({ success: true, data, message: "Patient discharged and bed marked for cleaning" });
});

// ─── Nursing Flowsheet ──────────────────────────────────────────────────────
export const getNursingRecordsController = asyncHandler(async (req, res) => {
  if (req.user.role === ROLES.PATIENT) {
    const data = await listNursingRecords(req.tenantContext, { ...req.query, patientId: req.user._id });
    return res.status(200).json({ success: true, data });
  }
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_NURSING, {}, { allowDoctor: true });
  const data = await listNursingRecords(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postNursingRecordController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_NURSING, { facilityId: req.body?.facilityId }, { allowDoctor: true });
  let { hospitalId, facilityId, wardId, patientId } = req.body;
  if (req.body.admissionId) {
    const admission = await Admission.findById(req.body.admissionId).lean();
    if (!admission) throw new AppError("Admission not found", 404);
    hospitalId = hospitalId || admission.hospitalId;
    facilityId = facilityId || admission.facilityId;
    wardId = wardId || admission.wardId;
    patientId = patientId || admission.patientId;
  }
  const data = await recordNursingEntry({
    actorId: req.user._id,
    ...req.body,
    hospitalId,
    facilityId,
    wardId,
    patientId,
  });
  res.status(201).json({ success: true, data, message: "Nursing entry recorded" });
});

// ─── Laboratory & Diagnostics ───────────────────────────────────────────────
export const getLabCatalogController = asyncHandler(async (req, res) => {
  const data = await listLabCatalog(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postLabCatalogController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_LAB);
  const data = await upsertLabTest(req.body);
  res.status(201).json({ success: true, data, message: "Lab test catalog updated" });
});

export const getLabOrdersController = asyncHandler(async (req, res) => {
  if (req.user.role === ROLES.PATIENT) {
    const data = await listLabOrders(req.tenantContext, { ...req.query, patientId: req.user._id });
    return res.status(200).json({ success: true, data });
  }
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_LAB, {}, { allowDoctor: true });
  const data = await listLabOrders(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postLabOrderController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_LAB, { facilityId: req.body?.facilityId }, { allowDoctor: true });
  const data = await createLabOrder({ actorId: req.user._id, ...req.body });
  res.status(201).json({ success: true, data, message: "Diagnostic lab order created" });
});

export const patchLabOrderStatusController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_LAB, {}, { allowDoctor: true });
  const data = await transitionLabOrder({
    orderId: req.params.id,
    targetStatus: req.body.status,
    actorId: req.user._id,
    note: req.body.note || "",
  });
  res.status(200).json({ success: true, data, message: "Lab order status updated" });
});

export const postDiagnosticReportController = asyncHandler(async (req, res) => {
  const perm = req.body?.verify ? FACILITY_PERMISSIONS.VERIFY_LAB_REPORTS : FACILITY_PERMISSIONS.MANAGE_LAB;
  await authorizeOp(req, perm, {}, { allowDoctor: true });
  const data = await submitDiagnosticReport({
    orderId: req.params.orderId,
    actorId: req.user._id,
    findings: req.body.findings || [],
    impression: req.body.impression || "",
    verify: Boolean(req.body.verify),
  });
  res.status(201).json({ success: true, data, message: "Diagnostic report saved" });
});

export const getDiagnosticReportController = asyncHandler(async (req, res) => {
  const data = await getDiagnosticReportByOrder(req.params.orderId);
  if (!data) throw new AppError("Diagnostic report not found", 404);
  if (req.user.role === ROLES.PATIENT && String(data.patientId?._id || data.patientId) !== String(req.user._id)) {
    throw new AppError("Forbidden: cannot view another patient's diagnostic report", 403);
  }
  res.status(200).json({ success: true, data });
});

// ─── Pharmacy & Inventory ───────────────────────────────────────────────────
export const getInventoryController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_PHARMACY, {}, { allowDoctor: true });
  const data = await listMedicineInventory(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postInventoryBatchController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.MANAGE_PHARMACY, { facilityId: req.body?.facilityId });
  const data = await upsertMedicineBatch(req.body);
  res.status(201).json({ success: true, data, message: "Medicine batch updated" });
});

export const getPharmacyDispensesController = asyncHandler(async (req, res) => {
  if (req.user.role === ROLES.PATIENT) {
    const data = await listPharmacyDispenses(req.tenantContext, { ...req.query, patientId: req.user._id });
    return res.status(200).json({ success: true, data });
  }
  await authorizeOp(req, FACILITY_PERMISSIONS.DISPENSE_MEDICINE, {}, { allowDoctor: true });
  const data = await listPharmacyDispenses(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postPharmacyDispenseController = asyncHandler(async (req, res) => {
  await authorizeOp(req, FACILITY_PERMISSIONS.DISPENSE_MEDICINE, { facilityId: req.body?.facilityId });
  const data = await dispenseMedicines({ actorId: req.user._id, ...req.body });
  res.status(201).json({ success: true, data, message: "Medicines dispensed and inventory updated" });
});
