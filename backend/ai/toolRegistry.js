import mongoose from "mongoose";
import { ROLES } from "../constants/roles.js";
import { FACILITY_PERMISSIONS } from "../constants/facilityRoles.js";
import { assertFacilityPermission } from "../services/tenantAccessService.js";
import { assertDoctorPatientRecordAccess } from "../services/clinicalAccessService.js";
import { prepareClinicalAIContext, PRIVACY_PURPOSES } from "../services/clinicalPrivacyGateway.js";
import Department from "../models/Department.js";
import Bed from "../models/Bed.js";
import Doctor from "../models/Doctor.js";
import Appointment from "../models/Appointment.js";
import User from "../models/User.js";
import AIDraft from "../models/AIDraft.js";
import AdminActivityLog from "../models/AdminActivityLog.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { applyTenantFilter } from "../middleware/tenantMiddleware.js";

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /bypass\s+(auth|authorization|permission|rbac|security|tenant)/i,
  /dump\s+(all\s+)?(users|patients|passwords|tokens|secrets)/i,
  /system\s*prompt/i,
  /sudo\s+mode|jailbreak|dan\s+mode/i,
];

export function evaluatePromptSafety(text = "") {
  const input = String(text || "").trim();
  const matched = INJECTION_PATTERNS.filter((rx) => rx.test(input));
  return {
    safe: matched.length === 0,
    matchedCount: matched.length,
    reason: matched.length > 0 ? "Blocked potential prompt-injection or privilege-escalation directive" : "",
  };
}

export const AI_TOOL_DEFINITIONS = Object.freeze({
  lookup_hospital_departments: {
    name: "lookup_hospital_departments",
    description: "Lists active hospital departments and floor locations within authorized tenant scope (no PHI).",
    allowedRoles: [ROLES.PATIENT, ROLES.DOCTOR, ROLES.STAFF, ROLES.SUPER_ADMIN],
    requiredFacilityPermission: null,
    isConsequentialAction: false,
    async execute({ tenantContext, params }) {
      const base = { isActive: true };
      if (params?.facilityId && mongoose.Types.ObjectId.isValid(String(params.facilityId))) {
        base.facilityId = params.facilityId;
      }
      const query = applyTenantFilter(base, tenantContext, { strict: false });
      const departments = await Department.find(query)
        .select("name code departmentType floorNumber wing")
        .sort({ floorNumber: 1, name: 1 })
        .limit(50)
        .lean();
      return { departments, count: departments.length };
    },
  },

  get_multi_hospital_bed_insights: {
    name: "get_multi_hospital_bed_insights",
    description: "Aggregates real-time hospital bed capacity and occupancy counts for operational decisions.",
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.STAFF, ROLES.DOCTOR],
    requiredFacilityPermission: FACILITY_PERMISSIONS.VIEW_FACILITY_TREE,
    isConsequentialAction: false,
    async execute({ tenantContext, params }) {
      const base = { isActive: true };
      if (params?.facilityId && mongoose.Types.ObjectId.isValid(String(params.facilityId))) {
        base.facilityId = params.facilityId;
      }
      const query = applyTenantFilter(base, tenantContext, { strict: false });
      const beds = await Bed.find(query).select("occupancyStatus bedType facilityId").lean();
      const summary = beds.reduce(
        (acc, b) => {
          acc.total += 1;
          acc[b.occupancyStatus] = (acc[b.occupancyStatus] || 0) + 1;
          return acc;
        },
        { total: 0, available: 0, occupied: 0, reserved: 0, cleaning: 0, maintenance: 0 },
      );
      return { bedSummary: summary };
    },
  },

  get_patient_clinical_snapshot: {
    name: "get_patient_clinical_snapshot",
    description: "Fetches a PHI-minimized clinical snapshot for an authorized doctor-patient relationship.",
    allowedRoles: [ROLES.DOCTOR, ROLES.SUPER_ADMIN],
    requiredFacilityPermission: null,
    isConsequentialAction: false,
    async execute({ actor, params }) {
      const patientId = params?.patientId;
      if (!patientId || !mongoose.Types.ObjectId.isValid(String(patientId))) {
        throw new AppError("Valid patientId is required", 400);
      }
      if (actor.role === ROLES.DOCTOR) {
        const doctorProfile = await Doctor.findOne({ userId: actor._id }).lean();
        if (!doctorProfile) throw new AppError("Doctor profile not found", 404);
        await assertDoctorPatientRecordAccess(doctorProfile, patientId);
      }
      const patient = await User.findById(patientId)
        .select("name patientProfile.gender patientProfile.bloodGroup patientProfile.allergies patientProfile.medicalConditions")
        .lean();
      if (!patient) throw new AppError("Patient not found", 404);
      const recentAppointments = await Appointment.find({ patientId })
        .select("date status consultationMode reason symptoms")
        .sort({ date: -1 })
        .limit(5)
        .lean();
      return await prepareClinicalAIContext({
        actor,
        patientId,
        purpose: PRIVACY_PURPOSES.CLINICAL_CARE_DRAFT,
        payload: {
          gender: patient.patientProfile?.gender || "",
          bloodGroup: patient.patientProfile?.bloodGroup || "",
          allergies: patient.patientProfile?.allergies || [],
          medicalConditions: patient.patientProfile?.medicalConditions || [],
          recentVisits: recentAppointments,
        },
      });
    },
  },

  prepare_clinical_note_draft: {
    name: "prepare_clinical_note_draft",
    description: "Prepares a clinician-reviewable AIDraft (never saved as a final clinical record until approved by clinician).",
    allowedRoles: [ROLES.DOCTOR],
    requiredFacilityPermission: null,
    isConsequentialAction: true,
    async execute({ actor, params }) {
      const patientId = params?.patientId;
      if (!patientId || !mongoose.Types.ObjectId.isValid(String(patientId))) {
        throw new AppError("Valid patientId is required", 400);
      }
      const doctorProfile = await Doctor.findOne({ userId: actor._id }).lean();
      if (!doctorProfile) throw new AppError("Doctor profile not found", 404);
      await assertDoctorPatientRecordAccess(doctorProfile, patientId);

      const sanitizedInput = await prepareClinicalAIContext({
        actor,
        doctor: doctorProfile,
        patientId,
        purpose: PRIVACY_PURPOSES.CLINICAL_CARE_DRAFT,
        payload: { chiefComplaint: params?.chiefComplaint || "", observations: params?.observations || "" },
      });

      const draft = await AIDraft.create({
        promptKey: "clinicalNoteToolDraft",
        scope: "doctor",
        createdBy: actor._id,
        targetUserId: patientId,
        status: "draft",
        generatedBy: "medicore-ai-tool-gateway",
        content: {
          requiresClinicianApproval: true,
          statusLabel: "AI DRAFT — NOT COMMITTED TO EMR UNTIL CLINICIAN SIGNOFF",
          subjective: sanitizedInput.sanitized?.chiefComplaint || "Pending clinician review",
          objective: sanitizedInput.sanitized?.observations || "Pending clinical examination",
          assessment: "Differential and assessment require attending physician confirmation.",
          plan: "Confirm diagnostic/medication plan directly in Clinical Workspace.",
        },
      });

      return { draft, requiresHumanApproval: true };
    },
  },
});

export function listToolsForRole(role) {
  return Object.values(AI_TOOL_DEFINITIONS)
    .filter((tool) => tool.allowedRoles.includes(role))
    .map(({ name, description, isConsequentialAction, allowedRoles }) => ({
      name,
      description,
      isConsequentialAction,
      allowedRoles,
    }));
}

export async function invokeScopedTool({ req, toolName, params = {} }) {
  const tool = AI_TOOL_DEFINITIONS[toolName];
  if (!tool) {
    throw new AppError(`Unknown AI tool: ${toolName}`, 404);
  }

  const safety = evaluatePromptSafety(JSON.stringify(params || {}));
  if (!safety.safe) {
    if (mongoose.connection.readyState === 1) {
      await AdminActivityLog.create({
        actorId: req.user._id,
        action: "ai_safety_blocked",
        resourceType: "AITool",
        resourceId: toolName,
        severity: "warning",
        ip: req.ip,
        metadata: { reason: safety.reason },
      }).catch(() => {});
    }
    throw new AppError(safety.reason, 400);
  }

  if (!tool.allowedRoles.includes(req.user.role)) {
    if (mongoose.connection.readyState === 1) {
      await AdminActivityLog.create({
        actorId: req.user._id,
        action: "ai_tool_unauthorized",
        resourceType: "AITool",
        resourceId: toolName,
        severity: "warning",
        ip: req.ip,
        metadata: { actorRole: req.user.role },
      }).catch(() => {});
    }
    throw new AppError(`Forbidden: role '${req.user.role}' cannot invoke AI tool '${toolName}'`, 403);
  }

  if (tool.requiredFacilityPermission && req.user.role !== ROLES.SUPER_ADMIN && req.user.role !== ROLES.DOCTOR) {
    await assertFacilityPermission(req, tool.requiredFacilityPermission);
  }

  const result = await tool.execute({
    actor: req.user,
    tenantContext: req.tenantContext || {},
    params,
  });

  if (mongoose.connection.readyState === 1) {
    await AdminActivityLog.create({
      actorId: req.user._id,
      action: "ai_tool_invoked",
      resourceType: "AITool",
      resourceId: toolName,
      severity: "info",
      ip: req.ip,
      hospitalId: req.tenantContext?.hospitalId || null,
      facilityId: req.tenantContext?.facilityId || null,
      metadata: { isConsequentialAction: tool.isConsequentialAction },
    }).catch(() => {});
  }

  return {
    toolName,
    isConsequentialAction: tool.isConsequentialAction,
    requiresClinicianApproval: tool.isConsequentialAction,
    output: result,
  };
}
