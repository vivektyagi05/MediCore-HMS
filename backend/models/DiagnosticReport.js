import mongoose from "mongoose";

const diagnosticReportSchema = new mongoose.Schema(
  {
    reportNumber: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    labOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "LabOrder", required: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Facility", required: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    findings: {
      type: [
        {
          parameter: { type: String, required: true, trim: true },
          loincCode: { type: String, trim: true, default: "" },
          value: { type: String, required: true, trim: true },
          unit: { type: String, trim: true, default: "" },
          referenceRange: { type: String, trim: true, default: "" },
          flag: { type: String, enum: ["normal", "low", "high", "critical"], default: "normal" },
        },
      ],
      default: [],
    },
    impression: { type: String, trim: true, maxlength: 3000, default: "" },
    status: { type: String, enum: ["draft", "verified", "amended"], default: "draft" },
    hasCriticalValues: { type: Boolean, default: false },
    preparedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    verifiedAt: { type: Date, default: null },
    storageKey: { type: String, default: "" },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.storageKey;
        delete ret.__v;
        return ret;
      },
    },
  },
);

diagnosticReportSchema.index({ reportNumber: 1 }, { unique: true });
diagnosticReportSchema.index({ labOrderId: 1 }, { unique: true });
diagnosticReportSchema.index({ patientId: 1, verifiedAt: -1 });
diagnosticReportSchema.index({ hospitalId: 1, status: 1, hasCriticalValues: 1 });

export default mongoose.model("DiagnosticReport", diagnosticReportSchema);
