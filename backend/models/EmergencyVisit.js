import mongoose from "mongoose";

export const EMERGENCY_STATUS = Object.freeze({
  REGISTERED: "registered",
  TRIAGED: "triaged",
  UNDER_TREATMENT: "under_treatment",
  ADMITTED: "admitted",
  DISCHARGED: "discharged",
  TRANSFERRED: "transferred",
  LEFT_AGAINST_ADVICE: "left_against_advice",
});

export const EMERGENCY_TRANSITIONS = Object.freeze({
  [EMERGENCY_STATUS.REGISTERED]: [EMERGENCY_STATUS.TRIAGED, EMERGENCY_STATUS.UNDER_TREATMENT, EMERGENCY_STATUS.LEFT_AGAINST_ADVICE],
  [EMERGENCY_STATUS.TRIAGED]: [EMERGENCY_STATUS.UNDER_TREATMENT, EMERGENCY_STATUS.ADMITTED, EMERGENCY_STATUS.DISCHARGED, EMERGENCY_STATUS.TRANSFERRED, EMERGENCY_STATUS.LEFT_AGAINST_ADVICE],
  [EMERGENCY_STATUS.UNDER_TREATMENT]: [EMERGENCY_STATUS.ADMITTED, EMERGENCY_STATUS.DISCHARGED, EMERGENCY_STATUS.TRANSFERRED, EMERGENCY_STATUS.LEFT_AGAINST_ADVICE],
  [EMERGENCY_STATUS.ADMITTED]: [],
  [EMERGENCY_STATUS.DISCHARGED]: [],
  [EMERGENCY_STATUS.TRANSFERRED]: [],
  [EMERGENCY_STATUS.LEFT_AGAINST_ADVICE]: [],
});

const emergencyVisitSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Facility", required: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null },
    visitCode: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    walkInPatientName: { type: String, trim: true, maxlength: 160, default: "" },
    ageEstimate: { type: Number, min: 0, max: 130, default: null },
    gender: { type: String, enum: ["male", "female", "other", "unknown"], default: "unknown" },
    contactPhone: { type: String, trim: true, maxlength: 40, default: "" },
    arrivalMode: {
      type: String,
      enum: ["walk_in", "ambulance", "referral", "police"],
      default: "walk_in",
    },
    chiefComplaint: { type: String, required: true, trim: true, maxlength: 1000 },
    acuityLevel: { type: Number, min: 1, max: 5, default: 3 }, // ESI 1 (Resuscitation) -> 5 (Non-urgent)
    vitals: {
      bpSystolic: Number,
      bpDiastolic: Number,
      heartRateBpm: Number,
      respiratoryRate: Number,
      temperatureC: Number,
      spo2Percent: Number,
      painScore: { type: Number, min: 0, max: 10 },
      gcsScore: { type: Number, min: 3, max: 15 },
    },
    triageNotes: { type: String, trim: true, maxlength: 2000, default: "" },
    status: {
      type: String,
      enum: Object.values(EMERGENCY_STATUS),
      default: EMERGENCY_STATUS.REGISTERED,
    },
    assignedDoctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", default: null },
    assignedRoomId: { type: mongoose.Schema.Types.ObjectId, ref: "Room", default: null },
    assignedBedId: { type: mongoose.Schema.Types.ObjectId, ref: "Bed", default: null },
    admissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Admission", default: null },
    triagedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    triagedAt: { type: Date, default: null },
    registeredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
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

emergencyVisitSchema.index({ facilityId: 1, visitCode: 1 }, { unique: true });
emergencyVisitSchema.index({ hospitalId: 1, status: 1, acuityLevel: 1, createdAt: -1 });
emergencyVisitSchema.index({ patientId: 1, createdAt: -1 });

export default mongoose.model("EmergencyVisit", emergencyVisitSchema);
