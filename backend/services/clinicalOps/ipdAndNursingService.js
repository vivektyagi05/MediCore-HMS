import Admission, { ADMISSION_STATUS, ADMISSION_TRANSITIONS } from "../../models/Admission.js";
import Bed from "../../models/Bed.js";
import NursingRecord from "../../models/NursingRecord.js";
import EmergencyVisit, { EMERGENCY_STATUS } from "../../models/EmergencyVisit.js";
import { AppError } from "../../middleware/errorMiddleware.js";
import { applyTenantFilter } from "../../middleware/tenantMiddleware.js";
import { assertValidTransition } from "./receptionAndEmergencyService.js";

function computeAbnormalVitalsFlag(vitals = {}) {
  if (!vitals || typeof vitals !== "object") return false;
  if (vitals.spo2Percent !== undefined && vitals.spo2Percent < 90) return true;
  if (vitals.bpSystolic !== undefined && (vitals.bpSystolic >= 180 || vitals.bpSystolic <= 80)) return true;
  if (vitals.heartRateBpm !== undefined && (vitals.heartRateBpm >= 130 || vitals.heartRateBpm <= 45)) return true;
  if (vitals.temperatureC !== undefined && (vitals.temperatureC >= 39.5 || vitals.temperatureC <= 35.0)) return true;
  return false;
}

export async function admitPatient({
  actorId,
  patientId,
  attendingDoctorId,
  bedId,
  primaryDiagnosis,
  carePlanSummary = "",
  admissionType = "planned",
  sourceAppointmentId = null,
  sourceEmergencyVisitId = null,
}) {
  if (!primaryDiagnosis || !String(primaryDiagnosis).trim()) {
    throw new AppError("primaryDiagnosis is required for admission", 400);
  }

  // Atomic conditional bed reservation: only an available or reserved active bed can be occupied
  const claimedBed = await Bed.findOneAndUpdate(
    { _id: bedId, isActive: true, occupancyStatus: { $in: ["available", "reserved"] } },
    { $set: { occupancyStatus: "occupied", currentPatientId: patientId } },
    { new: true },
  );
  if (!claimedBed) {
    throw new AppError("Selected bed is unavailable or already occupied", 409);
  }

  const admissionNumber = `ADM-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

  try {
    const admission = await Admission.create({
      admissionNumber,
      organizationId: claimedBed.organizationId,
      hospitalId: claimedBed.hospitalId,
      facilityId: claimedBed.facilityId,
      departmentId: claimedBed.departmentId,
      wardId: claimedBed.wardId,
      roomId: claimedBed.roomId,
      bedId: claimedBed._id,
      patientId,
      attendingDoctorId,
      sourceAppointmentId,
      sourceEmergencyVisitId,
      admissionType,
      status: ADMISSION_STATUS.ADMITTED,
      primaryDiagnosis: String(primaryDiagnosis).trim(),
      carePlanSummary,
      admittedBy: actorId,
      admittedAt: new Date(),
      bedHistory: [
        {
          wardId: claimedBed.wardId,
          roomId: claimedBed.roomId,
          bedId: claimedBed._id,
          assignedAt: new Date(),
          reason: "Initial admission allocation",
        },
      ],
      auditTrail: [
        { fromStatus: null, toStatus: ADMISSION_STATUS.ADMITTED, actorId, note: `Admitted to bed ${claimedBed.bedNumber}` },
      ],
    });

    await Bed.updateOne({ _id: claimedBed._id }, { $set: { currentAdmissionId: admission._id } });

    if (sourceEmergencyVisitId) {
      await EmergencyVisit.updateOne(
        { _id: sourceEmergencyVisitId },
        {
          $set: { status: EMERGENCY_STATUS.ADMITTED, admissionId: admission._id },
          $push: { auditTrail: { fromStatus: EMERGENCY_STATUS.TRIAGED, toStatus: EMERGENCY_STATUS.ADMITTED, actorId, note: `Admitted (${admissionNumber})` } },
        },
      );
    }

    return admission;
  } catch (error) {
    // Compensate on write failure
    await Bed.updateOne(
      { _id: claimedBed._id, currentPatientId: patientId },
      { $set: { occupancyStatus: "available", currentPatientId: null, currentAdmissionId: null } },
    ).catch(() => {});
    throw error;
  }
}

export async function transferPatientBed({ admissionId, targetBedId, actorId, reason = "Ward/bed transfer" }) {
  const admission = await Admission.findById(admissionId);
  if (!admission) throw new AppError("Admission not found", 404);
  if (![ADMISSION_STATUS.ADMITTED, ADMISSION_STATUS.TRANSFERRED].includes(admission.status)) {
    throw new AppError("Only currently admitted patients can transfer beds", 409);
  }
  if (String(admission.bedId) === String(targetBedId)) {
    throw new AppError("Target bed matches current bed", 400);
  }

  const targetBed = await Bed.findOneAndUpdate(
    { _id: targetBedId, facilityId: admission.facilityId, isActive: true, occupancyStatus: { $in: ["available", "reserved"] } },
    { $set: { occupancyStatus: "occupied", currentPatientId: admission.patientId, currentAdmissionId: admission._id } },
    { new: true },
  );
  if (!targetBed) {
    throw new AppError("Target bed is not available in the same facility", 409);
  }

  const previousBedId = admission.bedId;
  try {
    const now = new Date();
    const openHistory = admission.bedHistory.find((b) => !b.releasedAt);
    if (openHistory) openHistory.releasedAt = now;

    admission.bedHistory.push({
      wardId: targetBed.wardId,
      roomId: targetBed.roomId,
      bedId: targetBed._id,
      assignedAt: now,
      reason,
    });

    const prevStatus = admission.status;
    admission.departmentId = targetBed.departmentId;
    admission.wardId = targetBed.wardId;
    admission.roomId = targetBed.roomId;
    admission.bedId = targetBed._id;
    admission.status = ADMISSION_STATUS.TRANSFERRED;
    admission.auditTrail.push({
      fromStatus: prevStatus,
      toStatus: ADMISSION_STATUS.TRANSFERRED,
      actorId,
      note: `Transferred to bed ${targetBed.bedNumber}: ${reason}`,
    });
    await admission.save();

    await Bed.updateOne(
      { _id: previousBedId },
      { $set: { occupancyStatus: "cleaning", currentAdmissionId: null, currentPatientId: null } },
    );

    return admission;
  } catch (error) {
    await Bed.updateOne(
      { _id: targetBed._id },
      { $set: { occupancyStatus: "available", currentAdmissionId: null, currentPatientId: null } },
    ).catch(() => {});
    throw error;
  }
}

export async function dischargePatient({ admissionId, actorId, dischargeSummary = "", dischargeDisposition = "home" }) {
  const admission = await Admission.findById(admissionId);
  if (!admission) throw new AppError("Admission not found", 404);
  assertValidTransition(admission.status, ADMISSION_STATUS.DISCHARGED, ADMISSION_TRANSITIONS, "admission");

  const now = new Date();
  const prevStatus = admission.status;
  admission.status = ADMISSION_STATUS.DISCHARGED;
  admission.dischargeSummary = dischargeSummary;
  admission.dischargeDisposition = dischargeDisposition;
  admission.dischargedBy = actorId;
  admission.dischargedAt = now;
  const openHistory = admission.bedHistory.find((b) => !b.releasedAt);
  if (openHistory) openHistory.releasedAt = now;
  admission.auditTrail.push({
    fromStatus: prevStatus,
    toStatus: ADMISSION_STATUS.DISCHARGED,
    actorId,
    note: `Discharged (${dischargeDisposition})`,
  });
  await admission.save();

  await Bed.updateOne(
    { _id: admission.bedId },
    { $set: { occupancyStatus: "cleaning", currentAdmissionId: null, currentPatientId: null } },
  );

  return admission;
}

export async function listAdmissions(tenantContext = {}, filter = {}) {
  const base = {};
  if (filter.facilityId) base.facilityId = filter.facilityId;
  if (filter.status) base.status = String(filter.status);
  if (filter.patientId) base.patientId = filter.patientId;
  const query = applyTenantFilter(base, tenantContext, { strict: false });

  return Admission.find(query)
    .populate("patientId", "name email patientProfile.gender patientProfile.bloodGroup")
    .populate({ path: "attendingDoctorId", select: "specialization userId", populate: { path: "userId", select: "name" } })
    .populate("wardId", "name code wardType floorNumber")
    .populate("roomId", "roomNumber name")
    .populate("bedId", "bedNumber bedType occupancyStatus")
    .sort({ admittedAt: -1 })
    .limit(100)
    .lean();
}

export async function recordNursingEntry({
  actorId,
  hospitalId,
  facilityId,
  wardId = null,
  admissionId = null,
  emergencyVisitId = null,
  patientId,
  entryType,
  shiftWindow = "morning",
  vitals = {},
  medicationGiven = {},
  notes = "",
  flaggedAbnormal,
}) {
  const abnormal = flaggedAbnormal !== undefined ? Boolean(flaggedAbnormal) : computeAbnormalVitalsFlag(vitals);
  return NursingRecord.create({
    hospitalId,
    facilityId,
    wardId,
    admissionId,
    emergencyVisitId,
    patientId,
    nurseUserId: actorId,
    entryType,
    shiftWindow,
    vitals,
    medicationGiven,
    notes,
    flaggedAbnormal: abnormal,
    recordedAt: new Date(),
  });
}

export async function listNursingRecords(tenantContext = {}, filter = {}) {
  const base = {};
  if (filter.admissionId) base.admissionId = filter.admissionId;
  if (filter.patientId) base.patientId = filter.patientId;
  if (filter.facilityId) base.facilityId = filter.facilityId;
  const query = applyTenantFilter(base, tenantContext, { strict: false });
  return NursingRecord.find(query)
    .populate("patientId", "name")
    .populate("nurseUserId", "name role")
    .sort({ recordedAt: -1 })
    .limit(100)
    .lean();
}
