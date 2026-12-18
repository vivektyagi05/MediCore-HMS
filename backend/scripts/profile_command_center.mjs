process.env.MONGO_URI = "mongodb://127.0.0.1:27017/medicore_loadtest";
import { performance } from "node:perf_hooks";
const { connectDB, disconnectDB } = await import("../config/db.js");
const { buildExecutiveDashboardData, buildSmartAlerts } = await import("../controllers/admin/missionControlAdminController.js");
const { buildExecutiveTimeline } = await import("../controllers/admin/executiveActionController.js");
const { _internal: ops } = await import("../controllers/admin/operationsAdminController.js");
const { detectConflicts } = await import("../workflow/assignment/assignmentEngine.js");
const { buildFlowHealthRanking, buildCronHealthRanking, buildLiveCounters } = await import("../monitoring/monitoringAggregates.js");
const { buildFinanceOverview, buildFinanceAttentionQueue, buildReconciliation } = await import("../services/finance/financeAggregates.js");
const { buildGovernanceOverview } = await import("../process-governance/governanceAggregates.js");

await connectDB();

async function time(name, fn) {
  const t0 = performance.now();
  try {
    await Promise.race([fn(), new Promise((_, rej) => setTimeout(() => rej(new Error("TIMEOUT>5s")), 5000))]);
    console.log(`${name}: ${Math.round(performance.now() - t0)} ms`);
  } catch (e) {
    console.log(`${name}: FAILED/SLOW (${e.message}) at ${Math.round(performance.now() - t0)} ms`);
  }
}

await time("buildExecutiveDashboardData", () => buildExecutiveDashboardData());
await time("buildSmartAlerts", () => buildSmartAlerts());
await time("buildUnifiedQueue", () => ops.buildUnifiedQueue({ status: "open" }));
await time("buildExecutiveTimeline", () => buildExecutiveTimeline(20));
await time("detectConflicts", () => detectConflicts());
await time("monitoring(flow+cron+live)", () => Promise.all([buildFlowHealthRanking(), buildCronHealthRanking(), buildLiveCounters()]));
await time("buildFinanceOverview", () => buildFinanceOverview());
await time("buildReconciliation(fast)", () => buildReconciliation({ maxBatches: 1, batchSize: 250 }));
await time("buildFinanceAttentionQueue", () => buildFinanceAttentionQueue({ fastSummary: true }));
await time("buildGovernanceOverview", () => buildGovernanceOverview());

await disconnectDB();
