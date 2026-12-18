import mongoose from "mongoose";

export const QUEUE_STATUS = Object.freeze({
  WAITING: "waiting",
  CALLED: "called",
  IN_TRIAGE: "in_triage",
  WITH_DOCTOR: "with_doctor",
  COMPLETED: "completed",
  NO_SHOW: "no_show",
  CANCELLED: "cancelled",
});

export const QUEUE_TRANSITIONS = Object.freeze({
  [QUEUE_STATUS.WAITING]: [QUEUE_STATUS.CALLED, QUEUE_STATUS.IN_TRIAGE, QUEUE_STATUS.WITH_DOCTOR, QUEUE_STATUS.NO_SHOW, QUEUE_STATUS.CANCELLED],
  [QUEUE_STATUS.CALLED]: [QUEUE_STATUS.IN_TRIAGE, QUEUE_STATUS.WITH_DOCTOR, QUEUE_STATUS.NO_SHOW, QUEUE_STATUS.CANCELLED],
  [QUEUE_STATUS.IN_TRIAGE]: [QUEUE_STATUS.WITH_DOCTOR, QUEUE_STATUS.COMPLETED, QUEUE_STATUS.CANCELLED],
  [QUEUE_STATUS.WITH_DOCTOR]: [QUEUE_STATUS.COMPLETED, QUEUE_STATUS.CANCELLED],
  [QUEUE_STATUS.COMPLETED]: [],
  [QUEUE_STATUS.NO_SHOW]: [QUEUE_STATUS.WAITING],
  [QUEUE_STATUS.CANCELLED]: [],
});

const checkInQueueSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Facility", required: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null },
    appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", default: null },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", default: null },
    queueDate: { type: String, required: true, trim: true }, // YYYY-MM-DD
    tokenNumber: { type: Number, required: true, min: 1 },
    tokenCode: { type: String, required: true, trim: true, maxlength: 30 },
    priorityLevel: { type: String, enum: ["routine", "priority", "urgent"], default: "routine" },
    status: {
      type: String,
      enum: Object.values(QUEUE_STATUS),
      default: QUEUE_STATUS.WAITING,
    },
    deskNote: { type: String, trim: true, maxlength: 500, default: "" },
    checkedInBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    checkedInAt: { type: Date, default: Date.now },
    calledAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    auditTrail: {
      type: [
        {
          fromStatus: String,
          toStatus: { type: String, required: true },
          actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
          reason: { type: String, trim: true, default: "" },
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

checkInQueueSchema.index({ facilityId: 1, queueDate: 1, tokenNumber: 1 }, { unique: true });
checkInQueueSchema.index({ hospitalId: 1, queueDate: 1, status: 1 });
checkInQueueSchema.index({ doctorId: 1, queueDate: 1, status: 1 });

export default mongoose.model("CheckInQueue", checkInQueueSchema);
