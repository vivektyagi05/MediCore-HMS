import mongoose from "mongoose";

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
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
    legalEntityName: { type: String, trim: true, maxlength: 200, default: "" },
    registrationNumber: { type: String, trim: true, maxlength: 80, default: "" },
    primaryContactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 160,
      default: "",
    },
    primaryContactPhone: { type: String, trim: true, maxlength: 40, default: "" },
    headquartersAddress: { type: String, trim: true, maxlength: 300, default: "" },
    status: {
      type: String,
      enum: ["active", "suspended", "archived"],
      default: "active",
    },
    isActive: { type: Boolean, default: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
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

organizationSchema.index({ code: 1 }, { unique: true });
organizationSchema.index({ slug: 1 }, { unique: true });
organizationSchema.index({ status: 1, isActive: 1 });

export default mongoose.model("Organization", organizationSchema);
