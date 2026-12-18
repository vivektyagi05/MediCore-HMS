import StaffMembership from "../models/StaffMembership.js";
import { ROLES } from "../constants/roles.js";
import {
  FACILITY_PERMISSIONS,
  permissionsForFacilityRole,
} from "../constants/facilityRoles.js";
import { AppError } from "../middleware/errorMiddleware.js";

const ALL_FACILITY_PERMISSIONS = Object.freeze(Object.values(FACILITY_PERMISSIONS));

const toId = (val) => (val ? String(val) : null);

export async function resolveUserTenantAccess(user) {
  if (!user?._id) {
    return {
      isPlatformSuperAdmin: false,
      memberships: [],
      hospitalIds: [],
      facilityIds: [],
      effectivePermissions: [],
    };
  }

  const isPlatformSuperAdmin = user.role === ROLES.SUPER_ADMIN;
  const rawMemberships = await StaffMembership.find({
    userId: user._id,
    status: "active",
  })
    .select(
      "organizationId hospitalId facilityId branchId departmentId facilityRole additionalPermissions isPrimary status",
    )
    .lean();

  const permissionSet = new Set(isPlatformSuperAdmin ? ALL_FACILITY_PERMISSIONS : []);
  const hospitalSet = new Set();
  const facilitySet = new Set();

  if (user.hospitalId) hospitalSet.add(toId(user.hospitalId));
  if (user.facilityId) facilitySet.add(toId(user.facilityId));

  const memberships = rawMemberships.map((m) => {
    const rolePerms = permissionsForFacilityRole(m.facilityRole);
    const merged = Array.from(new Set([...rolePerms, ...(m.additionalPermissions || [])]));
    merged.forEach((p) => permissionSet.add(p));
    if (m.hospitalId) hospitalSet.add(toId(m.hospitalId));
    if (m.facilityId) facilitySet.add(toId(m.facilityId));
    return {
      id: toId(m._id),
      organizationId: toId(m.organizationId),
      hospitalId: toId(m.hospitalId),
      facilityId: toId(m.facilityId),
      branchId: toId(m.branchId),
      departmentId: toId(m.departmentId),
      facilityRole: m.facilityRole,
      permissions: merged,
      isPrimary: Boolean(m.isPrimary),
    };
  });

  return {
    isPlatformSuperAdmin,
    memberships,
    hospitalIds: Array.from(hospitalSet),
    facilityIds: Array.from(facilitySet),
    effectivePermissions: Array.from(permissionSet),
  };
}

export async function formatUserWithMemberships(user) {
  const base = typeof user?.toJSON === "function" ? user.toJSON() : { ...user };
  const tenantAccess = await resolveUserTenantAccess(user);
  return {
    ...base,
    staffMemberships: tenantAccess.memberships,
    facilityPermissions: tenantAccess.effectivePermissions,
    accessibleHospitalIds: tenantAccess.hospitalIds,
    accessibleFacilityIds: tenantAccess.facilityIds,
  };
}

export function membershipMatchesScope(membership, { hospitalId = null, facilityId = null } = {}) {
  if (!membership) return false;
  if (hospitalId && membership.hospitalId && toId(membership.hospitalId) !== toId(hospitalId)) {
    return false;
  }
  if (facilityId && membership.facilityId && toId(membership.facilityId) !== toId(facilityId)) {
    return false;
  }
  return true;
}

export async function assertFacilityPermission(
  req,
  requiredPermission,
  { hospitalId = null, facilityId = null } = {},
) {
  if (!req.user) {
    throw new AppError("Authentication required", 401);
  }
  if (req.user.role === ROLES.SUPER_ADMIN) {
    return { authorized: true, scope: "platform_super_admin" };
  }

  const targetHospitalId = hospitalId || req.tenantContext?.hospitalId || null;
  const targetFacilityId = facilityId || req.tenantContext?.facilityId || null;

  const access = req.tenantAccess || (await resolveUserTenantAccess(req.user));
  req.tenantAccess = access;

  const matching = access.memberships.filter(
    (m) =>
      membershipMatchesScope(m, { hospitalId: targetHospitalId, facilityId: targetFacilityId }) &&
      m.permissions.includes(requiredPermission),
  );

  if (!matching.length) {
    throw new AppError(
      `Forbidden: missing required facility permission (${requiredPermission})`,
      403,
    );
  }

  return { authorized: true, memberships: matching };
}

export function requireFacilityPermission(requiredPermission) {
  return async (req, _res, next) => {
    try {
      await assertFacilityPermission(req, requiredPermission);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function assertTenantScopeMatch(
  resourceDoc,
  tenantContext = {},
  { allowUnscoped = true } = {},
) {
  if (!resourceDoc || tenantContext?.isPlatformSuperAdmin) return true;

  const docHospital = toId(resourceDoc.hospitalId);
  const ctxHospital = toId(tenantContext.hospitalId);

  if (ctxHospital) {
    if (!docHospital && !allowUnscoped) {
      throw new AppError("Resource is missing hospital tenant scope", 403);
    }
    if (docHospital && docHospital !== ctxHospital) {
      throw new AppError("Forbidden: cross-hospital resource access denied", 403);
    }
  }

  const docFacility = toId(resourceDoc.facilityId);
  const ctxFacility = toId(tenantContext.facilityId);
  if (ctxFacility && docFacility && docFacility !== ctxFacility) {
    throw new AppError("Forbidden: cross-facility resource access denied", 403);
  }

  return true;
}
