import mongoose from "mongoose";

const insuranceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    familyMemberId: { type: mongoose.Schema.Types.ObjectId, ref: "FamilyMember", index: true },
    provider: { type: String, required: true, trim: true, maxlength: 120 },
    policyNumber: { type: String, required: true, trim: true, maxlength: 120 },
    policyHolder: { type: String, required: true, trim: true, maxlength: 120 },
    validTill: { type: Date, required: true },
    coverageAmount: { type: Number, default: 0, min: 0 },
    claimStatus: {
      type: String,
      enum: ["not_submitted", "submitted", "in_review", "approved", "rejected"],
      default: "not_submitted",
      index: true,
    },
    document: {
      fileName: String,
      storageKey: String,
      filePath: String,
      mimeType: String,
      uploadedAt: Date,
    },
    claimAmount: { type: Number, min: 0 },
    claimNotes: { type: String, trim: true, default: "", maxlength: 1000 },
    claimHistory: {
      type: [
        {
          status: { type: String, required: true },
          note: { type: String, trim: true, default: "" },
          at: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        if (ret.document) {
          delete ret.document.filePath;
          delete ret.document.storageKey;
        }
        delete ret.__v;
        return ret;
      },
    },
  },
);

const Insurance = mongoose.model("Insurance", insuranceSchema);

export default Insurance;
