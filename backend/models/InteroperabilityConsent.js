import mongoose from "mongoose";

const interoperabilityConsentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", default: null },
    grantedToOrgName: { type: String, required: true, trim: true, maxlength: 180 },
    grantedToSystemId: { type: String, trim: true, maxlength: 120, default: "" },
    purposeOfUse: {
      type: String,
      enum: ["treatment", "diagnostic_referral", "insurance_claim", "emergency", "abdm_hip_share"],
      default: "treatment",
    },
    resourceTypes: {
      type: [String],
      enum: ["Patient", "Appointment", "Encounter", "Observation", "DiagnosticReport"],
      default: ["Patient", "Encounter", "Observation", "DiagnosticReport"],
    },
    status: {
      type: String,
      enum: ["active", "revoked", "expired"],
      default: "active",
    },
    abdmArtifactId: { type: String, trim: true, maxlength: 120, default: "" },
    validFrom: { type: Date, default: Date.now },
    validUntil: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    grantedByUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    auditTrail: {
      type: [
        {
          action: { type: String, required: true },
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

interoperabilityConsentSchema.index({ patientId: 1, status: 1, validUntil: -1 });
interoperabilityConsentSchema.index({ hospitalId: 1, status: 1 });

export default mongoose.model("InteroperabilityConsent", interoperabilityConsentSchema);
