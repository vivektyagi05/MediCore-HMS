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
import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import CheckInQueue from "../models/CheckInQueue.js";
import EmergencyVisit from "../models/EmergencyVisit.js";
import { FACILITY_ROLE_VALUES, permissionsForFacilityRole } from "../constants/facilityRoles.js";
import { ROLES } from "../constants/roles.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { applyTenantFilter } from "../middleware/tenantMiddleware.js";

const ensureObjectId = (id, label = "ID") => {
  if (!id || !mongoose.Types.ObjectId.isValid(String(id))) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return new mongoose.Types.ObjectId(String(id));
};

const pickAllowed = (source = {}, allowedFields = []) => {
  const out = {};
  for (const key of allowedFields) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out;
};

async function requireParentDoc(Model, id, label) {
  const oid = ensureObjectId(id, label);
  const doc = await Model.findById(oid).lean();
  if (!doc) throw new AppError(`${label} not found`, 404);
  return doc;
}

export async function listOrganizations(filter = {}) {
  const query = {};
  if (filter.isActive !== undefined) query.isActive = Boolean(filter.isActive);
  return Organization.find(query).sort({ name: 1 }).lean();
}

export async function createOrganization(payload) {
  if (!payload?.name || !payload?.code || !payload?.slug) {
    throw new AppError("Organization name, code, and slug are required", 400);
  }
  return Organization.create(
    pickAllowed(payload, [
      "name",
      "code",
      "slug",
      "legalEntityName",
      "registrationNumber",
      "primaryContactEmail",
      "primaryContactPhone",
      "headquartersAddress",
      "status",
      "isActive",
      "metadata",
    ]),
  );
}

export async function updateOrganization(id, payload) {
  const oid = ensureObjectId(id, "organizationId");
  const updates = pickAllowed(payload, [
    "name",
    "legalEntityName",
    "registrationNumber",
    "primaryContactEmail",
    "primaryContactPhone",
    "headquartersAddress",
    "status",
    "isActive",
    "metadata",
  ]);
  const updated = await Organization.findByIdAndUpdate(oid, updates, { new: true, runValidators: true });
  if (!updated) throw new AppError("Organization not found", 404);
  return updated;
}

export async function listHospitals(tenantContext = {}, filter = {}) {
  const base = {};
  if (filter.organizationId) base.organizationId = ensureObjectId(filter.organizationId, "organizationId");
  if (filter.isActive !== undefined) base.isActive = Boolean(filter.isActive);
  if (tenantContext?.hospitalId && !tenantContext.isPlatformSuperAdmin) {
    base._id = ensureObjectId(tenantContext.hospitalId, "hospitalId");
  }
  return Hospital.find(base).sort({ name: 1 }).lean();
}

export async function createHospital(payload) {
  const org = await requireParentDoc(Organization, payload?.organizationId, "organizationId");
  if (!payload?.name || !payload?.code || !payload?.slug) {
    throw new AppError("Hospital name, code, and slug are required", 400);
  }
  return Hospital.create({
    ...pickAllowed(payload, [
      "name",
      "code",
      "slug",
      "hospitalType",
      "accreditation",
      "abdmFacilityId",
      "timezone",
      "contactEmail",
      "contactPhone",
      "emergencyPhone",
      "address",
      "status",
      "isActive",
    ]),
    organizationId: org._id,
  });
}

export async function updateHospital(id, payload) {
  const oid = ensureObjectId(id, "hospitalId");
  const updates = pickAllowed(payload, [
    "name",
    "hospitalType",
    "accreditation",
    "abdmFacilityId",
    "timezone",
    "contactEmail",
    "contactPhone",
    "emergencyPhone",
    "address",
    "status",
    "isActive",
  ]);
  const updated = await Hospital.findByIdAndUpdate(oid, updates, { new: true, runValidators: true });
  if (!updated) throw new AppError("Hospital not found", 404);
  return updated;
}

export async function listFacilities(tenantContext = {}, filter = {}) {
  const query = applyTenantFilter(
    filter.hospitalId ? { hospitalId: ensureObjectId(filter.hospitalId, "hospitalId") } : {},
    tenantContext,
    { strict: false },
  );
  if (filter.isActive !== undefined) query.isActive = Boolean(filter.isActive);
  return Facility.find(query).sort({ name: 1 }).lean();
}

export async function createFacility(payload) {
  const hospital = await requireParentDoc(Hospital, payload?.hospitalId, "hospitalId");
  if (!payload?.name || !payload?.code) {
    throw new AppError("Facility name and code are required", 400);
  }
  return Facility.create({
    ...pickAllowed(payload, [
      "name",
      "code",
      "facilityType",
      "floorsCount",
      "location",
      "address",
      "spatialLayout",
      "operatingHours",
      "status",
      "isActive",
    ]),
    organizationId: hospital.organizationId,
    hospitalId: hospital._id,
  });
}

export async function updateFacility(id, payload) {
  const oid = ensureObjectId(id, "facilityId");
  const updates = pickAllowed(payload, [
    "name",
    "facilityType",
    "floorsCount",
    "location",
    "address",
    "spatialLayout",
    "operatingHours",
    "status",
    "isActive",
  ]);
  const updated = await Facility.findByIdAndUpdate(oid, updates, { new: true, runValidators: true });
  if (!updated) throw new AppError("Facility not found", 404);
  return updated;
}

export async function listBranches(tenantContext = {}, filter = {}) {
  const base = {};
  if (filter.facilityId) base.facilityId = ensureObjectId(filter.facilityId, "facilityId");
  if (filter.hospitalId) base.hospitalId = ensureObjectId(filter.hospitalId, "hospitalId");
  const query = applyTenantFilter(base, tenantContext, { strict: false });
  return Branch.find(query).sort({ isPrimary: -1, name: 1 }).lean();
}

export async function createBranch(payload) {
  const facility = await requireParentDoc(Facility, payload?.facilityId, "facilityId");
  if (!payload?.name || !payload?.code) {
    throw new AppError("Branch name and code are required", 400);
  }
  return Branch.create({
    ...pickAllowed(payload, ["name", "code", "branchType", "phone", "email", "isPrimary", "isActive"]),
    organizationId: facility.organizationId,
    hospitalId: facility.hospitalId,
    facilityId: facility._id,
  });
}

export async function listDepartments(tenantContext = {}, filter = {}) {
  const base = {};
  if (filter.facilityId) base.facilityId = ensureObjectId(filter.facilityId, "facilityId");
  if (filter.hospitalId) base.hospitalId = ensureObjectId(filter.hospitalId, "hospitalId");
  const query = applyTenantFilter(base, tenantContext, { strict: false });
  return Department.find(query).sort({ floorNumber: 1, name: 1 }).lean();
}

export async function createDepartment(payload) {
  const facility = await requireParentDoc(Facility, payload?.facilityId, "facilityId");
  if (!payload?.name || !payload?.code) {
    throw new AppError("Department name and code are required", 400);
  }
  return Department.create({
    ...pickAllowed(payload, [
      "branchId",
      "name",
      "code",
      "departmentType",
      "headDoctorId",
      "floorNumber",
      "wing",
      "specialtyCode",
      "spatialZone",
      "isActive",
    ]),
    organizationId: facility.organizationId,
    hospitalId: facility.hospitalId,
    facilityId: facility._id,
  });
}

export async function listWards(tenantContext = {}, filter = {}) {
  const base = {};
  if (filter.departmentId) base.departmentId = ensureObjectId(filter.departmentId, "departmentId");
  if (filter.facilityId) base.facilityId = ensureObjectId(filter.facilityId, "facilityId");
  const query = applyTenantFilter(base, tenantContext, { strict: false });
  return Ward.find(query).sort({ floorNumber: 1, name: 1 }).lean();
}

export async function createWard(payload) {
  const department = await requireParentDoc(Department, payload?.departmentId, "departmentId");
  if (!payload?.name || !payload?.code) {
    throw new AppError("Ward name and code are required", 400);
  }
  return Ward.create({
    ...pickAllowed(payload, [
      "name",
      "code",
      "wardType",
      "floorNumber",
      "genderPolicy",
      "nurseStationCode",
      "isActive",
    ]),
    organizationId: department.organizationId,
    hospitalId: department.hospitalId,
    facilityId: department.facilityId,
    branchId: department.branchId || null,
    departmentId: department._id,
  });
}

export async function listRooms(tenantContext = {}, filter = {}) {
  const base = {};
  if (filter.facilityId) base.facilityId = ensureObjectId(filter.facilityId, "facilityId");
  if (filter.wardId) base.wardId = ensureObjectId(filter.wardId, "wardId");
  if (filter.departmentId) base.departmentId = ensureObjectId(filter.departmentId, "departmentId");
  if (filter.floorNumber !== undefined) base.floorNumber = Number(filter.floorNumber);
  const query = applyTenantFilter(base, tenantContext, { strict: false });
  return Room.find(query).sort({ floorNumber: 1, roomNumber: 1 }).lean();
}

export async function createRoom(payload) {
  const department = await requireParentDoc(Department, payload?.departmentId, "departmentId");
  let ward = null;
  if (payload?.wardId) {
    ward = await requireParentDoc(Ward, payload.wardId, "wardId");
    if (String(ward.facilityId) !== String(department.facilityId)) {
      throw new AppError("Ward does not belong to the department's facility", 400);
    }
  }
  if (!payload?.roomNumber || !payload?.name || !payload?.roomType) {
    throw new AppError("roomNumber, name, and roomType are required", 400);
  }
  return Room.create({
    ...pickAllowed(payload, [
      "roomNumber",
      "name",
      "roomType",
      "floorNumber",
      "capacity",
      "dailyRateInr",
      "isIsolation",
      "accessibilityFeatures",
      "spatialPosition",
      "status",
      "isActive",
    ]),
    organizationId: department.organizationId,
    hospitalId: department.hospitalId,
    facilityId: department.facilityId,
    branchId: department.branchId || null,
    departmentId: department._id,
    wardId: ward?._id || null,
  });
}

export async function updateRoom(id, payload = {}) {
  const oid = ensureObjectId(id, "roomId");
  const updates = pickAllowed(payload, [
    "roomNumber",
    "name",
    "roomType",
    "floorNumber",
    "capacity",
    "dailyRateInr",
    "isIsolation",
    "accessibilityFeatures",
    "spatialPosition",
    "status",
    "isActive",
  ]);
  const updated = await Room.findByIdAndUpdate(oid, updates, { new: true, runValidators: true });
  if (!updated) throw new AppError("Room not found", 404);
  return updated;
}

export async function listBeds(tenantContext = {}, filter = {}) {
  const base = {};
  if (filter.facilityId) base.facilityId = ensureObjectId(filter.facilityId, "facilityId");
  if (filter.wardId) base.wardId = ensureObjectId(filter.wardId, "wardId");
  if (filter.roomId) base.roomId = ensureObjectId(filter.roomId, "roomId");
  if (filter.occupancyStatus) base.occupancyStatus = String(filter.occupancyStatus);
  const query = applyTenantFilter(base, tenantContext, { strict: false });
  return Bed.find(query).sort({ bedNumber: 1 }).lean();
}

export async function createBed(payload) {
  const room = await requireParentDoc(Room, payload?.roomId, "roomId");
  const wardId = room.wardId || payload?.wardId;
  if (!wardId) {
    throw new AppError("Bed requires a room linked to a ward or an explicit wardId", 400);
  }
  const ward = await requireParentDoc(Ward, wardId, "wardId");
  if (!payload?.bedNumber) {
    throw new AppError("bedNumber is required", 400);
  }
  return Bed.create({
    ...pickAllowed(payload, [
      "bedNumber",
      "bedType",
      "occupancyStatus",
      "hasOxygenSupply",
      "hasTelemetry",
      "spatialOffset",
      "isActive",
    ]),
    organizationId: room.organizationId,
    hospitalId: room.hospitalId,
    facilityId: room.facilityId,
    departmentId: room.departmentId,
    wardId: ward._id,
    roomId: room._id,
  });
}

export async function updateBedStatus(bedId, updates = {}) {
  const oid = ensureObjectId(bedId, "bedId");
  const allowed = pickAllowed(updates, ["occupancyStatus", "lastCleanedAt", "hasOxygenSupply", "hasTelemetry", "isActive"]);
  const updated = await Bed.findByIdAndUpdate(oid, allowed, { new: true, runValidators: true });
  if (!updated) throw new AppError("Bed not found", 404);
  return updated;
}

export async function getHospitalTree(hospitalId) {
  const oid = ensureObjectId(hospitalId, "hospitalId");
  const hospital = await Hospital.findById(oid).lean();
  if (!hospital) throw new AppError("Hospital not found", 404);

  const [organization, facilities, branches, departments, wards, rooms, beds] = await Promise.all([
    Organization.findById(hospital.organizationId).lean(),
    Facility.find({ hospitalId: oid, isActive: true }).sort({ name: 1 }).lean(),
    Branch.find({ hospitalId: oid, isActive: true }).sort({ isPrimary: -1, name: 1 }).lean(),
    Department.find({ hospitalId: oid, isActive: true }).sort({ floorNumber: 1, name: 1 }).lean(),
    Ward.find({ hospitalId: oid, isActive: true }).sort({ floorNumber: 1, name: 1 }).lean(),
    Room.find({ hospitalId: oid, isActive: true }).sort({ floorNumber: 1, roomNumber: 1 }).lean(),
    Bed.find({ hospitalId: oid, isActive: true }).sort({ bedNumber: 1 }).lean(),
  ]);

  return {
    organization,
    hospital,
    facilities,
    branches,
    departments,
    wards,
    rooms,
    beds,
  };
}

export async function getFacilitySpatialBlueprint(facilityId, { includeOperationalPatientState = false } = {}) {
  const oid = ensureObjectId(facilityId, "facilityId");
  const facility = await Facility.findById(oid).lean();
  if (!facility) throw new AppError("Facility not found", 404);

  const [hospital, departments, wards, rooms, beds, doctorsOnDuty, opdQueueCount, erActiveCount] = await Promise.all([
    Hospital.findById(facility.hospitalId).select("name code hospitalType timezone address").lean(),
    Department.find({ facilityId: oid, isActive: true }).sort({ floorNumber: 1, name: 1 }).lean(),
    Ward.find({ facilityId: oid, isActive: true }).sort({ floorNumber: 1, name: 1 }).lean(),
    Room.find({ facilityId: oid, isActive: true }).sort({ floorNumber: 1, roomNumber: 1 }).lean(),
    Bed.find({ facilityId: oid, isActive: true })
      .select(
        includeOperationalPatientState
          ? "roomId wardId departmentId bedNumber bedType occupancyStatus hasOxygenSupply hasTelemetry spatialOffset"
          : "roomId wardId departmentId bedNumber bedType occupancyStatus hasOxygenSupply spatialOffset",
      )
      .lean(),
    Doctor.find({ facilityId: oid, isActive: true, verificationStatus: "approved" })
      .select("userId specialization departmentId fees")
      .populate("userId", "name")
      .limit(40)
      .lean(),
    includeOperationalPatientState
      ? CheckInQueue.countDocuments({ facilityId: oid, status: { $in: ["waiting", "called", "in_triage", "with_doctor"] } })
      : Promise.resolve(0),
    includeOperationalPatientState
      ? EmergencyVisit.countDocuments({ facilityId: oid, status: { $in: ["registered", "triaged", "under_treatment"] } })
      : Promise.resolve(0),
  ]);

  const occupancySummary = beds.reduce(
    (acc, bed) => {
      acc.totalBeds += 1;
      acc[bed.occupancyStatus] = (acc[bed.occupancyStatus] || 0) + 1;
      return acc;
    },
    { totalBeds: 0, available: 0, occupied: 0, reserved: 0, cleaning: 0, maintenance: 0 },
  );

  return {
    facility,
    hospital,
    departments,
    wards,
    rooms,
    beds,
    doctors: doctorsOnDuty.map((d) => ({
      _id: d._id,
      name: d.userId?.name || "Attending Physician",
      specialization: d.specialization,
      departmentId: d.departmentId,
    })),
    liveQueue: includeOperationalPatientState ? { opdActive: opdQueueCount, emergencyActive: erActiveCount } : null,
    occupancySummary,
  };
}

export async function assignStaffMembership({
  actorId,
  userId,
  hospitalId,
  facilityId = null,
  branchId = null,
  departmentId = null,
  facilityRole,
  additionalPermissions = [],
  isPrimary = false,
}) {
  if (!FACILITY_ROLE_VALUES.includes(facilityRole)) {
    throw new AppError(`Invalid facilityRole: ${facilityRole}`, 400);
  }
  const userOid = ensureObjectId(userId, "userId");
  const hospital = await requireParentDoc(Hospital, hospitalId, "hospitalId");

  const user = await User.findById(userOid);
  if (!user) throw new AppError("Target user not found", 404);

  if (user.role === ROLES.PATIENT) {
    user.role = ROLES.STAFF;
  }

  let validatedFacilityId = null;
  if (facilityId) {
    const facility = await requireParentDoc(Facility, facilityId, "facilityId");
    if (String(facility.hospitalId) !== String(hospital._id)) {
      throw new AppError("Facility does not belong to the specified hospital", 400);
    }
    validatedFacilityId = facility._id;
  }

  if (isPrimary) {
    await StaffMembership.updateMany({ userId: userOid }, { $set: { isPrimary: false } });
    user.organizationId = hospital.organizationId;
    user.hospitalId = hospital._id;
    user.facilityId = validatedFacilityId;
    user.branchId = branchId ? ensureObjectId(branchId, "branchId") : null;
    user.departmentId = departmentId ? ensureObjectId(departmentId, "departmentId") : null;
  }
  await user.save();

  const membership = await StaffMembership.findOneAndUpdate(
    {
      userId: userOid,
      hospitalId: hospital._id,
      facilityId: validatedFacilityId,
      facilityRole,
    },
    {
      $set: {
        organizationId: hospital.organizationId,
        branchId: branchId ? ensureObjectId(branchId, "branchId") : null,
        departmentId: departmentId ? ensureObjectId(departmentId, "departmentId") : null,
        additionalPermissions: Array.isArray(additionalPermissions) ? additionalPermissions : [],
        isPrimary: Boolean(isPrimary),
        status: "active",
        assignedBy: actorId || null,
      },
    },
    { upsert: true, new: true, runValidators: true },
  );

  return {
    membership,
    resolvedPermissions: Array.from(
      new Set([...permissionsForFacilityRole(facilityRole), ...(additionalPermissions || [])]),
    ),
  };
}

export async function listStaffMemberships(tenantContext = {}, filter = {}) {
  const query = {};
  if (filter.userId) query.userId = ensureObjectId(filter.userId, "userId");
  if (filter.hospitalId) query.hospitalId = ensureObjectId(filter.hospitalId, "hospitalId");
  if (filter.facilityId) query.facilityId = ensureObjectId(filter.facilityId, "facilityId");
  if (filter.facilityRole) query.facilityRole = String(filter.facilityRole);
  if (filter.status) query.status = String(filter.status);
  if (!tenantContext.isPlatformSuperAdmin && tenantContext.hospitalId) {
    query.hospitalId = ensureObjectId(tenantContext.hospitalId, "hospitalId");
  }
  return StaffMembership.find(query)
    .populate("userId", "name email role isActive")
    .populate("hospitalId", "name code")
    .populate("facilityId", "name code floorsCount")
    .populate("departmentId", "name code floorNumber")
    .sort({ createdAt: -1 })
    .lean();
}

export async function revokeStaffMembership(membershipId) {
  const oid = ensureObjectId(membershipId, "membershipId");
  const updated = await StaffMembership.findByIdAndUpdate(
    oid,
    { $set: { status: "revoked", isPrimary: false } },
    { new: true },
  );
  if (!updated) throw new AppError("Staff membership not found", 404);
  return updated;
}

export async function getPublicFacilitiesDirectory(filter = {}) {
  const facilityQuery = { isActive: true, status: "active" };
  if (filter.hospitalId && mongoose.Types.ObjectId.isValid(String(filter.hospitalId))) {
    facilityQuery.hospitalId = filter.hospitalId;
  }
  const [hospitals, facilities, departments] = await Promise.all([
    Hospital.find({ isActive: true, status: "active" })
      .select("name code slug hospitalType accreditation address contactPhone emergencyPhone")
      .lean(),
    Facility.find(facilityQuery)
      .select("hospitalId name code facilityType floorsCount address operatingHours spatialLayout")
      .lean(),
    Department.find({ isActive: true })
      .select("facilityId hospitalId name code departmentType floorNumber wing spatialZone")
      .sort({ floorNumber: 1, name: 1 })
      .lean(),
  ]);

  return {
    hospitals,
    facilities,
    departments,
  };
}
