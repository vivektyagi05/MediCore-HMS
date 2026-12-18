import { connectDB, disconnectDB } from "../config/db.js";
import { logger } from "../utils/logger.js";
import { trackRun } from "../utils/cronRunTracker.js";
import { processBackgroundJobBatch } from "../services/backgroundJobQueue.js";
import { registerDefaultJobHandlers } from "../services/backgroundJobHandlers.js";

export const runProcessBackgroundJobs = () => {
  registerDefaultJobHandlers();
  return trackRun("processBackgroundJobs", () => processBackgroundJobBatch({ limit: 50 }));
};

if (process.argv[1]?.endsWith("processBackgroundJobs.js")) {
  connectDB()
    .then(runProcessBackgroundJobs)
    .then((summary) => {
      logger.info("Background job queue run completed", summary);
      return disconnectDB().then(() => process.exit(0));
    })
    .catch((error) => {
      logger.error("Background job queue run failed", { message: error?.message });
      process.exit(1);
    });
}
