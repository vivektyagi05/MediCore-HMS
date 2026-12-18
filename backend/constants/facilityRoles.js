// Facility-scoped staff roles & permission matrix (Phase 04).
// Kept intentionally separate from global account ROLES (constants/roles.js).

export const FACILITY_ROLES = Object.freeze({
  HOSPITAL_ADMIN: "hospital_admin",
  FACILITY_MANAGER: "facility_manager",
  FRONT_DESK: "front_desk",
  NURSE: "nurse",
  LAB_TECHNICIAN: "lab_technician",
  PHARMACIST: "pharmacist",
  ATTENDING_PHYSICIAN: "attending_physician",
});

export const FACILITY_ROLE_VALUES = Object.freeze(Object.values(FACILITY_ROLES));

export const FACILITY_PERMISSIONS = Object.freeze({
  MANAGE_HOSPITAL: "manage_hospital",
  MANAGE_FACILITY: "manage_facility",
  VIEW_FACILITY_TREE: "view_facility_tree",
  MANAGE_STAFF: "manage_staff",
  MANAGE_BEDS: "manage_beds",
  MANAGE_ADMISSIONS: "manage_admissions",
  MANAGE_RECEPTION: "manage_reception",
  MANAGE_TRIAGE: "manage_triage",
  MANAGE_NURSING: "manage_nursing",
  MANAGE_LAB: "manage_lab",
  VERIFY_LAB_REPORTS: "verify_lab_reports",
  MANAGE_PHARMACY: "manage_pharmacy",
  DISPENSE_MEDICINE: "dispense_medicine",
  VIEW_FACILITY_ANALYTICS: "view_facility_analytics",
});

const P = FACILITY_PERMISSIONS;

export const FACILITY_ROLE_PERMISSION_MAP = Object.freeze({
  [FACILITY_ROLES.HOSPITAL_ADMIN]: Object.values(P),
  [FACILITY_ROLES.FACILITY_MANAGER]: [
    P.MANAGE_FACILITY,
    P.VIEW_FACILITY_TREE,
    P.MANAGE_STAFF,
    P.MANAGE_BEDS,
    P.VIEW_FACILITY_ANALYTICS,
  ],
  [FACILITY_ROLES.FRONT_DESK]: [
    P.VIEW_FACILITY_TREE,
    P.MANAGE_RECEPTION,
    P.MANAGE_BEDS,
    P.MANAGE_ADMISSIONS,
  ],
  [FACILITY_ROLES.NURSE]: [
    P.VIEW_FACILITY_TREE,
    P.MANAGE_NURSING,
    P.MANAGE_TRIAGE,
    P.MANAGE_BEDS,
    P.MANAGE_ADMISSIONS,
  ],
  [FACILITY_ROLES.LAB_TECHNICIAN]: [
    P.VIEW_FACILITY_TREE,
    P.MANAGE_LAB,
    P.VERIFY_LAB_REPORTS,
  ],
  [FACILITY_ROLES.PHARMACIST]: [
    P.VIEW_FACILITY_TREE,
    P.MANAGE_PHARMACY,
    P.DISPENSE_MEDICINE,
  ],
  [FACILITY_ROLES.ATTENDING_PHYSICIAN]: [
    P.VIEW_FACILITY_TREE,
    P.MANAGE_ADMISSIONS,
    P.MANAGE_TRIAGE,
    P.VERIFY_LAB_REPORTS,
    P.VIEW_FACILITY_ANALYTICS,
  ],
});

export function permissionsForFacilityRole(facilityRole) {
  return FACILITY_ROLE_PERMISSION_MAP[facilityRole] || [];
}
