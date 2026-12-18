import LabTestCatalog from "../../models/LabTestCatalog.js";
import LabOrder, { LAB_ORDER_STATUS, LAB_ORDER_TRANSITIONS } from "../../models/LabOrder.js";
import DiagnosticReport from "../../models/DiagnosticReport.js";
import Facility from "../../models/Facility.js";
import { AppError } from "../../middleware/errorMiddleware.js";
import { applyTenantFilter } from "../../middleware/tenantMiddleware.js";
import { assertValidTransition } from "./receptionAndEmergencyService.js";

export async function listLabCatalog(tenantContext = {}, filter = {}) {
  const query = { isActive: true };
  if (filter.category) query.category = String(filter.category);
  if (tenantContext?.hospitalId) {
    query.$or = [{ hospitalId: tenantContext.hospitalId }, { hospitalId: null }];
  }
  return LabTestCatalog.find(query).sort({ category: 1, name: 1 }).lean();
}

export async function upsertLabTest(payload) {
  if (!payload?.code || !payload?.name || !payload?.category) {
    throw new AppError("code, name, and category are required", 400);
  }
  return LabTestCatalog.findOneAndUpdate(
    { hospitalId: payload.hospitalId || null, code: String(payload.code).trim().toUpperCase() },
    {
      $set: {
        name: payload.name,
        category: payload.category,
        sampleType: payload.sampleType || "blood",
        loincCode: payload.loincCode || "",
        priceInr: Number(payload.priceInr || 0),
        turnaroundMinutes: Number(payload.turnaroundMinutes || 120),
        referenceRangeText: payload.referenceRangeText || "",
        isActive: payload.isActive !== false,
      },
    },
    { upsert: true, new: true, runValidators: true },
  );
}

export async function createLabOrder({
  actorId,
  facilityId,
  patientId,
  orderedByDoctorId = null,
  appointmentId = null,
  admissionId = null,
  emergencyVisitId = null,
  tests = [],
  priority = "routine",
  clinicalIndication = "",
}) {
  const facility = await Facility.findById(facilityId).lean();
  if (!facility) throw new AppError("Facility not found", 404);
  if (!Array.isArray(tests) || tests.length === 0) {
    throw new AppError("At least one test is required", 400);
  }

  const resolvedTests = [];
  for (const item of tests) {
    if (item.catalogTestId) {
      const cat = await LabTestCatalog.findById(item.catalogTestId).lean();
      if (!cat) throw new AppError(`Catalog test ${item.catalogTestId} not found`, 404);
      resolvedTests.push({
        catalogTestId: cat._id,
        code: cat.code,
        name: cat.name,
        loincCode: cat.loincCode || "",
        priceInr: cat.priceInr,
      });
    } else {
      resolvedTests.push({
        code: String(item.code || "CUSTOM").toUpperCase(),
        name: String(item.name || "Custom Lab Test"),
        loincCode: item.loincCode || "",
        priceInr: Number(item.priceInr || 0),
      });
    }
  }

  const totalFeeInr = resolvedTests.reduce((sum, t) => sum + Number(t.priceInr || 0), 0);
  const stamp = Date.now().toString(36).toUpperCase();
  const orderNumber = `LAB-${stamp}-${Math.floor(100 + Math.random() * 900)}`;

  return LabOrder.create({
    orderNumber,
    organizationId: facility.organizationId,
    hospitalId: facility.hospitalId,
    facilityId: facility._id,
    patientId,
    orderedByDoctorId,
    orderedByUserId: actorId,
    appointmentId,
    admissionId,
    emergencyVisitId,
    tests: resolvedTests,
    priority,
    clinicalIndication,
    status: LAB_ORDER_STATUS.ORDERED,
    sampleBarcode: `SMP-${stamp}`,
    totalFeeInr,
    auditTrail: [{ fromStatus: null, toStatus: LAB_ORDER_STATUS.ORDERED, actorId, note: "Diagnostic lab order placed" }],
  });
}

export async function transitionLabOrder({ orderId, targetStatus, actorId, note = "" }) {
  const order = await LabOrder.findById(orderId);
  if (!order) throw new AppError("Lab order not found", 404);
  assertValidTransition(order.status, targetStatus, LAB_ORDER_TRANSITIONS, "lab order");

  const prev = order.status;
  order.status = targetStatus;
  if (targetStatus === LAB_ORDER_STATUS.SAMPLE_COLLECTED && !order.sampleCollectedAt) {
    order.sampleCollectedAt = new Date();
    order.sampleCollectedBy = actorId;
  }
  order.auditTrail.push({ fromStatus: prev, toStatus: targetStatus, actorId, note });
  await order.save();
  return order;
}

export async function submitDiagnosticReport({
  orderId,
  actorId,
  findings = [],
  impression = "",
  verify = false,
}) {
  const order = await LabOrder.findById(orderId);
  if (!order) throw new AppError("Lab order not found", 404);
  if (order.status === LAB_ORDER_STATUS.CANCELLED) {
    throw new AppError("Cannot attach report to a cancelled lab order", 409);
  }

  const hasCriticalValues = findings.some((f) => f?.flag === "critical");
  const status = verify ? "verified" : "draft";

  let report = await DiagnosticReport.findOne({ labOrderId: order._id });
  if (!report) {
    report = await DiagnosticReport.create({
      reportNumber: `DRP-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      labOrderId: order._id,
      organizationId: order.organizationId,
      hospitalId: order.hospitalId,
      facilityId: order.facilityId,
      patientId: order.patientId,
      findings,
      impression,
      status,
      hasCriticalValues,
      preparedBy: actorId,
      verifiedBy: verify ? actorId : null,
      verifiedAt: verify ? new Date() : null,
    });
  } else {
    report.findings = findings;
    report.impression = impression;
    report.hasCriticalValues = hasCriticalValues;
    report.status = report.status === "verified" && !verify ? "amended" : status;
    if (verify) {
      report.verifiedBy = actorId;
      report.verifiedAt = new Date();
    }
    await report.save();
  }

  if (verify && order.status !== LAB_ORDER_STATUS.COMPLETED) {
    const prev = order.status;
    order.status = LAB_ORDER_STATUS.COMPLETED;
    order.auditTrail.push({
      fromStatus: prev,
      toStatus: LAB_ORDER_STATUS.COMPLETED,
      actorId,
      note: `Diagnostic report ${report.reportNumber} verified`,
    });
    await order.save();
  }

  return report;
}

export async function listLabOrders(tenantContext = {}, filter = {}) {
  const base = {};
  if (filter.facilityId) base.facilityId = filter.facilityId;
  if (filter.patientId) base.patientId = filter.patientId;
  if (filter.status) base.status = String(filter.status);
  const query = applyTenantFilter(base, tenantContext, { strict: false });
  return LabOrder.find(query)
    .populate("patientId", "name email")
    .populate({ path: "orderedByDoctorId", select: "specialization userId", populate: { path: "userId", select: "name" } })
    .sort({ priority: -1, createdAt: -1 })
    .limit(100)
    .lean();
}

export async function getDiagnosticReportByOrder(orderId) {
  return DiagnosticReport.findOne({ labOrderId: orderId })
    .populate("patientId", "name email patientProfile.gender patientProfile.dateOfBirth")
    .populate("verifiedBy", "name role")
    .populate("preparedBy", "name role")
    .lean();
}
