import mongoose from "mongoose";

export const ADMISSION_STATUS = Object.freeze({
  REQUESTED: "requested",
  ADMITTED: "admitted",
  TRANSFERRED: "transferred",
  DISCHARGE_PENDING: "discharge_pending",
  DISCHARGED: "discharged",
  CANCELLED: "cancelled",
});

export const ADMISSION_TRANSITIONS = Object.freeze({
  [ADMISSION_STATUS.REQUESTED]: [ADMISSION_STATUS.ADMITTED, ADMISSION_STATUS.CANCELLED],
  [ADMISSION_STATUS.ADMITTED]: [ADMISSION_STATUS.TRANSFERRED, ADMISSION_STATUS.DISCHARGE_PENDING, ADMISSION_STATUS.DISCHARGED],
  [ADMISSION_STATUS.TRANSFERRED]: [ADMISSION_STATUS.ADMITTED, ADMISSION_STATUS.DISCHARGE_PENDING, ADMISSION_STATUS.DISCHARGED],
  [ADMISSION_STATUS.DISCHARGE_PENDING]: [ADMISSION_STATUS.DISCHARGED, ADMISSION_STATUS.ADMITTED],
  [ADMISSION_STATUS.DISCHARGED]: [],
  [ADMISSION_STATUS.CANCELLED]: [],
});

const admissionSchema = new mongoose.Schema(
  {
    admissionNumber: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Facility", required: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
    wardId: { type: mongoose.Schema.Types.ObjectId, ref: "Ward", required: true },
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
    bedId: { type: mongoose.Schema.Types.ObjectId, ref: "Bed", required: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    attendingDoctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
    sourceAppointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", default: null },
    sourceEmergencyVisitId: { type: mongoose.Schema.Types.ObjectId, ref: "EmergencyVisit", default: null },
    admissionType: {
      type: String,
      enum: ["planned", "emergency", "transfer"],
      default: "planned",
    },
    status: {
      type: String,
      enum: Object.values(ADMISSION_STATUS),
      default: ADMISSION_STATUS.ADMITTED,
    },
    primaryDiagnosis: { type: String, required: true, trim: true, maxlength: 1000 },
    carePlanSummary: { type: String, trim: true, maxlength: 3000, default: "" },
    dischargeSummary: { type: String, trim: true, maxlength: 4000, default: "" },
    dischargeDisposition: {
      type: String,
      enum: ["", "home", "rehab", "transfer_other_hospital", "lama", "deceased"],
      default: "",
    },
    admittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    admittedAt: { type: Date, default: Date.now },
    dischargedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    dischargedAt: { type: Date, default: null },
    bedHistory: {
      type: [
        {
          wardId: { type: mongoose.Schema.Types.ObjectId, ref: "Ward" },
          roomId: { type: mongoose.Schema.Types.ObjectId, ref: "Room" },
          bedId: { type: mongoose.Schema.Types.ObjectId, ref: "Bed" },
          assignedAt: { type: Date, default: Date.now },
          releasedAt: { type: Date, default: null },
          reason: { type: String, trim: true, default: "" },
        },
      ],
      default: [],
    },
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

admissionSchema.index({ admissionNumber: 1 }, { unique: true });
admissionSchema.index({ hospitalId: 1, facilityId: 1, status: 1, admittedAt: -1 });
admissionSchema.index({ patientId: 1, status: 1, admittedAt: -1 });

export default mongoose.model("Admission", admissionSchema);
