import mongoose from "mongoose";

const medicineInventorySchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Facility", required: true },
    sku: { type: String, required: true, trim: true, uppercase: true, maxlength: 50 },
    genericName: { type: String, required: true, trim: true, maxlength: 180 },
    brandName: { type: String, trim: true, maxlength: 180, default: "" },
    dosageForm: {
      type: String,
      enum: ["tablet", "capsule", "syrup", "injection", "inhaler", "ointment", "drops", "iv_fluid", "other"],
      default: "tablet",
    },
    strength: { type: String, trim: true, maxlength: 60, default: "" },
    batchNumber: { type: String, required: true, trim: true, uppercase: true, maxlength: 60 },
    expiryDate: { type: Date, required: true },
    quantityAvailable: { type: Number, required: true, min: 0 },
    reorderLevel: { type: Number, min: 0, default: 25 },
    unitPriceInr: { type: Number, required: true, min: 0 },
    isControlledSubstance: { type: Boolean, default: false },
    storageCondition: { type: String, trim: true, maxlength: 120, default: "ambient" },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { transform(_doc, ret) { delete ret.__v; return ret; } },
  },
);

medicineInventorySchema.index({ facilityId: 1, sku: 1, batchNumber: 1 }, { unique: true });
medicineInventorySchema.index({ hospitalId: 1, facilityId: 1, genericName: 1, expiryDate: 1 });

export default mongoose.model("MedicineInventory", medicineInventorySchema);
