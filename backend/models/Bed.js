import mongoose from "mongoose";

const bedSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
    },
    facilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Facility",
      required: true,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true,
    },
    wardId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ward",
      required: true,
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
    },
    bedNumber: { type: String, required: true, trim: true, maxlength: 40 },
    bedType: {
      type: String,
      enum: ["standard", "electric_fowler", "icu_ventilator", "pediatric", "isolation", "recovery"],
      default: "standard",
    },
    occupancyStatus: {
      type: String,
      enum: ["available", "occupied", "reserved", "cleaning", "maintenance"],
      default: "available",
    },
    currentAdmissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admission",
      default: null,
    },
    currentPatientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    lastCleanedAt: { type: Date, default: null },
    hasOxygenSupply: { type: Boolean, default: true },
    hasTelemetry: { type: Boolean, default: false },
    spatialOffset: {
      x: { type: Number, default: 0 },
      z: { type: Number, default: 0 },
    },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

bedSchema.index({ facilityId: 1, bedNumber: 1 }, { unique: true });
bedSchema.index({ hospitalId: 1, wardId: 1, occupancyStatus: 1, isActive: 1 });
bedSchema.index({ roomId: 1, occupancyStatus: 1 });

export default mongoose.model("Bed", bedSchema);
