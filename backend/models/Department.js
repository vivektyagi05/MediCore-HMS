import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema(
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
    name: { type: String, required: true, trim: true, maxlength: 140 },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    departmentType: {
      type: String,
      enum: [
        "general_medicine",
        "cardiology",
        "neurology",
        "orthopedics",
        "pediatrics",
        "emergency",
        "surgery",
        "laboratory",
        "radiology",
        "pharmacy",
        "outpatient",
        "administration",
      ],
      default: "general_medicine",
    },
    headDoctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      default: null,
    },
    floorNumber: { type: Number, min: -3, max: 30, default: 1 },
    wing: { type: String, trim: true, maxlength: 60, default: "Central Wing" },
    specialtyCode: { type: String, trim: true, maxlength: 60, default: "" },
    spatialZone: {
      x: { type: Number, default: 0 },
      z: { type: Number, default: 0 },
      width: { type: Number, default: 18 },
      depth: { type: Number, default: 14 },
      colorHex: { type: String, trim: true, default: "#0F766E" },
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

departmentSchema.index({ facilityId: 1, code: 1 }, { unique: true });
departmentSchema.index({ hospitalId: 1, floorNumber: 1, isActive: 1 });

export default mongoose.model("Department", departmentSchema);
