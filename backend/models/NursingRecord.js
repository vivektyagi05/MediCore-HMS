import mongoose from "mongoose";

const nursingRecordSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Facility", required: true },
    wardId: { type: mongoose.Schema.Types.ObjectId, ref: "Ward", default: null },
    admissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Admission", default: null },
    emergencyVisitId: { type: mongoose.Schema.Types.ObjectId, ref: "EmergencyVisit", default: null },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    nurseUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    entryType: {
      type: String,
      enum: ["vitals", "medication_administration", "intake_output", "shift_handover", "nursing_note", "fall_risk"],
      required: true,
    },
    shiftWindow: { type: String, enum: ["morning", "evening", "night"], default: "morning" },
    vitals: {
      bpSystolic: Number,
      bpDiastolic: Number,
      heartRateBpm: Number,
      respiratoryRate: Number,
      temperatureC: Number,
      spo2Percent: Number,
      bloodGlucoseMgDl: Number,
    },
    medicationGiven: {
      name: { type: String, trim: true, default: "" },
      dose: { type: String, trim: true, default: "" },
      route: { type: String, trim: true, default: "" },
      administeredAt: { type: Date, default: null },
    },
    notes: { type: String, trim: true, maxlength: 3000, default: "" },
    flaggedAbnormal: { type: Boolean, default: false },
    recordedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    toJSON: { transform(_doc, ret) { delete ret.__v; return ret; } },
  },
);

nursingRecordSchema.index({ patientId: 1, recordedAt: -1 });
nursingRecordSchema.index({ admissionId: 1, recordedAt: -1 });
nursingRecordSchema.index({ hospitalId: 1, facilityId: 1, flaggedAbnormal: 1, recordedAt: -1 });

export default mongoose.model("NursingRecord", nursingRecordSchema);
