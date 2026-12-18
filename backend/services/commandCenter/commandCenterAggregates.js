// ─────────────────────────────────────────────────────────────────────────
// PHASE UI-9 — Executive Admin Command Center.
//
// AUDIT FIRST (see CHANGELOG-PHASE-UI-9-EXECUTIVE-COMMAND-CENTER.md for the
// full write-up). Before writing this file, the entire existing admin
// command ecosystem was read: missionControlAdminController.js (A5.1 —
// buildExecutiveDashboardData/buildMissionControlData/buildSmartAlerts),
// platformHealthAdminController.js (A5.2 — buildOperationalHealth/
// buildInfrastructureStatus), widgetsAdminController.js (A5.2 — 14-widget
// registry), executiveActionController.js (A5.1 — buildActionCenterData/
// buildExecutiveTimeline), operationsAdminController.js (A6.1/A6.2.1 — the
// real per-item Unified Operations Queue), assignmentAdminController.js
// (A6.2.2 — detectConflicts), monitoringController.js (A6.2.4 — flow/cron
// health), financeAggregates.js (UI-7), reviewAdminAggregates.js (UI-8),
// governanceAggregates.js (A6.3.5).
//
// SOURCE-OF-TRUTH RULE: this file computes NOTHING that already has a real
// builder elsewhere. Every section below is a direct call into an existing
// aggregate function. No revenue, appointment, alert, health-score, flow,
// conflict, or compliance number is re-derived. The only genuinely new
// composition here is:
//   1. grouping the existing review attention items by doctor (nothing
//      currently answers "which doctors need reputation attention" across
//      the whole platform — every existing review aggregate is per-review
//      or per-doctor-on-request, never platform-wide-grouped-by-doctor);
//   2. assembling a single top-level "needs attention" feed by taking the
//      existing Unified Operations Queue's already-computed items/counts
//      and slicing them for the command center card (no new query, no new
//      severity/priority logic — computeSla/TYPE_META/PRIORITY_ORDER all
//      stay exactly where they are in the workflow module);
//   3. a resilience wrapper (Promise.allSettled) so one failing section
//      never breaks the rest of the response — this is the Section 13
//      "error handling is a product feature" requirement, and does not
//      exist as a cross-cutting concern anywhere else in this codebase.
// ─────────────────────────────────────────────────────────────────────────
import Review from "../../models/Review.js";
import Doctor from "../../models/Doctor.js";
import User from "../../models/User.js";
import Service from "../../models/Service.js";
import CMSPage from "../../models/CMSPage.js";
import { buildExecutiveDashboardData, buildSmartAlerts } from "../../controllers/admin/missionControlAdminController.js";
import { buildExecutiveTimeline } from "../../controllers/admin/executiveActionController.js";
import { _internal as operationsInternal } from "../../controllers/admin/operationsAdminController.js";
import { detectConflicts } from "../../workflow/assignment/assignmentEngine.js";
import { buildFlowHealthRanking, buildCronHealthRanking, buildLiveCounters } from "../../monitoring/monitoringAggregates.js";
import { buildFinanceOverview, buildFinancialHealth, buildFinanceAttentionQueue } from "../finance/financeAggregates.js";
import { buildDoctorAttentionPipeline, buildReviewSummaryFromTotals, buildReviewSummaryPipeline } from "../reviewAdminAggregates.js";
import { buildGovernanceOverview } from "../../process-governance/governanceAggregates.js";
import { cached } from "../../utils/shortTtlCache.js";

const { buildUnifiedQueue } = operationsInternal;

// ── Section wrappers: never throw, always return { available, ...data } ──
// Section 13 (Error Handling): if one data source fails, the rest of the
// command center must keep working. Every section below is isolated so a
// thrown error in one aggregate cannot take down the others.
async function safeSection(loader) {
  try {
    const data = await loader();
    return { available: true, error: null, ...data };
  } catch (error) {
    return { available: false, error: error.message || "Data unavailable", data: null };
  }
}

// ── 3. Needs Attention ──────────────────────────────────────────────────
// Composes the real, per-item Unified Operations Queue (A6.1/A6.2.1) —
// exactly the "one real actionable queue" that operationsAdminController.js
// already built to replace the old duplicated aggregate queues. No new
// alert engine. Also surfaces buildSmartAlerts' own database-connectivity
// alert (the one alert type the operations queue itself cannot represent,
// since it isn't a per-item source document).
async function buildNeedsAttention() {
  const [queue, smartAlerts] = await Promise.all([buildUnifiedQueue({ status: "open" }), buildSmartAlerts()]);
  const dbAlert = smartAlerts.alerts.find((a) => a.key === "database-warning") || null;

  return {
    items: queue.items.slice(0, 20).map((item) => ({
      id: item.id,
      type: item.type,
      typeLabel: item.typeLabel,
      priority: item.priority,
      severity: item.severity,
      reason: item.reason,
      businessImpact: item.businessImpact,
      recommendedAction: item.recommendedAction,
      owner: item.assignedTo?.name || null,
      createdAt: item.createdAt,
      sla: item.sla,
      resolutionRoute: item.resolutionRoute,
      resolutionLabel: item.resolutionLabel,
    })),
    counts: queue.counts,
    systemAlert: dbAlert,
  };
}

// ── 8. Workflow / Automation Health Helpers ───────────────────────────────
// Conflict, flow-health, cron-health and live counters are fetched in parallel
// inside getCommandCenterData above and merged with queueCounts.

// ── 7. Reputation ────────────────────────────────────────────────────────
// Reuses UI-8's review summary + the deterministic review attention engine
// as-is; the only new work is the doctor grouping documented above.
async function buildReputationSnapshot() {
  // A-03a: two database aggregations (KPI totals + top-10 doctors needing attention) instead of loading every review with
  // a two-level populate. Same rules as buildReviewSummary()/computeReviewAttentionItems(), see reviewAdminAggregates.js.
  const [[totals], doctorsNeedingAttention] = await Promise.all([
    Review.aggregate(buildReviewSummaryPipeline()),
    Review.aggregate(
      buildDoctorAttentionPipeline({ limit: 10, doctorCollection: Doctor.collection.name, userCollection: User.collection.name }),
    ),
  ]);
  const summary = buildReviewSummaryFromTotals(totals);

  return {
    averageRating: summary.averageRating,
    totalReviews: summary.totalReviews,
    negativeCount: summary.negativeCount,
    unrepliedCount: summary.unrepliedCount,
    doctorsNeedingAttention: doctorsNeedingAttention.map((row) => ({ ...row, doctorId: String(row.doctorId) })),
  };
}


async function buildDoctorAndContentSnapshot() {
  const [
    doctorTotal, doctorPending, doctorApproved, doctorRejected, doctorActive, doctorInactive,
    serviceTotal, serviceDraft, serviceReview, servicePublished, serviceArchived,
    articleTotal, articleDraft, articleReview, articlePublished, articleArchived,
  ] = await Promise.all([
    Doctor.countDocuments({}),
    Doctor.countDocuments({ verificationStatus: "pending" }),
    Doctor.countDocuments({ verificationStatus: "approved" }),
    Doctor.countDocuments({ verificationStatus: "rejected" }),
    Doctor.countDocuments({ isActive: true }),
    Doctor.countDocuments({ isActive: false }),
    Service.countDocuments({}),
    Service.countDocuments({ status: "draft" }),
    Service.countDocuments({ status: "review" }),
    Service.countDocuments({ status: "published", visibility: "public", isActive: true }),
    Service.countDocuments({ status: "archived" }),
    CMSPage.countDocuments({ contentType: "article" }),
    CMSPage.countDocuments({ contentType: "article", status: "draft" }),
    CMSPage.countDocuments({ contentType: "article", status: "review" }),
    CMSPage.countDocuments({ contentType: "article", status: "published", visibility: "public", isPublished: true }),
    CMSPage.countDocuments({ contentType: "article", status: "archived" }),
  ]);

  return {
    doctors: { total: doctorTotal, pending: doctorPending, approved: doctorApproved, rejected: doctorRejected, active: doctorActive, inactive: doctorInactive },
    services: { total: serviceTotal, draft: serviceDraft, review: serviceReview, published: servicePublished, archived: serviceArchived },
    articles: { total: articleTotal, draft: articleDraft, review: articleReview, published: articlePublished, archived: articleArchived },
  };
}

// ── Top-level composition ───────────────────────────────────────────────
// permissions: { canViewFinance, canViewOps } — computed by the controller
// from the existing userHasPermission() gate (manage_payments / manage_
// settings, the same keys Finance/Operations/Monitoring/Assignment/
// Governance already require). Section 15 (Security): a section is
// completely omitted — never returned as a fabricated zero — when the
// requesting admin lacks the permission that already gates its own page.
export async function buildCommandCenterData({ canViewFinance, canViewOps }) {
  return cached(`command-center:${Boolean(canViewFinance)}:${Boolean(canViewOps)}`, 15_000, async () => {
    const [
      executiveSection,
      needsAttentionSection,
      activitySection,
      reputationSection,
      contentSection,
      financeSection,
      conflictAndMonitoring,
      governanceSection,
    ] = await Promise.all([
      safeSection(async () => ({ executive: await buildExecutiveDashboardData() })),
      safeSection(async () => ({ needsAttention: await buildNeedsAttention() })),
      safeSection(async () => ({ activity: await buildExecutiveTimeline(20) })),
      safeSection(async () => ({ reputation: await buildReputationSnapshot() })),
      safeSection(async () => ({ content: await buildDoctorAndContentSnapshot() })),
      canViewFinance
        ? safeSection(async () => {
            const [overview, attention] = await Promise.all([buildFinanceOverview(), buildFinanceAttentionQueue({ fastSummary: true })]);
            const health = await buildFinancialHealth(overview, attention.items.length);
            return { finance: { overview, health, attentionCounts: attention.counts } };
          })
        : Promise.resolve({ available: false, error: null, permissionDenied: true }),
      canViewOps
        ? safeSection(async () => {
            const [conflictSummary, flowHealth, cronHealth, liveCounters] = await Promise.all([
              detectConflicts(),
              buildFlowHealthRanking(),
              buildCronHealthRanking(),
              buildLiveCounters(),
            ]);
            return { conflictSummary, flowHealth, cronHealth, liveCounters };
          })
        : Promise.resolve({ available: false, error: null, permissionDenied: true }),
      canViewOps
        ? safeSection(async () => ({ governance: await buildGovernanceOverview() }))
        : Promise.resolve({ available: false, error: null, permissionDenied: true }),
    ]);

    const workflowSection = canViewOps
      ? conflictAndMonitoring.available
        ? (() => {
            const queueCounts = needsAttentionSection.available ? needsAttentionSection.needsAttention.counts : {};
            const conflicts = conflictAndMonitoring.conflictSummary || {};
            const cronHealth = conflictAndMonitoring.cronHealth || {};
            const flowHealth = conflictAndMonitoring.flowHealth || {};
            const liveCounters = conflictAndMonitoring.liveCounters || {};
            return {
              available: true,
              error: null,
              workflow: {
                failedExecutionsToday: liveCounters.failed || 0,
                slaBreaches: queueCounts.overdue || 0,
                atRiskOperations: queueCounts.atRisk || 0,
                assignmentConflicts: conflicts.conflicts?.length || 0,
                totalFlows: flowHealth.totalFlows || 0,
                publishedFlows: flowHealth.publishedFlows || 0,
                topFailingFlows: (flowHealth.topFailing || []).slice(0, 3),
                cronHealthyCount: cronHealth.healthyCount || 0,
                cronTotalCount: cronHealth.totalCount || 0,
              },
            };
          })()
        : conflictAndMonitoring
      : { available: false, error: null, permissionDenied: true };

    return {
      executive: executiveSection.available ? executiveSection.executive : null,
      executiveError: executiveSection.available ? null : executiveSection.error,

      needsAttention: needsAttentionSection.available ? needsAttentionSection.needsAttention : null,
      needsAttentionError: needsAttentionSection.available ? null : needsAttentionSection.error,

      activity: activitySection.available ? activitySection.activity : [],
      activityError: activitySection.available ? null : activitySection.error,

      reputation: reputationSection.available ? reputationSection.reputation : null,
      reputationError: reputationSection.available ? null : reputationSection.error,

      content: contentSection.available ? contentSection.content : null,
      contentError: contentSection.available ? null : contentSection.error,

      finance: financeSection.available ? financeSection.finance : null,
      financeError: financeSection.permissionDenied ? null : financeSection.error,
      financePermissionDenied: Boolean(financeSection.permissionDenied),

      workflow: workflowSection.available ? workflowSection.workflow : null,
      workflowError: workflowSection.permissionDenied ? null : workflowSection.error,
      workflowPermissionDenied: Boolean(workflowSection.permissionDenied),

      governance: governanceSection.available ? governanceSection.governance : null,
      governanceError: governanceSection.permissionDenied ? null : governanceSection.error,
      governancePermissionDenied: Boolean(governanceSection.permissionDenied),

      fetchedAt: new Date().toISOString(),
    };
  });
}
