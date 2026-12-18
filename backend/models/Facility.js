import mongoose from "mongoose";

const facilitySchema = new mongoose.Schema(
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
    name: { type: String, required: true, trim: true, maxlength: 180 },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    facilityType: {
      type: String,
      enum: [
        "main_hospital",
        "outpatient_wing",
        "surgical_pavilion",
        "emergency_trauma",
        "diagnostic_center",
        "rehabilitation",
      ],
      default: "main_hospital",
    },
    floorsCount: { type: Number, min: 1, max: 30, default: 4 },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number],
        default: [77.209, 28.6139],
      },
    },
    address: {
      line1: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, default: "" },
      state: { type: String, trim: true, default: "" },
      postalCode: { type: String, trim: true, default: "" },
    },
    spatialLayout: {
      footprintWidth: { type: Number, default: 72 },
      footprintDepth: { type: Number, default: 44 },
      floorHeight: { type: Number, default: 4.2 },
      architecturalStyle: {
        type: String,
        enum: ["pavilion_glass", "clinical_monolith", "atrium_wing"],
        default: "pavilion_glass",
      },
      exteriorSignage: { type: String, trim: true, default: "MEDICORE HMS" },
      corridorNodes: {
        type: [
          {
            id: { type: String, required: true, trim: true },
            floorNumber: { type: Number, required: true },
            label: { type: String, trim: true, default: "" },
            x: { type: Number, required: true },
            z: { type: Number, required: true },
            kind: { type: String, enum: ["corridor", "lift", "atrium", "stair"], default: "corridor" },
          },
        ],
        default: [],
      },
      corridorEdges: {
        type: [
          {
            from: { type: String, required: true, trim: true },
            to: { type: String, required: true, trim: true },
          },
        ],
        default: [],
      },
      floorLabels: {
        type: [
          {
            floorNumber: { type: Number, required: true },
            label: { type: String, trim: true, required: true },
            summary: { type: String, trim: true, default: "" },
          },
        ],
        default: [],
      },
    },
    operatingHours: {
      open24x7: { type: Boolean, default: true },
      weekdayHours: { type: String, trim: true, default: "00:00-23:59" },
    },
    status: {
      type: String,
      enum: ["active", "maintenance", "closed"],
      default: "active",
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

facilitySchema.index({ hospitalId: 1, code: 1 }, { unique: true });
facilitySchema.index({ organizationId: 1, hospitalId: 1, isActive: 1 });
facilitySchema.index({ location: "2dsphere" });

export default mongoose.model("Facility", facilitySchema);
