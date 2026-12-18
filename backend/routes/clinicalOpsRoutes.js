import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { ROLES } from "../constants/roles.js";
import {
  getClinicalLookupController,
  getQueueController,
  postCheckInController,
  patchQueueStatusController,
  getEmergencyVisitsController,
  postEmergencyVisitController,
  patchEmergencyTriageController,
  patchEmergencyStatusController,
  getAdmissionsController,
  postAdmitPatientController,
  patchTransferBedController,
  patchDischargeController,
  getNursingRecordsController,
  postNursingRecordController,
  getLabCatalogController,
  postLabCatalogController,
  getLabOrdersController,
  postLabOrderController,
  patchLabOrderStatusController,
  postDiagnosticReportController,
  getDiagnosticReportController,
  getInventoryController,
  postInventoryBatchController,
  getPharmacyDispensesController,
  postPharmacyDispenseController,
} from "../controllers/clinicalOps/clinicalOpsController.js";

const router = Router();

const opsClinicianGuard = authorizeRoles(ROLES.SUPER_ADMIN, ROLES.STAFF, ROLES.DOCTOR);
const opsPatientReadableGuard = authorizeRoles(ROLES.SUPER_ADMIN, ROLES.STAFF, ROLES.DOCTOR, ROLES.PATIENT);

router.use(protect);

// Staff / Clinician Lookup Directory (strictly forbidden for patients)
router.get("/directory/lookup", opsClinicianGuard, getClinicalLookupController);

// Reception Queue (staff / doctor / super_admin only)
router.get("/queue", opsClinicianGuard, getQueueController);
router.post("/queue/check-in", opsClinicianGuard, postCheckInController);
router.patch("/queue/:id/status", opsClinicianGuard, patchQueueStatusController);

// Emergency & Triage (staff / doctor / super_admin only)
router.get("/emergency", opsClinicianGuard, getEmergencyVisitsController);
router.post("/emergency", opsClinicianGuard, postEmergencyVisitController);
router.patch("/emergency/:id/triage", opsClinicianGuard, patchEmergencyTriageController);
router.patch("/emergency/:id/status", opsClinicianGuard, patchEmergencyStatusController);

// IPD Admissions & Bed Transfers (patients may read ONLY their own records)
router.get("/admissions", opsPatientReadableGuard, getAdmissionsController);
router.post("/admissions", opsClinicianGuard, postAdmitPatientController);
router.patch("/admissions/:id/transfer-bed", opsClinicianGuard, patchTransferBedController);
router.patch("/admissions/:id/discharge", opsClinicianGuard, patchDischargeController);

// Nursing Flowsheet (patients may read ONLY their own records)
router.get("/nursing", opsPatientReadableGuard, getNursingRecordsController);
router.post("/nursing", opsClinicianGuard, postNursingRecordController);

// Laboratory & Diagnostic Reports (patients may read catalog & their own orders/reports)
router.get("/lab/catalog", opsPatientReadableGuard, getLabCatalogController);
router.post("/lab/catalog", opsClinicianGuard, postLabCatalogController);
router.get("/lab/orders", opsPatientReadableGuard, getLabOrdersController);
router.post("/lab/orders", opsClinicianGuard, postLabOrderController);
router.patch("/lab/orders/:id/status", opsClinicianGuard, patchLabOrderStatusController);
router.post("/lab/orders/:orderId/report", opsClinicianGuard, postDiagnosticReportController);
router.get("/lab/orders/:orderId/report", opsPatientReadableGuard, getDiagnosticReportController);

// Pharmacy & Inventory (inventory strictly clinical/staff/admin; dispenses patient-scoped read-only)
router.get("/pharmacy/inventory", opsClinicianGuard, getInventoryController);
router.post("/pharmacy/inventory", opsClinicianGuard, postInventoryBatchController);
router.get("/pharmacy/dispenses", opsPatientReadableGuard, getPharmacyDispensesController);
router.post("/pharmacy/dispenses", opsClinicianGuard, postPharmacyDispenseController);

export default router;
