import MedicineInventory from "../models/MedicineInventory.js";
import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import RefundRequest from "../models/RefundRequest.js";
import { ROLES } from "../constants/roles.js";
import { notificationEmitter } from "../realtime/notificationEmitter.js";
import { automationCronJobs } from "../automation/cronJobs.js";
import { registerJobHandler } from "./backgroundJobQueue.js";

export const ALLOWED_ADMIN_JOB_TYPES = Object.freeze([
  "automation.sweep",
  "inventory.low_stock_alert",
  "notification.broadcast",
  "report.export_snapshot",
]);

let registered = false;

export async function runLowStockSweep() {
  const lowStockBatches = await MedicineInventory.find({
    isActive: true,
    $expr: { $lte: ["$quantityAvailable", "$reorderLevel"] },
  })
    .sort({ quantityAvailable: 1 })
    .limit(50)
    .select("sku genericName batchNumber quantityAvailable reorderLevel facilityId")
    .lean();

  if (!lowStockBatches.length) {
    return { lowStockCount: 0, notifiedAdmins: 0 };
  }

  const sampleNames = lowStockBatches
    .slice(0, 5)
    .map((b) => `${b.genericName} (${b.quantityAvailable})`)
    .join(", ");
  const message = `${lowStockBatches.length} medicine batch(es) at or below reorder threshold: ${sampleNames}`;
  const todayPrefix = new Date().toISOString().slice(0, 10);

  const delivered = await notificationEmitter.emitToAdmins({
    type: "inventory_low_stock",
    title: "Low Pharmacy Stock Alert",
    message,
    entityType: "MedicineInventory",
    severity: "warning",
    eventKey: `inventory_low_stock:${todayPrefix}`,
    metadata: { dateKey: todayPrefix, lowStockCount: lowStockBatches.length, action: { to: "/ops/pharmacy" } },
  });

  return {
    lowStockCount: lowStockBatches.length,
    notifiedAdmins: Array.isArray(delivered) ? delivered.length : 0,
    batches: lowStockBatches.slice(0, 10).map((b) => ({
      sku: b.sku,
      genericName: b.genericName,
      quantityAvailable: b.quantityAvailable,
      reorderLevel: b.reorderLevel,
    })),
  };
}

export function registerDefaultJobHandlers() {
  if (registered) return;
  registered = true;

  registerJobHandler("automation.sweep", async () => {
    return automationCronJobs.runAll({ triggeredBy: "scheduler" });
  });

  registerJobHandler("inventory.low_stock_alert", async () => {
    return runLowStockSweep();
  });

  registerJobHandler("notification.broadcast", async (payload = {}, job) => {
    const title = String(payload.title || "Hospital Operations Notice").slice(0, 140);
    const message = String(payload.message || "Scheduled system broadcast").slice(0, 500);
    const targetRole = Object.values(ROLES).includes(payload.targetRole) ? payload.targetRole : ROLES.STAFF;

    const delivered = await notificationEmitter.emitToRole(targetRole, {
      type: "system_broadcast",
      title,
      message,
      entityType: "BackgroundJob",
      entityId: job?._id,
      severity: "info",
      eventKey: `job_broadcast:${job?._id || Date.now()}`,
      metadata: { targetRole },
    });

    return {
      targetRole,
      recipientsNotified: Array.isArray(delivered) ? delivered.length : 0,
    };
  });

  registerJobHandler("report.export_snapshot", async () => {
    const [activeDoctors, activePatients, pendingRefunds, lowStockCount] = await Promise.all([
      Doctor.countDocuments({ isActive: true, verificationStatus: "approved" }),
      User.countDocuments({ role: ROLES.PATIENT, isActive: true }),
      RefundRequest.countDocuments({ status: "pending" }),
      MedicineInventory.countDocuments({
        isActive: true,
        $expr: { $lte: ["$quantityAvailable", "$reorderLevel"] },
      }),
    ]);
    return {
      generatedAt: new Date().toISOString(),
      activeDoctors,
      activePatients,
      pendingRefunds,
      lowStockCount,
    };
  });
}
