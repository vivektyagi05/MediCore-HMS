import { asyncHandler } from "../../middleware/asyncHandler.js";
import { FACILITY_PERMISSIONS } from "../../constants/facilityRoles.js";
import {
  assertFacilityPermission,
  assertTenantScopeMatch,
} from "../../services/tenantAccessService.js";
import {
  listOrganizations,
  createOrganization,
  updateOrganization,
  listHospitals,
  createHospital,
  updateHospital,
  listFacilities,
  createFacility,
  updateFacility,
  listBranches,
  createBranch,
  listDepartments,
  createDepartment,
  listWards,
  createWard,
  listRooms,
  createRoom,
  updateRoom,
  listBeds,
  createBed,
  updateBedStatus,
  getHospitalTree,
  getFacilitySpatialBlueprint,
  assignStaffMembership,
  listStaffMemberships,
  revokeStaffMembership,
} from "../../services/hospitalHierarchyService.js";
import Bed from "../../models/Bed.js";
import Room from "../../models/Room.js";
import Hospital from "../../models/Hospital.js";
import Facility from "../../models/Facility.js";

export const getOrganizations = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.VIEW_FACILITY_TREE);
  const data = await listOrganizations(req.query);
  res.status(200).json({ success: true, data });
});

export const postOrganization = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_HOSPITAL);
  const data = await createOrganization(req.body);
  res.status(201).json({ success: true, data, message: "Organization created" });
});

export const patchOrganization = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_HOSPITAL);
  const data = await updateOrganization(req.params.id, req.body);
  res.status(200).json({ success: true, data, message: "Organization updated" });
});

export const getHospitals = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.VIEW_FACILITY_TREE);
  const data = await listHospitals(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postHospital = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_HOSPITAL);
  const data = await createHospital(req.body);
  res.status(201).json({ success: true, data, message: "Hospital created" });
});

export const patchHospital = asyncHandler(async (req, res) => {
  const existing = await Hospital.findById(req.params.id).lean();
  if (existing) assertTenantScopeMatch(existing, req.tenantContext);
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_HOSPITAL, { hospitalId: req.params.id });
  const data = await updateHospital(req.params.id, req.body);
  res.status(200).json({ success: true, data, message: "Hospital updated" });
});

export const getHospitalTreeController = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.VIEW_FACILITY_TREE, {
    hospitalId: req.params.hospitalId,
  });
  const data = await getHospitalTree(req.params.hospitalId);
  assertTenantScopeMatch(data.hospital, req.tenantContext);
  res.status(200).json({ success: true, data });
});

export const getFacilities = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.VIEW_FACILITY_TREE);
  const data = await listFacilities(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postFacility = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_FACILITY, {
    hospitalId: req.body?.hospitalId,
  });
  const data = await createFacility(req.body);
  res.status(201).json({ success: true, data, message: "Facility created" });
});

export const patchFacility = asyncHandler(async (req, res) => {
  const existing = await Facility.findById(req.params.id).lean();
  if (existing) assertTenantScopeMatch(existing, req.tenantContext);
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_FACILITY, {
    hospitalId: existing?.hospitalId,
    facilityId: req.params.id,
  });
  const data = await updateFacility(req.params.id, req.body);
  res.status(200).json({ success: true, data, message: "Facility updated" });
});

export const getFacilityBlueprintController = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.VIEW_FACILITY_TREE, {
    facilityId: req.params.facilityId,
  });
  const data = await getFacilitySpatialBlueprint(req.params.facilityId, {
    includeOperationalPatientState: true,
  });
  assertTenantScopeMatch(data.facility, req.tenantContext);
  res.status(200).json({ success: true, data });
});

export const getBranches = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.VIEW_FACILITY_TREE);
  const data = await listBranches(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postBranch = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_FACILITY, {
    facilityId: req.body?.facilityId,
  });
  const data = await createBranch(req.body);
  res.status(201).json({ success: true, data, message: "Branch created" });
});

export const getDepartments = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.VIEW_FACILITY_TREE);
  const data = await listDepartments(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postDepartment = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_FACILITY, {
    facilityId: req.body?.facilityId,
  });
  const data = await createDepartment(req.body);
  res.status(201).json({ success: true, data, message: "Department created" });
});

export const getWards = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.VIEW_FACILITY_TREE);
  const data = await listWards(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postWard = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_FACILITY);
  const data = await createWard(req.body);
  res.status(201).json({ success: true, data, message: "Ward created" });
});

export const getRooms = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.VIEW_FACILITY_TREE);
  const data = await listRooms(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postRoom = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_FACILITY);
  const data = await createRoom(req.body);
  res.status(201).json({ success: true, data, message: "Room created" });
});

export const patchRoom = asyncHandler(async (req, res) => {
  const existing = await Room.findById(req.params.id).lean();
  if (existing) assertTenantScopeMatch(existing, req.tenantContext);
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_FACILITY, {
    hospitalId: existing?.hospitalId,
    facilityId: existing?.facilityId,
  });
  const data = await updateRoom(req.params.id, req.body);
  res.status(200).json({ success: true, data, message: "Room layout updated" });
});

export const getBeds = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.VIEW_FACILITY_TREE);
  const data = await listBeds(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postBed = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_FACILITY);
  const data = await createBed(req.body);
  res.status(201).json({ success: true, data, message: "Bed created" });
});

export const patchBed = asyncHandler(async (req, res) => {
  const existing = await Bed.findById(req.params.id).lean();
  if (existing) assertTenantScopeMatch(existing, req.tenantContext);
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_ADMISSIONS, {
    hospitalId: existing?.hospitalId,
    facilityId: existing?.facilityId,
  });
  const data = await updateBedStatus(req.params.id, req.body);
  res.status(200).json({ success: true, data, message: "Bed status updated" });
});

export const getStaffMembershipsController = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.VIEW_FACILITY_TREE);
  const data = await listStaffMemberships(req.tenantContext, req.query);
  res.status(200).json({ success: true, data });
});

export const postStaffMembershipController = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_STAFF, {
    hospitalId: req.body?.hospitalId,
    facilityId: req.body?.facilityId,
  });
  const data = await assignStaffMembership({
    actorId: req.user._id,
    ...req.body,
  });
  res.status(201).json({ success: true, data, message: "Staff membership assigned" });
});

export const patchRevokeStaffMembershipController = asyncHandler(async (req, res) => {
  await assertFacilityPermission(req, FACILITY_PERMISSIONS.MANAGE_STAFF);
  const data = await revokeStaffMembership(req.params.id);
  res.status(200).json({ success: true, data, message: "Staff membership revoked" });
});
