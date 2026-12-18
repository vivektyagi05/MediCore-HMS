import { requireFeatureEnabled } from "../services/featureToggleService.js";
import { Router } from "express";
import { ROLES } from "../constants/roles.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import {
  cancelWalletRecharge,
  createCoupon,
  getCouponUsage,
  createWalletRechargeOrder,
  getLedger,
  getReconciliationReport,
  getWalletRechargeStatus,
  listWalletRecharges,
  repairIncompletePayments,
  listCoupons,
  listDoctorPayouts,
  retryDuePayments,
  settleDoctorPayout,
  updateCoupon,
  validateCoupon,
  verifyWalletRecharge,
} from "../controllers/financeController.js";

const router = Router();

router.post("/coupons/validate", protect, authorizeRoles(ROLES.PATIENT), validateCoupon);
router.get("/coupons", protect, authorizeRoles(ROLES.SUPER_ADMIN), listCoupons);
router.post("/coupons", protect, authorizeRoles(ROLES.SUPER_ADMIN), createCoupon);
router.get("/coupons/:id/usage", protect, authorizeRoles(ROLES.SUPER_ADMIN), getCouponUsage);
router.patch("/coupons/:id", protect, authorizeRoles(ROLES.SUPER_ADMIN), updateCoupon);

router.get("/ledger", protect, authorizeRoles(ROLES.SUPER_ADMIN, ROLES.PATIENT, ROLES.DOCTOR), getLedger);
router.post("/wallet/recharge/orders", protect, authorizeRoles(ROLES.PATIENT), requireFeatureEnabled("wallet_system", "The wallet system"), createWalletRechargeOrder);
router.post("/wallet/recharge/verify", protect, authorizeRoles(ROLES.PATIENT), verifyWalletRecharge);
router.post("/wallet/recharge/cancel", protect, authorizeRoles(ROLES.PATIENT), cancelWalletRecharge);
router.get("/wallet/recharge/history", protect, authorizeRoles(ROLES.PATIENT), listWalletRecharges);
router.get("/wallet/recharge/:gatewayOrderId/status", protect, authorizeRoles(ROLES.PATIENT), getWalletRechargeStatus);

router.post("/payments/retry-due", protect, authorizeRoles(ROLES.SUPER_ADMIN), retryDuePayments);
router.get("/reconciliation", protect, authorizeRoles(ROLES.SUPER_ADMIN), getReconciliationReport);
router.post("/reconciliation/repair", protect, authorizeRoles(ROLES.SUPER_ADMIN), repairIncompletePayments);

// Doctor payout settlement (admin only)
router.get("/payouts", protect, authorizeRoles(ROLES.SUPER_ADMIN), listDoctorPayouts);
router.patch("/payouts/:id/settle", protect, authorizeRoles(ROLES.SUPER_ADMIN), settleDoctorPayout);

export default router;
