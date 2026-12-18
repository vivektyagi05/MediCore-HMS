// ─────────────────────────────────────────────────────────────────────────
// Tenant Context Middleware (Phase 02 foundation -> Phase 04 full enforcement)
//
// Resolves optional organization / hospital / facility / branch scoping from
// authenticated user membership or request headers while maintaining backward
// compatibility for single-hospital records.
// ─────────────────────────────────────────────────────────────────────────
import mongoose from "mongoose";
import { AppError } from "../middleware/errorMiddleware.js";
import { ADMIN_ROLES } from "../constants/roles.js";

const TENANT_HEADERS = Object.freeze({
  organizationId: "x-organization-id",
  hospitalId: "x-hospital-id",
  facilityId: "x-facility-id",
  branchId: "x-branch-id",
});

const optionalId = (raw, label) => {
  if (!raw || typeof raw !== "string" || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (!mongoose.Types.ObjectId.isValid(trimmed)) {
    throw new AppError(`Invalid ${label} header`, 400);
  }
  return trimmed;
};

export const syncTenantContext = (req) => {
  const headerOrgId = optionalId(req.headers?.[TENANT_HEADERS.organizationId], "x-organization-id");
  const headerHospitalId = optionalId(req.headers?.[TENANT_HEADERS.hospitalId], "x-hospital-id");
  const headerFacilityId = optionalId(req.headers?.[TENANT_HEADERS.facilityId], "x-facility-id");
  const headerBranchId = optionalId(req.headers?.[TENANT_HEADERS.branchId], "x-branch-id");

  const isPlatformSuperAdmin = Boolean(req.user && ADMIN_ROLES.includes(req.user.role));
  const userOrgId = req.user?.organizationId?.toString?.() || null;
  const userHospitalId = req.user?.hospitalId?.toString?.() || null;
  const userFacilityId = req.user?.defaultFacilityId?.toString?.() || null;
  const userBranchId = req.user?.branchId?.toString?.() || null;

  if (!isPlatformSuperAdmin && userOrgId && headerOrgId && headerOrgId !== userOrgId) {
    throw new AppError("Cross-organization header denied", 403);
  }
  if (!isPlatformSuperAdmin && userHospitalId && headerHospitalId && headerHospitalId !== userHospitalId) {
    throw new AppError("Cross-hospital header denied", 403);
  }

  req.tenantContext = {
    organizationId: (!isPlatformSuperAdmin && userOrgId) ? userOrgId : (headerOrgId || userOrgId || null),
    hospitalId: (!isPlatformSuperAdmin && userHospitalId) ? userHospitalId : (headerHospitalId || userHospitalId || null),
    facilityId: headerFacilityId || userFacilityId || null,
    branchId: headerBranchId || userBranchId || null,
    isPlatformSuperAdmin,
  };
};

export const attachTenantContext = (req, _res, next) => {
  try {
    syncTenantContext(req);
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Helper to apply tenant isolation filters cleanly on Mongoose queries.
 * When `strict` is false (legacy single-hospital docs), includes unscoped docs
 * unless a specific facilityId was explicitly requested.
 */
export function applyTenantFilter(baseFilter = {}, tenantContext = {}, { strict = false } = {}) {
  const filter = { ...baseFilter };
  if (tenantContext?.hospitalId) {
    filter.$or = strict
      ? [{ hospitalId: tenantContext.hospitalId }]
      : [{ hospitalId: tenantContext.hospitalId }, { hospitalId: { $exists: false } }, { hospitalId: null }];
  }
  if (tenantContext?.facilityId) {
    filter.facilityId = tenantContext.facilityId;
  }
  return filter;
}
