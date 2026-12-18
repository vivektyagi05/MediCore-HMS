import mongoose from "mongoose";
import CheckInQueue, { QUEUE_STATUS, QUEUE_TRANSITIONS } from "../../models/CheckInQueue.js";
import EmergencyVisit, { EMERGENCY_STATUS, EMERGENCY_TRANSITIONS } from "../../models/EmergencyVisit.js";
import Appointment from "../../models/Appointment.js";
import Facility from "../../models/Facility.js";
import { AppError } from "../../middleware/errorMiddleware.js";
import { applyTenantFilter } from "../../middleware/tenantMiddleware.js";
import { hospitalDateKey } from "../../utils/hospitalTime.js";
import { VISIT_STATE } from "../../constants/appointmentVisitState.js";

export function assertValidTransition(currentStatus, targetStatus, transitionsMap, entityName) {
  if (currentStatus === targetStatus) return;
  const allowed = transitionsMap[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    throw new AppError(
      `Invalid ${entityName} status transition from '${currentStatus}' to '${targetStatus}'`,
      409,
    );
  }
}

export async function checkInPatient({ actorId, facilityId, patientId, appointmentId = null, doctorId = null, departmentId = null, priorityLevel = "routine", deskNote = "" }) {
  if (!mongoose.Types.ObjectId.isValid(String(facilityId))) {
    throw new AppError("Valid facilityId is required", 400);
  }
  const facility = await Facility.findById(facilityId).lean();
  if (!facility) throw new AppError("Facility not found", 404);

  let resolvedPatientId = patientId;
  let resolvedDoctorId = doctorId;
  let resolvedDeptId = departmentId;

  if (appointmentId) {
    const appt = await Appointment.findById(appointmentId);
    if (!appt) throw new AppError("Appointment not found", 404);
    const existingQueue = await CheckInQueue.findOne({
      appointmentId: appt._id,
      status: { $nin: [QUEUE_STATUS.CANCELLED, QUEUE_STATUS.NO_SHOW] },
    }).lean();
    if (existingQueue) {
      throw new AppError("Appointment is already checked into the reception queue", 409);
    }
    resolvedPatientId = resolvedPatientId || appt.patientId;
    resolvedDoctorId = resolvedDoctorId || appt.doctorId;
    resolvedDeptId = resolvedDeptId || appt.departmentId;
    if (appt.visit?.state === VISIT_STATE.UPCOMING || !appt.visit?.state) {
      appt.visit = { ...(appt.visit || {}), state: VISIT_STATE.WAITING, checkedInAt: new Date() };
      await appt.save();
    }
  }

  if (!mongoose.Types.ObjectId.isValid(String(resolvedPatientId))) {
    throw new AppError("Valid patientId is required", 400);
  }

  const queueDate = hospitalDateKey(new Date());
  const last = await CheckInQueue.findOne({ facilityId: facility._id, queueDate })
    .sort({ tokenNumber: -1 })
    .select("tokenNumber")
    .lean();
  const nextNumber = (last?.tokenNumber || 0) + 1;
  const tokenCode = `OPD-${String(nextNumber).padStart(3, "0")}`;

  return CheckInQueue.create({
    organizationId: facility.organizationId,
    hospitalId: facility.hospitalId,
    facilityId: facility._id,
    departmentId: resolvedDeptId || null,
    appointmentId: appointmentId || null,
    patientId: resolvedPatientId,
    doctorId: resolvedDoctorId || null,
    queueDate,
    tokenNumber: nextNumber,
    tokenCode,
    priorityLevel,
    status: QUEUE_STATUS.WAITING,
    deskNote,
    checkedInBy: actorId,
    auditTrail: [{ fromStatus: null, toStatus: QUEUE_STATUS.WAITING, actorId, reason: "Patient checked in" }],
  });
}

export async function listReceptionQueue(tenantContext = {}, filter = {}) {
  const queueDate = filter.queueDate || hospitalDateKey(new Date());
  const base = { queueDate };
  if (filter.facilityId) base.facilityId = filter.facilityId;
  if (filter.status) base.status = String(filter.status);
  if (filter.doctorId) base.doctorId = filter.doctorId;

  const query = applyTenantFilter(base, tenantContext, { strict: false });
  return CheckInQueue.find(query)
    .populate("patientId", "name email patientProfile.gender")
    .populate({ path: "doctorId", select: "specialization userId", populate: { path: "userId", select: "name" } })
    .populate("departmentId", "name code")
    .sort({ priorityLevel: -1, tokenNumber: 1 })
    .lean();
}

export async function advanceQueueEntry({ entryId, targetStatus, actorId, reason = "" }) {
  const entry = await CheckInQueue.findById(entryId);
  if (!entry) throw new AppError("Queue entry not found", 404);
  assertValidTransition(entry.status, targetStatus, QUEUE_TRANSITIONS, "queue entry");

  const prev = entry.status;
  entry.status = targetStatus;
  if (targetStatus === QUEUE_STATUS.CALLED && !entry.calledAt) entry.calledAt = new Date();
  if (targetStatus === QUEUE_STATUS.COMPLETED) entry.completedAt = new Date();
  entry.auditTrail.push({ fromStatus: prev, toStatus: targetStatus, actorId, reason });
  await entry.save();
  return entry;
}

export async function registerEmergencyVisit({
  actorId,
  facilityId,
  departmentId = null,
  patientId = null,
  walkInPatientName = "",
  ageEstimate = null,
  gender = "unknown",
  contactPhone = "",
  arrivalMode = "walk_in",
  chiefComplaint,
  acuityLevel = 3,
  vitals = {},
}) {
  const facility = await Facility.findById(facilityId).lean();
  if (!facility) throw new AppError("Facility not found", 404);
  if (!chiefComplaint || !String(chiefComplaint).trim()) {
    throw new AppError("chiefComplaint is required", 400);
  }
  const visitCode = `ER-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

  return EmergencyVisit.create({
    organizationId: facility.organizationId,
    hospitalId: facility.hospitalId,
    facilityId: facility._id,
    departmentId: departmentId || null,
    visitCode,
    patientId: patientId || null,
    walkInPatientName,
    ageEstimate,
    gender,
    contactPhone,
    arrivalMode,
    chiefComplaint: String(chiefComplaint).trim(),
    acuityLevel: Number(acuityLevel) || 3,
    vitals,
    status: EMERGENCY_STATUS.REGISTERED,
    registeredBy: actorId,
    auditTrail: [{ fromStatus: null, toStatus: EMERGENCY_STATUS.REGISTERED, actorId, note: `Registered (${arrivalMode})` }],
  });
}

export async function triageEmergencyVisit({
  visitId,
  actorId,
  acuityLevel,
  vitals = {},
  triageNotes = "",
  assignedDoctorId = null,
  assignedRoomId = null,
  assignedBedId = null,
}) {
  const visit = await EmergencyVisit.findById(visitId);
  if (!visit) throw new AppError("Emergency visit not found", 404);
  if (visit.status === EMERGENCY_STATUS.REGISTERED) {
    assertValidTransition(visit.status, EMERGENCY_STATUS.TRIAGED, EMERGENCY_TRANSITIONS, "emergency visit");
  }
  const prev = visit.status;
  if (acuityLevel !== undefined) visit.acuityLevel = Number(acuityLevel);
  visit.vitals = { ...(visit.vitals?.toObject ? visit.vitals.toObject() : visit.vitals || {}), ...vitals };
  if (triageNotes) visit.triageNotes = triageNotes;
  if (assignedDoctorId) visit.assignedDoctorId = assignedDoctorId;
  if (assignedRoomId) visit.assignedRoomId = assignedRoomId;
  if (assignedBedId) visit.assignedBedId = assignedBedId;
  visit.status = visit.status === EMERGENCY_STATUS.REGISTERED ? EMERGENCY_STATUS.TRIAGED : visit.status;
  visit.triagedBy = actorId;
  visit.triagedAt = new Date();
  visit.auditTrail.push({ fromStatus: prev, toStatus: visit.status, actorId, note: `Triaged ESI-${visit.acuityLevel}` });
  await visit.save();
  return visit;
}

export async function transitionEmergencyVisit({ visitId, targetStatus, actorId, note = "" }) {
  const visit = await EmergencyVisit.findById(visitId);
  if (!visit) throw new AppError("Emergency visit not found", 404);
  assertValidTransition(visit.status, targetStatus, EMERGENCY_TRANSITIONS, "emergency visit");
  const prev = visit.status;
  visit.status = targetStatus;
  visit.auditTrail.push({ fromStatus: prev, toStatus: targetStatus, actorId, note });
  await visit.save();
  return visit;
}

export async function listEmergencyVisits(tenantContext = {}, filter = {}) {
  const base = {};
  if (filter.facilityId) base.facilityId = filter.facilityId;
  if (filter.status) base.status = String(filter.status);
  const query = applyTenantFilter(base, tenantContext, { strict: false });
  return EmergencyVisit.find(query)
    .populate("patientId", "name email patientProfile.gender patientProfile.bloodGroup")
    .populate({ path: "assignedDoctorId", select: "specialization userId", populate: { path: "userId", select: "name" } })
    .populate("assignedRoomId", "roomNumber name")
    .sort({ acuityLevel: 1, createdAt: -1 })
    .limit(100)
    .lean();
}
