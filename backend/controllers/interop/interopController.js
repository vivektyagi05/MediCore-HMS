import { asyncHandler } from "../../middleware/asyncHandler.js";
import { ROLES } from "../../constants/roles.js";
import { AppError } from "../../middleware/errorMiddleware.js";
import User from "../../models/User.js";
import Appointment from "../../models/Appointment.js";
import DiagnosticReport from "../../models/DiagnosticReport.js";
import LabOrder from "../../models/LabOrder.js";
import {
  mapUserToFhirPatient,
  mapAppointmentToFhirAppointment,
  mapEncounterToFhirEncounter,
  mapDiagnosticReportToFhir,
} from "../../interop/fhirR4Mappers.js";
import { validateFhirR4Resource } from "../../interop/fhirR4Validators.js";
import {
  grantInteroperabilityConsent,
  revokeInteroperabilityConsent,
  listPatientConsents,
  assertConsentOrSelfAccess,
  exportPatientFhirBundle,
} from "../../interop/fhirExchangeService.js";
import {
  getAbdmGatewayCapabilities,
  validateAbhaAddressFormat,
  prepareAbdmHipCareContextPackage,
} from "../../interop/abdmBoundaryService.js";

export const getFhirCapabilities = asyncHandler(async (_req, res) => {
  res.status(200).json({
    resourceType: "CapabilityStatement",
    fhirVersion: "4.0.1",
    status: "active",
    format: ["application/fhir+json", "application/json"],
    rest: [
      {
        mode: "server",
        resource: [
          { type: "Patient", interaction: [{ code: "read" }] },
          { type: "Appointment", interaction: [{ code: "read" }] },
          { type: "Encounter", interaction: [{ code: "read" }] },
          { type: "Observation", interaction: [{ code: "read" }] },
          { type: "DiagnosticReport", interaction: [{ code: "read" }] },
        ],
      },
    ],
  });
});

export const getFhirPatientController = asyncHandler(async (req, res) => {
  const patientId = req.params.patientId;
  await assertConsentOrSelfAccess({
    actor: req.user,
    patientId,
    consentId: req.query.consentId || null,
    requiredResourceType: "Patient",
  });
  const patient = await User.findById(patientId).lean();
  if (!patient) throw new AppError("Patient not found", 404);
  const resource = mapUserToFhirPatient(patient);
  res.status(200).json(resource);
});

export const getFhirAppointmentController = asyncHandler(async (req, res) => {
  const appt = await Appointment.findById(req.params.appointmentId).lean();
  if (!appt) throw new AppError("Appointment not found", 404);
  await assertConsentOrSelfAccess({
    actor: req.user,
    patientId: appt.patientId,
    consentId: req.query.consentId || null,
    requiredResourceType: "Appointment",
  });
  res.status(200).json({
    appointment: mapAppointmentToFhirAppointment(appt),
    encounter: mapEncounterToFhirEncounter({ appointment: appt }),
  });
});

export const getFhirDiagnosticReportController = asyncHandler(async (req, res) => {
  const report = await DiagnosticReport.findById(req.params.reportId).lean();
  if (!report) throw new AppError("Diagnostic report not found", 404);
  await assertConsentOrSelfAccess({
    actor: req.user,
    patientId: report.patientId,
    consentId: req.query.consentId || null,
    requiredResourceType: "DiagnosticReport",
  });
  const labOrder = await LabOrder.findById(report.labOrderId).lean();
  res.status(200).json(mapDiagnosticReportToFhir(report, labOrder));
});

export const getFhirPatientBundleController = asyncHandler(async (req, res) => {
  const result = await exportPatientFhirBundle({
    actor: req.user,
    patientId: req.params.patientId,
    consentId: req.query.consentId || null,
    ip: req.ip,
  });
  res.status(200).json({ success: true, data: result });
});

export const postFhirValidateController = asyncHandler(async (req, res) => {
  const validation = validateFhirR4Resource(req.body);
  res.status(validation.valid ? 200 : 422).json({ success: validation.valid, data: validation });
});

export const getConsentsController = asyncHandler(async (req, res) => {
  const targetPatientId =
    req.user.role === ROLES.PATIENT ? req.user._id : req.query.patientId || req.user._id;
  const data = await listPatientConsents(targetPatientId);
  res.status(200).json({ success: true, data });
});

export const postConsentController = asyncHandler(async (req, res) => {
  const targetPatientId =
    req.user.role === ROLES.PATIENT ? req.user._id : req.body.patientId;
  const data = await grantInteroperabilityConsent({
    actorId: req.user._id,
    patientId: targetPatientId,
    hospitalId: req.tenantContext?.hospitalId || null,
    ...req.body,
  });
  res.status(201).json({ success: true, data, message: "Interoperability consent recorded" });
});

export const patchRevokeConsentController = asyncHandler(async (req, res) => {
  const data = await revokeInteroperabilityConsent({
    consentId: req.params.id,
    actorId: req.user._id,
    note: req.body?.note || "Revoked",
  });
  res.status(200).json({ success: true, data, message: "Interoperability consent revoked" });
});

export const getAbdmStatusController = asyncHandler(async (_req, res) => {
  res.status(200).json({ success: true, data: getAbdmGatewayCapabilities() });
});

export const postAbdmValidateAbhaController = asyncHandler(async (req, res) => {
  const result = validateAbhaAddressFormat(req.body?.abhaAddress);
  res.status(200).json({ success: true, data: result });
});

export const postAbdmPrepareCareContextController = asyncHandler(async (req, res) => {
  const result = await prepareAbdmHipCareContextPackage({
    actor: req.user,
    patientId: req.body.patientId || req.user._id,
    consentId: req.body.consentId || null,
    hiTypes: req.body.hiTypes,
    ip: req.ip,
  });
  res.status(200).json({ success: true, data: result });
});
