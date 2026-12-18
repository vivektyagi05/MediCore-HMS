import crypto from "crypto";
import BackgroundJob, { JOB_STATUS } from "../models/BackgroundJob.js";
import { logger } from "../utils/logger.js";

const DEFAULT_LEASE_MS = 120_000;
const BASE_BACKOFF_MS = 15_000;
const MAX_BACKOFF_MS = 30 * 60_000;

const handlers = new Map();

export function registerJobHandler(jobType, fn) {
  handlers.set(jobType, fn);
}

export function computeBackoffMs(attempts) {
  return Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * 2 ** Math.max(0, attempts - 1));
}

export async function enqueueBackgroundJob({
  jobType,
  payload = {},
  idempotencyKey,
  priority = 10,
  runAt = new Date(),
  maxAttempts = 5,
}) {
  if (!jobType) throw new Error("jobType is required");
  try {
    const job = await BackgroundJob.create({
      jobType,
      payload,
      ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey) } : {}),
      priority,
      runAt,
      maxAttempts,
    });
    return { job, deduplicated: false };
  } catch (error) {
    if (error?.code === 11000 && idempotencyKey) {
      const existing = await BackgroundJob.findOne({ idempotencyKey: String(idempotencyKey) }).lean();
      return { job: existing, deduplicated: true };
    }
    throw error;
  }
}

export async function claimNextBackgroundJob({ now = new Date(), leaseMs = DEFAULT_LEASE_MS, owner = crypto.randomUUID() } = {}) {
  const job = await BackgroundJob.findOneAndUpdate(
    {
      $or: [
        { status: JOB_STATUS.PENDING, runAt: { $lte: now } },
        { status: JOB_STATUS.FAILED, runAt: { $lte: now } },
        { status: JOB_STATUS.PROCESSING, leaseExpiresAt: { $lt: now } },
      ],
    },
    {
      $set: {
        status: JOB_STATUS.PROCESSING,
        leaseOwner: owner,
        leaseExpiresAt: new Date(now.getTime() + leaseMs),
      },
      $inc: { attempts: 1 },
    },
    {
      sort: { priority: 1, runAt: 1, createdAt: 1 },
      returnDocument: "after",
    },
  );
  return job ? { job, owner } : null;
}

export async function processBackgroundJobBatch({ limit = 25, now = new Date() } = {}) {
  const summary = { processed: 0, completed: 0, retried: 0, deadLettered: 0, skipped: 0 };

  for (let i = 0; i < limit; i += 1) {
    const claimed = await claimNextBackgroundJob({ now });
    if (!claimed) break;
    summary.processed += 1;
    const { job, owner } = claimed;
    const handler = handlers.get(job.jobType);

    if (!handler) {
      await BackgroundJob.findOneAndUpdate(
        { _id: job._id, leaseOwner: owner, status: JOB_STATUS.PROCESSING },
        {
          $set: {
            status: JOB_STATUS.DEAD_LETTER,
            lastError: `No registered handler for jobType "${job.jobType}"`,
            leaseOwner: null,
            leaseExpiresAt: null,
          },
        },
      );
      summary.deadLettered += 1;
      continue;
    }

    try {
      const result = await handler(job.payload || {}, job);
      const completed = await BackgroundJob.findOneAndUpdate(
        { _id: job._id, leaseOwner: owner, status: JOB_STATUS.PROCESSING },
        {
          $set: {
            status: JOB_STATUS.COMPLETED,
            completedAt: new Date(),
            result: result ?? null,
            lastError: "",
            leaseOwner: null,
            leaseExpiresAt: null,
          },
        },
        { returnDocument: "after" },
      );
      if (completed) summary.completed += 1;
      else summary.skipped += 1;
    } catch (error) {
      const exhausted = job.attempts >= job.maxAttempts;
      const nextStatus = exhausted ? JOB_STATUS.DEAD_LETTER : JOB_STATUS.FAILED;
      const nextRunAt = exhausted ? job.runAt : new Date(Date.now() + computeBackoffMs(job.attempts));
      await BackgroundJob.findOneAndUpdate(
        { _id: job._id, leaseOwner: owner, status: JOB_STATUS.PROCESSING },
        {
          $set: {
            status: nextStatus,
            runAt: nextRunAt,
            lastError: String(error?.message || error).slice(0, 400),
            leaseOwner: null,
            leaseExpiresAt: null,
          },
        },
      );
      if (exhausted) {
        summary.deadLettered += 1;
        logger.error("Background job moved to dead-letter", { jobId: String(job._id), jobType: job.jobType, attempts: job.attempts });
      } else {
        summary.retried += 1;
      }
    }
  }

  return summary;
}
