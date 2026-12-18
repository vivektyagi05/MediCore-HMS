import mongoose from "mongoose";

const medicalReportSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    familyMemberId: { type: mongoose.Schema.Types.ObjectId, ref: "FamilyMember", index: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", index: true },
    appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", index: true },
    isPinned: { type: Boolean, default: false, index: true },
    severity: { type: String, enum: ["normal", "urgent", "critical"], default: "normal", index: true },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    category: { type: String, required: true, trim: true, maxlength: 80, index: true },
    reportDate: { type: Date, required: true, index: true },
    notes: { type: String, trim: true, default: "", maxlength: 2000 },
    tags: { type: [String], default: [], index: true },
    fileName: { type: String, required: true },
    storageKey: { type: String, default: "" },
    // Legacy filesystem path kept optional for backward compatibility with existing records.
    filePath: { type: String, default: "" },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", default: null },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Facility", default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.filePath;
        delete ret.storageKey;
        delete ret.__v;
        return ret;
      },
    },
  },
);

medicalReportSchema.index({ userId: 1, isPinned: -1, reportDate: -1 });
medicalReportSchema.index({ title: "text", notes: "text", tags: "text", category: "text" });

const MedicalReport = mongoose.model("MedicalReport", medicalReportSchema);

export default MedicalReport;
