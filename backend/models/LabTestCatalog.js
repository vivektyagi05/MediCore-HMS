import mongoose from "mongoose";

const labTestCatalogSchema = new mongoose.Schema(
  {
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", default: null },
    code: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    category: {
      type: String,
      enum: ["hematology", "biochemistry", "microbiology", "immunology", "pathology", "radiology", "cardiology_diag"],
      required: true,
    },
    sampleType: { type: String, trim: true, maxlength: 80, default: "blood" },
    loincCode: { type: String, trim: true, maxlength: 40, default: "" },
    priceInr: { type: Number, required: true, min: 0 },
    turnaroundMinutes: { type: Number, min: 5, default: 120 },
    referenceRangeText: { type: String, trim: true, maxlength: 400, default: "" },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { transform(_doc, ret) { delete ret.__v; return ret; } },
  },
);

labTestCatalogSchema.index({ hospitalId: 1, code: 1 }, { unique: true });
labTestCatalogSchema.index({ category: 1, isActive: 1 });

export default mongoose.model("LabTestCatalog", labTestCatalogSchema);
