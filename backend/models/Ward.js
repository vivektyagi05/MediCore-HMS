import mongoose from "mongoose";

const wardSchema = new mongoose.Schema(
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
    name: { type: String, required: true, trim: true, maxlength: 140 },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    wardType: {
      type: String,
      enum: [
        "general",
        "icu",
        "nicu",
        "picu",
        "ccu",
        "maternity",
        "surgical",
        "isolation",
        "emergency",
        "private",
      ],
      default: "general",
    },
    floorNumber: { type: Number, min: -3, max: 30, default: 2 },
    genderPolicy: {
      type: String,
      enum: ["any", "male", "female", "pediatric"],
      default: "any",
    },
    nurseStationCode: { type: String, trim: true, maxlength: 40, default: "" },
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

wardSchema.index({ facilityId: 1, code: 1 }, { unique: true });
wardSchema.index({ departmentId: 1, wardType: 1, isActive: 1 });

export default mongoose.model("Ward", wardSchema);
