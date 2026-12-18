import assert from "node:assert/strict";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";
import Hospital from "../models/Hospital.js";
import Facility from "../models/Facility.js";
import Branch from "../models/Branch.js";
import Department from "../models/Department.js";
import Ward from "../models/Ward.js";
import Room from "../models/Room.js";
import Bed from "../models/Bed.js";
import StaffMembership from "../models/StaffMembership.js";
import { ROLES } from "../constants/roles.js";
import {
  FACILITY_ROLES,
  FACILITY_PERMISSIONS,
  permissionsForFacilityRole,
} from "../constants/facilityRoles.js";
import { applyTenantFilter } from "../middleware/tenantMiddleware.js";
import {
  membershipMatchesScope,
  assertTenantScopeMatch,
} from "../services/tenantAccessService.js";
import { buildInventory, lintInventory } from "../migrations/lib/indexInventory.js";

console.log("Running Phase 04 Multi-Hospital Architecture Tests...");

// 1. Roles contract compatibility
assert.equal(ROLES.STAFF, "staff");
assert.equal(ROLES.SUPER_ADMIN, "super_admin");
assert.equal("ADMIN" in ROLES, false, "ADMIN alias must not appear in ROLES");
assert.equal("RECEPTIONIST" in ROLES, false, "RECEPTIONIST alias must not appear in ROLES");
console.log("  PASS: Global roles preserve runtimeRolesContract with ROLES.STAFF");

// 2. Facility role permissions matrix
const frontDeskPerms = permissionsForFacilityRole(FACILITY_ROLES.FRONT_DESK);
assert.ok(frontDeskPerms.includes(FACILITY_PERMISSIONS.MANAGE_RECEPTION));
assert.ok(!frontDeskPerms.includes(FACILITY_PERMISSIONS.MANAGE_PHARMACY));

const labPerms = permissionsForFacilityRole(FACILITY_ROLES.LAB_TECHNICIAN);
assert.ok(labPerms.includes(FACILITY_PERMISSIONS.MANAGE_LAB));
assert.ok(!labPerms.includes(FACILITY_PERMISSIONS.MANAGE_HOSPITAL));

const pharmaPerms = permissionsForFacilityRole(FACILITY_ROLES.PHARMACIST);
assert.ok(pharmaPerms.includes(FACILITY_PERMISSIONS.MANAGE_PHARMACY));
console.log("  PASS: Facility role permission matrix scoped by discipline");

// 3. Hierarchy models validation
const orgId = new mongoose.Types.ObjectId();
const hospitalId = new mongoose.Types.ObjectId();
const facilityId = new mongoose.Types.ObjectId();
const branchId = new mongoose.Types.ObjectId();
const departmentId = new mongoose.Types.ObjectId();
const wardId = new mongoose.Types.ObjectId();
const roomId = new mongoose.Types.ObjectId();

const org = new Organization({ name: "MediCore Group", code: "MCG", slug: "medicore-group" });
const hosp = new Hospital({ organizationId: orgId, name: "MediCore North", code: "MCN", slug: "medicore-north" });
const fac = new Facility({ organizationId: orgId, hospitalId, name: "North Tower", code: "FAC-N", floorsCount: 5 });
const branch = new Branch({ organizationId: orgId, hospitalId, facilityId, name: "Surgical Annex", code: "BR-S" });
const dept = new Department({ organizationId: orgId, hospitalId, facilityId, branchId, name: "Cardiology", code: "CARD", floorNumber: 2 });
const ward = new Ward({ organizationId: orgId, hospitalId, facilityId, departmentId, name: "CCU", code: "CCU-1", wardType: "ccu", floorNumber: 2 });
const room = new Room({ organizationId: orgId, hospitalId, facilityId, departmentId, wardId, roomNumber: "204", name: "CCU Bay 1", roomType: "icu_suite", floorNumber: 2 });
const bed = new Bed({ organizationId: orgId, hospitalId, facilityId, departmentId, wardId, roomId, bedNumber: "204-A", occupancyStatus: "available" });
const staff = new StaffMembership({
  userId: new mongoose.Types.ObjectId(),
  organizationId: orgId,
  hospitalId,
  facilityId,
  facilityRole: FACILITY_ROLES.NURSE,
});

for (const doc of [org, hosp, fac, branch, dept, ward, room, bed, staff]) {
  await doc.validate();
}
console.log("  PASS: All 9 hierarchy & membership Mongoose schemas validate cleanly");

// 4. Tenant isolation filter & cross-hospital scope check
const strictFilter = applyTenantFilter({ status: "active" }, { hospitalId: String(hospitalId) }, { strict: true });
assert.deepEqual(strictFilter.$or, [{ hospitalId: String(hospitalId) }]);

const otherHospitalId = new mongoose.Types.ObjectId();
assert.throws(
  () => assertTenantScopeMatch({ hospitalId: otherHospitalId }, { hospitalId: String(hospitalId), isPlatformSuperAdmin: false }),
  /cross-hospital resource access denied/i,
);
assert.equal(
  assertTenantScopeMatch({ hospitalId: otherHospitalId }, { hospitalId: String(hospitalId), isPlatformSuperAdmin: true }),
  true,
);
assert.equal(
  membershipMatchesScope({ hospitalId: String(hospitalId), facilityId: String(facilityId) }, { hospitalId: String(hospitalId) }),
  true,
);
console.log("  PASS: Tenant scope isolation & cross-hospital access guards verified");

// 5. Index inventory lint check across all backend/models/*.js
const inventory = await buildInventory();
const issues = lintInventory(inventory);
const dupOrSparseErrors = issues.filter((i) => i.severity === "error");
assert.equal(
  dupOrSparseErrors.length,
  0,
  `Expected zero indexInventory errors, got: ${JSON.stringify(dupOrSparseErrors)}`,
);
console.log("  PASS: indexInventory lint passed across all models including Phase 04 models");
console.log("ALL PHASE 04 MULTI-HOSPITAL ARCHITECTURE TESTS PASSED");
