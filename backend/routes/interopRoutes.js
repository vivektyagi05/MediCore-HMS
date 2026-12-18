import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { ROLES } from "../constants/roles.js";
import {
  getFhirCapabilities,
  getFhirPatientController,
  getFhirAppointmentController,
  getFhirDiagnosticReportController,
  getFhirPatientBundleController,
  postFhirValidateController,
  getConsentsController,
  postConsentController,
  patchRevokeConsentController,
  getAbdmStatusController,
  postAbdmValidateAbhaController,
  postAbdmPrepareCareContextController,
} from "../controllers/interop/interopController.js";

const router = Router();

router.get("/fhir/metadata", getFhirCapabilities);

router.use(protect, authorizeRoles(ROLES.PATIENT, ROLES.DOCTOR, ROLES.STAFF, ROLES.SUPER_ADMIN));

router.get("/fhir/Patient/:patientId", getFhirPatientController);
router.get("/fhir/Appointment/:appointmentId", getFhirAppointmentController);
router.get("/fhir/DiagnosticReport/:reportId", getFhirDiagnosticReportController);
router.get("/fhir/Patient/:patientId/$everything", getFhirPatientBundleController);
router.post("/fhir/$validate", postFhirValidateController);

router.get("/consents", getConsentsController);
router.post("/consents", postConsentController);
router.patch("/consents/:id/revoke", patchRevokeConsentController);

router.get("/abdm/capabilities", getAbdmStatusController);
router.post("/abdm/validate-abha", postAbdmValidateAbhaController);
router.post("/abdm/hip/prepare-care-context", postAbdmPrepareCareContextController);

export default router;
