import mongoose from "mongoose";

const hospitalSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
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
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 80,
    },
    hospitalType: {
      type: String,
      enum: [
        "multispecialty",
        "tertiary",
        "specialty",
        "clinic_network",
        "diagnostic",
        "trauma_center",
      ],
      default: "multispecialty",
    },
    accreditation: { type: String, trim: true, maxlength: 120, default: "" },
    abdmFacilityId: { type: String, trim: true, maxlength: 80, default: "" },
    timezone: { type: String, trim: true, default: "Asia/Kolkata" },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 160,
      default: "",
    },
    contactPhone: { type: String, trim: true, maxlength: 40, default: "" },
    emergencyPhone: { type: String, trim: true, maxlength: 40, default: "" },
    address: {
      line1: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, default: "" },
      state: { type: String, trim: true, default: "" },
      country: { type: String, trim: true, default: "India" },
      postalCode: { type: String, trim: true, default: "" },
    },
    status: {
      type: String,
      enum: ["active", "maintenance", "inactive"],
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

hospitalSchema.index({ organizationId: 1, code: 1 }, { unique: true });
hospitalSchema.index({ slug: 1 }, { unique: true });
hospitalSchema.index({ organizationId: 1, isActive: 1 });

export default mongoose.model("Hospital", hospitalSchema);
