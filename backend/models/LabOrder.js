import mongoose from "mongoose";

export const LAB_ORDER_STATUS = Object.freeze({
  ORDERED: "ordered",
  SAMPLE_COLLECTED: "sample_collected",
  PROCESSING: "processing",
  VERIFIED: "verified",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
});

export const LAB_ORDER_TRANSITIONS = Object.freeze({
  [LAB_ORDER_STATUS.ORDERED]: [LAB_ORDER_STATUS.SAMPLE_COLLECTED, LAB_ORDER_STATUS.CANCELLED],
  [LAB_ORDER_STATUS.SAMPLE_COLLECTED]: [LAB_ORDER_STATUS.PROCESSING, LAB_ORDER_STATUS.CANCELLED],
  [LAB_ORDER_STATUS.PROCESSING]: [LAB_ORDER_STATUS.VERIFIED, LAB_ORDER_STATUS.CANCELLED],
  [LAB_ORDER_STATUS.VERIFIED]: [LAB_ORDER_STATUS.COMPLETED],
  [LAB_ORDER_STATUS.COMPLETED]: [],
  [LAB_ORDER_STATUS.CANCELLED]: [],
});

const labOrderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Facility", required: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    orderedByDoctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", default: null },
    orderedByUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", default: null },
    admissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Admission", default: null },
    emergencyVisitId: { type: mongoose.Schema.Types.ObjectId, ref: "EmergencyVisit", default: null },
    tests: {
      type: [
        {
          catalogTestId: { type: mongoose.Schema.Types.ObjectId, ref: "LabTestCatalog", default: null },
          code: { type: String, required: true, trim: true, uppercase: true },
          name: { type: String, required: true, trim: true },
          loincCode: { type: String, trim: true, default: "" },
          priceInr: { type: Number, min: 0, default: 0 },
        },
      ],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: "At least one diagnostic test is required",
      },
    },
    priority: { type: String, enum: ["routine", "urgent", "stat"], default: "routine" },
    clinicalIndication: { type: String, trim: true, maxlength: 1000, default: "" },
    status: {
      type: String,
      enum: Object.values(LAB_ORDER_STATUS),
      default: LAB_ORDER_STATUS.ORDERED,
    },
    sampleBarcode: { type: String, trim: true, uppercase: true, default: "" },
    sampleCollectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    sampleCollectedAt: { type: Date, default: null },
    totalFeeInr: { type: Number, min: 0, default: 0 },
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

labOrderSchema.index({ orderNumber: 1 }, { unique: true });
labOrderSchema.index({ hospitalId: 1, facilityId: 1, status: 1, priority: 1, createdAt: -1 });
labOrderSchema.index({ patientId: 1, createdAt: -1 });

export default mongoose.model("LabOrder", labOrderSchema);
