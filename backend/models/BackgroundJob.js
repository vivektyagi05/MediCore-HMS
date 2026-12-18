import mongoose from "mongoose";

export const JOB_STATUS = Object.freeze({
  PENDING: "pending",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
  DEAD_LETTER: "dead_letter",
});

const backgroundJobSchema = new mongoose.Schema(
  {
    jobType: { type: String, required: true, index: true },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    idempotencyKey: { type: String, default: undefined },
    status: { type: String, enum: Object.values(JOB_STATUS), default: JOB_STATUS.PENDING, index: true },
    priority: { type: Number, default: 10, index: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5, min: 1, max: 20 },
    runAt: { type: Date, default: Date.now, index: true },
    leaseOwner: { type: String, default: null },
    leaseExpiresAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    lastError: { type: String, default: "" },
    result: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

backgroundJobSchema.index({ status: 1, runAt: 1, priority: 1 });
backgroundJobSchema.index({ status: 1, leaseExpiresAt: 1 });
backgroundJobSchema.index(
  { idempotencyKey: 1 },
  { unique: true, name: "uniq_background_job_idempotency_key", partialFilterExpression: { idempotencyKey: { $type: "string" } } },
);

const BackgroundJob = mongoose.model("BackgroundJob", backgroundJobSchema);

export default BackgroundJob;
