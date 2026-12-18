import BackgroundJob, { JOB_STATUS } from "../../models/BackgroundJob.js";
import CronRunLog from "../../models/CronRunLog.js";
import { asyncHandler } from "../../middleware/asyncHandler.js";
import { AppError } from "../../middleware/errorMiddleware.js";
import { writeAdminLog } from "../../utils/adminAudit.js";
import { clampPagination } from "../../utils/paginationValidation.js";
import { enqueueBackgroundJob, processBackgroundJobBatch } from "../../services/backgroundJobQueue.js";
import { ALLOWED_ADMIN_JOB_TYPES, registerDefaultJobHandlers } from "../../services/backgroundJobHandlers.js";
import {
  FINANCIAL_JOBS,
  getSchedulerStatus,
  triggerSchedulerJobByName,
} from "../../cron/financialScheduler.js";

const VALID_JOB_STATUSES = new Set(Object.values(JOB_STATUS));

export const listAdminJobs = asyncHandler(async (req, res) => {
  const { page, pageSize: limit, skip } = clampPagination(req.query.page, req.query.limit, {
    defaultPageSize: 20,
    maxPageSize: 100,
  });
  const filter = {};
  if (req.query.status && VALID_JOB_STATUSES.has(req.query.status)) {
    filter.status = req.query.status;
  }
  if (req.query.jobType) {
    filter.jobType = String(req.query.jobType).trim();
  }

  const [jobs, total, countsAgg, recentCronRuns] = await Promise.all([
    BackgroundJob.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    BackgroundJob.countDocuments(filter),
    BackgroundJob.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    CronRunLog.find().sort({ startedAt: -1 }).limit(30).lean(),
  ]);

  const summary = { pending: 0, processing: 0, completed: 0, failed: 0, dead_letter: 0 };
  for (const row of countsAgg) {
    if (row._id in summary) summary[row._id] = row.count;
  }

  res.status(200).json({
    success: true,
    data: {
      jobs,
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
      summary,
      allowedJobTypes: ALLOWED_ADMIN_JOB_TYPES,
      schedulerStatus: getSchedulerStatus(),
      registeredCrons: FINANCIAL_JOBS.map((j) => ({ name: j.name, everyMs: j.everyMs })),
      recentCronRuns,
    },
    message: "Background jobs and scheduler state fetched",
  });
});

export const enqueueAdminJob = asyncHandler(async (req, res) => {
  const jobType = String(req.body.jobType || "").trim();
  if (!ALLOWED_ADMIN_JOB_TYPES.includes(jobType)) {
    throw new AppError(`Unsupported jobType "${jobType}"`, 400);
  }
  const delaySeconds = Math.min(Math.max(Number(req.body.delaySeconds) || 0, 0), 86400);
  const runAt = new Date(Date.now() + delaySeconds * 1000);
  const payload = req.body.payload && typeof req.body.payload === "object" ? req.body.payload : {};

  registerDefaultJobHandlers();
  const { job, deduplicated } = await enqueueBackgroundJob({
    jobType,
    payload,
    idempotencyKey: req.body.idempotencyKey ? String(req.body.idempotencyKey) : undefined,
    runAt,
    priority: Number(req.body.priority) || 10,
  });

  await writeAdminLog({
    req,
    action: "job.enqueue",
    resourceType: "BackgroundJob",
    resourceId: job._id,
    metadata: { jobType, deduplicated, delaySeconds },
  });

  res.status(deduplicated ? 200 : 201).json({
    success: true,
    data: { job, deduplicated },
    message: deduplicated ? "Matching job already queued" : `Enqueued ${jobType} job`,
  });
});

export const processAdminJobsNow = asyncHandler(async (req, res) => {
  registerDefaultJobHandlers();
  const summary = await processBackgroundJobBatch({ limit: 50 });

  await writeAdminLog({
    req,
    action: "job.process_batch",
    resourceType: "BackgroundJob",
    metadata: summary,
  });

  res.status(200).json({
    success: true,
    data: summary,
    message: `Processed ${summary.processed} background job(s)`,
  });
});

export const triggerAdminCronJob = asyncHandler(async (req, res) => {
  const jobName = String(req.body.jobName || "").trim();
  const outcome = await triggerSchedulerJobByName(jobName);
  if (!outcome) {
    throw new AppError(`Unknown scheduled job "${jobName}"`, 400);
  }

  await writeAdminLog({
    req,
    action: "cron.trigger",
    resourceType: "CronRunLog",
    metadata: { jobName, lastOk: outcome.lastOk, lastSkipped: outcome.lastSkipped || null },
  });

  res.status(200).json({
    success: true,
    data: outcome,
    message: `Executed scheduled job ${jobName}`,
  });
});

export const retryAdminJob = asyncHandler(async (req, res) => {
  const job = await BackgroundJob.findById(req.params.id);
  if (!job) throw new AppError("Background job not found", 404);
  if (job.status === JOB_STATUS.PROCESSING) {
    throw new AppError("Cannot retry a job currently holding an active lease", 409);
  }

  job.status = JOB_STATUS.PENDING;
  job.runAt = new Date();
  job.lastError = "";
  if (job.attempts >= job.maxAttempts) {
    job.maxAttempts = job.attempts + 2;
  }
  await job.save();

  await writeAdminLog({
    req,
    action: "job.retry",
    resourceType: "BackgroundJob",
    resourceId: job._id,
    metadata: { jobType: job.jobType },
  });

  res.status(200).json({
    success: true,
    data: job,
    message: "Background job reset to pending",
  });
});

export const cancelAdminJob = asyncHandler(async (req, res) => {
  const job = await BackgroundJob.findById(req.params.id);
  if (!job) throw new AppError("Background job not found", 404);
  if (![JOB_STATUS.PENDING, JOB_STATUS.FAILED].includes(job.status)) {
    throw new AppError(`Only pending or failed jobs can be cancelled (current: ${job.status})`, 409);
  }

  job.status = JOB_STATUS.DEAD_LETTER;
  job.lastError = "Cancelled by administrator";
  job.leaseOwner = null;
  job.leaseExpiresAt = null;
  await job.save();

  await writeAdminLog({
    req,
    action: "job.cancel",
    resourceType: "BackgroundJob",
    resourceId: job._id,
    metadata: { jobType: job.jobType },
  });

  res.status(200).json({
    success: true,
    data: job,
    message: "Background job cancelled",
  });
});
