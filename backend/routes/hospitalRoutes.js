import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { ROLES } from "../constants/roles.js";
import {
  getOrganizations,
  postOrganization,
  patchOrganization,
  getHospitals,
  postHospital,
  patchHospital,
  getHospitalTreeController,
  getFacilities,
  postFacility,
  patchFacility,
  getFacilityBlueprintController,
  getBranches,
  postBranch,
  getDepartments,
  postDepartment,
  getWards,
  postWard,
  getRooms,
  postRoom,
  patchRoom,
  getBeds,
  postBed,
  patchBed,
  getStaffMembershipsController,
  postStaffMembershipController,
  patchRevokeStaffMembershipController,
} from "../controllers/hospital/hospitalHierarchyController.js";

const router = Router();

router.use(protect, authorizeRoles(ROLES.SUPER_ADMIN, ROLES.STAFF, ROLES.DOCTOR));

router.get("/organizations", getOrganizations);
router.post("/organizations", authorizeRoles(ROLES.SUPER_ADMIN), postOrganization);
router.patch("/organizations/:id", authorizeRoles(ROLES.SUPER_ADMIN), patchOrganization);

router.get("/list", getHospitals);
router.post("/", authorizeRoles(ROLES.SUPER_ADMIN), postHospital);
router.patch("/:id", patchHospital);
router.get("/:hospitalId/tree", getHospitalTreeController);

router.get("/facilities", getFacilities);
router.post("/facilities", postFacility);
router.patch("/facilities/:id", patchFacility);
router.get("/facilities/:facilityId/blueprint", getFacilityBlueprintController);

router.get("/branches", getBranches);
router.post("/branches", postBranch);

router.get("/departments", getDepartments);
router.post("/departments", postDepartment);

router.get("/wards", getWards);
router.post("/wards", postWard);

router.get("/rooms", getRooms);
router.post("/rooms", postRoom);
router.patch("/rooms/:id", patchRoom);

router.get("/beds", getBeds);
router.post("/beds", postBed);
router.patch("/beds/:id", patchBed);

router.get("/staff-memberships", getStaffMembershipsController);
router.post("/staff-memberships", postStaffMembershipController);
router.patch("/staff-memberships/:id/revoke", patchRevokeStaffMembershipController);

export default router;
