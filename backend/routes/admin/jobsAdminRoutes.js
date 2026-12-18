import { Router } from "express";
import { protect } from "../../middleware/authMiddleware.js";
import { requireAdmin, requirePermission } from "../../middleware/adminMiddleware.js";
import {
  listAdminJobs,
  enqueueAdminJob,
  processAdminJobsNow,
  triggerAdminCronJob,
  retryAdminJob,
  cancelAdminJob,
} from "../../controllers/admin/jobsAdminController.js";

const router = Router();
router.use(protect, requireAdmin);

router.get("/", listAdminJobs);
router.post("/enqueue", requirePermission("manage_settings"), enqueueAdminJob);
router.post("/process-now", requirePermission("manage_settings"), processAdminJobsNow);
router.post("/trigger-cron", requirePermission("manage_settings"), triggerAdminCronJob);
router.post("/:id/retry", requirePermission("manage_settings"), retryAdminJob);
router.post("/:id/cancel", requirePermission("manage_settings"), cancelAdminJob);

export default router;
