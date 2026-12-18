import mongoose from "mongoose";

const userSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenFamilyId: { type: String, required: true, index: true },
    refreshTokenHash: { type: String, required: true, index: true },
    previousRefreshTokenHash: { type: String, default: null, index: true },
    securityVersion: { type: Number, default: 0 },
    userAgent: { type: String, default: "", maxlength: 400 },
    ipAddress: { type: String, default: "", maxlength: 100 },
    lastUsedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null, index: true },
    revokedReason: { type: String, default: "" },
  },
  { timestamps: true },
);

userSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
userSessionSchema.index({ userId: 1, revokedAt: 1, expiresAt: -1 });

const UserSession = mongoose.model("UserSession", userSessionSchema);

export default UserSession;
