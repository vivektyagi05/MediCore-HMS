import MedicineInventory from "../../models/MedicineInventory.js";
import PharmacyDispense, { DISPENSE_STATUS } from "../../models/PharmacyDispense.js";
import Facility from "../../models/Facility.js";
import { AppError } from "../../middleware/errorMiddleware.js";
import { applyTenantFilter } from "../../middleware/tenantMiddleware.js";

export async function listMedicineInventory(tenantContext = {}, filter = {}) {
  const base = { isActive: true };
  if (filter.facilityId) base.facilityId = filter.facilityId;
  if (filter.lowStockOnly === "true" || filter.lowStockOnly === true) {
    base.$expr = { $lte: ["$quantityAvailable", "$reorderLevel"] };
  }
  const query = applyTenantFilter(base, tenantContext, { strict: false });
  return MedicineInventory.find(query).sort({ genericName: 1, expiryDate: 1 }).limit(200).lean();
}

export async function upsertMedicineBatch(payload) {
  const facility = await Facility.findById(payload?.facilityId).lean();
  if (!facility) throw new AppError("Facility not found", 404);
  if (!payload?.sku || !payload?.genericName || !payload?.batchNumber || !payload?.expiryDate) {
    throw new AppError("sku, genericName, batchNumber, and expiryDate are required", 400);
  }
  return MedicineInventory.findOneAndUpdate(
    {
      facilityId: facility._id,
      sku: String(payload.sku).trim().toUpperCase(),
      batchNumber: String(payload.batchNumber).trim().toUpperCase(),
    },
    {
      $set: {
        organizationId: facility.organizationId,
        hospitalId: facility.hospitalId,
        facilityId: facility._id,
        genericName: payload.genericName,
        brandName: payload.brandName || "",
        dosageForm: payload.dosageForm || "tablet",
        strength: payload.strength || "",
        expiryDate: new Date(payload.expiryDate),
        quantityAvailable: Number(payload.quantityAvailable ?? 0),
        reorderLevel: Number(payload.reorderLevel ?? 25),
        unitPriceInr: Number(payload.unitPriceInr ?? 0),
        isControlledSubstance: Boolean(payload.isControlledSubstance),
        storageCondition: payload.storageCondition || "ambient",
        isActive: payload.isActive !== false,
      },
    },
    { upsert: true, new: true, runValidators: true },
  );
}

export async function dispenseMedicines({
  actorId,
  facilityId,
  patientId,
  prescriptionId = null,
  admissionId = null,
  items = [],
  paymentStatus = "pending",
  notes = "",
}) {
  const facility = await Facility.findById(facilityId).lean();
  if (!facility) throw new AppError("Facility not found", 404);
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError("At least one medicine item is required to dispense", 400);
  }

  const now = new Date();
  const decremented = [];
  const lineItems = [];

  try {
    for (const reqItem of items) {
      const qty = Math.floor(Number(reqItem.quantity));
      if (!qty || qty <= 0) {
        throw new AppError("Dispense quantity must be a positive integer", 400);
      }

      const updatedBatch = await MedicineInventory.findOneAndUpdate(
        {
          _id: reqItem.inventoryId,
          facilityId: facility._id,
          isActive: true,
          quantityAvailable: { $gte: qty },
          expiryDate: { $gt: now },
        },
        { $inc: { quantityAvailable: -qty } },
        { new: true },
      );

      if (!updatedBatch) {
        throw new AppError(
          `Insufficient unexpired stock for batch ${reqItem.inventoryId} in this facility`,
          409,
        );
      }

      decremented.push({ inventoryId: updatedBatch._id, quantity: qty });
      const lineTotalInr = Number((qty * updatedBatch.unitPriceInr).toFixed(2));
      lineItems.push({
        inventoryId: updatedBatch._id,
        sku: updatedBatch.sku,
        medicineName: `${updatedBatch.genericName}${updatedBatch.strength ? ` (${updatedBatch.strength})` : ""}`,
        batchNumber: updatedBatch.batchNumber,
        quantity: qty,
        unitPriceInr: updatedBatch.unitPriceInr,
        lineTotalInr,
      });
    }

    const totalAmountInr = Number(lineItems.reduce((sum, i) => sum + i.lineTotalInr, 0).toFixed(2));
    const dispenseNumber = `PHM-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    return await PharmacyDispense.create({
      dispenseNumber,
      organizationId: facility.organizationId,
      hospitalId: facility.hospitalId,
      facilityId: facility._id,
      prescriptionId,
      admissionId,
      patientId,
      items: lineItems,
      totalAmountInr,
      status: DISPENSE_STATUS.DISPENSED,
      paymentStatus,
      dispensedBy: actorId,
      dispensedAt: now,
      notes,
      auditTrail: [{ fromStatus: null, toStatus: DISPENSE_STATUS.DISPENSED, actorId, note: `Dispensed ${lineItems.length} item(s)` }],
    });
  } catch (error) {
    // Compensate inventory decrements on failure so stock never drifts
    for (const rollback of decremented) {
      await MedicineInventory.updateOne(
        { _id: rollback.inventoryId },
        { $inc: { quantityAvailable: rollback.quantity } },
      ).catch(() => {});
    }
    throw error;
  }
}

export async function listPharmacyDispenses(tenantContext = {}, filter = {}) {
  const base = {};
  if (filter.facilityId) base.facilityId = filter.facilityId;
  if (filter.patientId) base.patientId = filter.patientId;
  if (filter.prescriptionId) base.prescriptionId = filter.prescriptionId;
  const query = applyTenantFilter(base, tenantContext, { strict: false });
  return PharmacyDispense.find(query)
    .populate("patientId", "name email")
    .populate("dispensedBy", "name role")
    .sort({ dispensedAt: -1 })
    .limit(100)
    .lean();
}
