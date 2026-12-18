import mongoose from "mongoose";

export const DISPENSE_STATUS = Object.freeze({
  QUEUED: "queued",
  VERIFIED: "verified",
  DISPENSED: "dispensed",
  CANCELLED: "cancelled",
});

const pharmacyDispenseSchema = new mongoose.Schema(
  {
    dispenseNumber: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Facility", required: true },
    prescriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "Prescription", default: null },
    admissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Admission", default: null },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: {
      type: [
        {
          inventoryId: { type: mongoose.Schema.Types.ObjectId, ref: "MedicineInventory", required: true },
          sku: { type: String, required: true, trim: true },
          medicineName: { type: String, required: true, trim: true },
          batchNumber: { type: String, required: true, trim: true },
          quantity: { type: Number, required: true, min: 1 },
          unitPriceInr: { type: Number, required: true, min: 0 },
          lineTotalInr: { type: Number, required: true, min: 0 },
        },
      ],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: "At least one dispensed item is required",
      },
    },
    totalAmountInr: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: Object.values(DISPENSE_STATUS),
      default: DISPENSE_STATUS.DISPENSED,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "billed_to_ipd", "paid"],
      default: "pending",
    },
    dispensedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    dispensedAt: { type: Date, default: Date.now },
    notes: { type: String, trim: true, maxlength: 1000, default: "" },
    auditTrail: {
      type: [
        {
          fromStatus: String,
          toStatus: { type: String, required: true },
          actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
          note: { type: String, trim: true, default: "" },
          at: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { transform(_doc, ret) { delete ret.__v; return ret; } },
  },
);

pharmacyDispenseSchema.index({ dispenseNumber: 1 }, { unique: true });
pharmacyDispenseSchema.index({ hospitalId: 1, facilityId: 1, dispensedAt: -1 });
pharmacyDispenseSchema.index({ patientId: 1, dispensedAt: -1 });
pharmacyDispenseSchema.index({ prescriptionId: 1 });

export default mongoose.model("PharmacyDispense", pharmacyDispenseSchema);
