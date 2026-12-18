import { requireFeatureEnabled } from "../../services/featureToggleService.js";
import multer from "multer";
import { Router } from "express";
import {
  createFamilyMember,
  createInsurance,
  deactivateFamilyMember,
  deleteInsurance,
  deleteReport,
  downloadInsuranceDocument,
  downloadPatientCertificate,
  downloadPatientPrescription,
  downloadReport,
  exportPatientData,
  getFamilyMemberWorkspace,
  getHealthEcosystemOverview,
  getHealthJourney,
  getHealthProfileOverview,
  getHealthTimeline,
  getInsuranceSignedUrl,
  getInsuranceUtilization,
  getPatientNotifications,
  getProfileCompletion,
  getReportCategories,
  getReportSignedUrl,
  listFamilyMembers,
  listInsurance,
  listPatientCertificates,
  listPatientPrescriptions,
  listReports,
  listReviews,
  listSavedDoctors,
  removeSavedDoctor,
  saveDoctor,
  submitInsuranceClaim,
  updateInsurance,
  updateReport,
  updateSavedDoctor,
  updateFamilyMember,
  updatePatientProfile,
  uploadReport,
  upsertReview,
} from "../../controllers/patient/patientWorkflowController.js";
import { ROLES } from "../../constants/roles.js";
import { protect } from "../../middleware/authMiddleware.js";
import { authorizeRoles } from "../../middleware/roleMiddleware.js";

const fileFilter = (_req, file, cb) => {
  const allowed = ["application/pdf", "image/png", "image/jpeg"];
  cb(null, allowed.includes(file.mimetype));
};

const reportUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter,
});

const insuranceUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter,
});

const router = Router();

router.use(protect, authorizeRoles(ROLES.PATIENT));

router.get("/health-ecosystem/overview", getHealthEcosystemOverview);

router.get("/reports", listReports);
router.get("/reports/categories", getReportCategories);
router.post("/reports", reportUpload.single("report"), uploadReport);
router.patch("/reports/:id", updateReport);
router.delete("/reports/:id", deleteReport);
router.get("/reports/:id/download", downloadReport);
router.post("/reports/:id/signed-url", getReportSignedUrl);

router.get("/prescriptions", listPatientPrescriptions);
router.get("/prescriptions/:id/download", downloadPatientPrescription);

router.get("/certificates", listPatientCertificates);
router.get("/certificates/:id/download", downloadPatientCertificate);

router.get("/family", listFamilyMembers);
router.post("/family", createFamilyMember);
router.put("/family/:id", updateFamilyMember);
router.delete("/family/:id", deactivateFamilyMember);
router.get("/family/:id/workspace", getFamilyMemberWorkspace);

router.get("/insurance", listInsurance);
router.post("/insurance", insuranceUpload.single("document"), createInsurance);
router.patch("/insurance/:id", insuranceUpload.single("document"), updateInsurance);
router.delete("/insurance/:id", deleteInsurance);
router.get("/insurance/:id/download", downloadInsuranceDocument);
router.post("/insurance/:id/signed-url", getInsuranceSignedUrl);
router.post("/insurance/:id/claim", submitInsuranceClaim);
router.get("/insurance/:id/utilization", getInsuranceUtilization);

router.get("/reviews", listReviews);
router.post("/reviews", requireFeatureEnabled("reviews", "Reviews"), upsertReview);

router.get("/saved-doctors", listSavedDoctors);
router.post("/saved-doctors", saveDoctor);
router.patch("/saved-doctors/:doctorId", updateSavedDoctor);
router.delete("/saved-doctors/:doctorId", removeSavedDoctor);

router.get("/profile-completion", getProfileCompletion);
router.put("/profile", updatePatientProfile);
router.get("/health-profile", getHealthProfileOverview);
router.get("/health-journey", getHealthJourney);
router.get("/timeline", getHealthTimeline);
router.get("/notifications", getPatientNotifications);
router.get("/exports", exportPatientData);

export default router;
