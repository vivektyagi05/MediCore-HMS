import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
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
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      default: null,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true,
    },
    wardId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ward",
      default: null,
    },
    roomNumber: { type: String, required: true, trim: true, maxlength: 40 },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    roomType: {
      type: String,
      enum: [
        "reception",
        "consultation",
        "inpatient_ward",
        "icu_suite",
        "private_suite",
        "operating_room",
        "emergency_bay",
        "triage",
        "laboratory",
        "pharmacy",
        "imaging",
        "waiting_lounge",
        "admin_office",
      ],
      required: true,
    },
    floorNumber: { type: Number, min: -3, max: 30, default: 1 },
    capacity: { type: Number, min: 0, max: 50, default: 1 },
    dailyRateInr: { type: Number, min: 0, default: 0 },
    isIsolation: { type: Boolean, default: false },
    accessibilityFeatures: { type: [String], default: [] },
    spatialPosition: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
      z: { type: Number, default: 0 },
      width: { type: Number, default: 6 },
      depth: { type: Number, default: 5 },
      rotationDeg: { type: Number, default: 0 },
      doorSide: {
        type: String,
        enum: ["north", "south", "east", "west"],
        default: "south",
      },
      doorOffset: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ["operational", "cleaning", "maintenance", "inactive"],
      default: "operational",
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

roomSchema.index({ facilityId: 1, roomNumber: 1 }, { unique: true });
roomSchema.index({ hospitalId: 1, floorNumber: 1, roomType: 1, isActive: 1 });
roomSchema.index({ wardId: 1, isActive: 1 });

export default mongoose.model("Room", roomSchema);
