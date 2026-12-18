import appointmentRoutes from "./appointmentRoutes.js";
import aiRoutes from "./aiRoutes.js";
import aiAssistRoutes from "./aiAssistRoutes.js";
import authRoutes from "./authRoutes.js";
import activityAdminRoutes from "./admin/activityAdminRoutes.js";
import overviewAdminRoutes from "./admin/overviewAdminRoutes.js";
import missionControlAdminRoutes from "./admin/missionControlAdminRoutes.js";
import commandCenterAdminRoutes from "./admin/commandCenterAdminRoutes.js";
import platformHealthAdminRoutes from "./admin/platformHealthAdminRoutes.js";
import widgetsAdminRoutes from "./admin/widgetsAdminRoutes.js";
import executiveActionRoutes from "./admin/executiveActionRoutes.js";
import operationsAdminRoutes from "./admin/operationsAdminRoutes.js";
import assignmentAdminRoutes from "./admin/assignmentAdminRoutes.js";
import automationStudioRoutes from "./admin/automationStudioRoutes.js";
import monitoringRoutes from "./admin/monitoringRoutes.js";
import intelligenceRoutes from "./admin/intelligenceRoutes.js";
import processAdminRoutes from "./admin/processAdminRoutes.js";
import processDesignerRoutes from "./admin/processDesignerRoutes.js";
import processAnalyticsRoutes from "./admin/processAnalyticsRoutes.js";
import processGovernanceRoutes from "./admin/processGovernanceRoutes.js";
import integrationHubRoutes from "./admin/integrationHubRoutes.js";
import cmsAdminRoutes from "./admin/cmsAdminRoutes.js";
import exportAdminRoutes from "./admin/exportAdminRoutes.js";
import featureAdminRoutes from "./admin/featureAdminRoutes.js";
import permissionAdminRoutes from "./admin/permissionAdminRoutes.js";
import serviceAdminRoutes from "./admin/serviceAdminRoutes.js";
import doctorAdminRoutes from "./admin/doctorAdminRoutes.js";
import appointmentAdminRoutes from "./admin/appointmentAdminRoutes.js";
import settingsAdminRoutes from "./admin/settingsAdminRoutes.js";
import doctorRoutes from "./doctorRoutes.js";
import doctorWorkflowRoutes from "./doctor/workflowRoutes.js";
import doctorPracticeRoutes from "./doctor/practiceRoutes.js";
import doctorCommandCenterRoutes from "./doctor/commandCenterRoutes.js";
import financeRoutes from "./financeRoutes.js";
import invoiceRoutes from "./invoiceRoutes.js";
import paymentRoutes from "./paymentRoutes.js";
import patientWorkflowRoutes from "./patient/workflowRoutes.js";
import refundRoutes from "./refundRoutes.js";
import realtimeRoutes from "./realtimeRoutes.js";
import walletRoutes from "./walletRoutes.js";
import publicRoutes from "./publicRoutes.js";
import hospitalRoutes from "./hospitalRoutes.js";
import clinicalOpsRoutes from "./clinicalOpsRoutes.js";
import interopRoutes from "./interopRoutes.js";
import userAdminRoutes from "./admin/userAdminRoutes.js";
import patientAdminRoutes from "./admin/patientAdminRoutes.js";
import paymentAdminRoutes from "./admin/paymentAdminRoutes.js";
import refundAdminRoutes from "./admin/refundAdminRoutes.js";
import financeAdminRoutes from "./admin/financeAdminRoutes.js";
import withdrawalAdminRoutes from "./admin/withdrawalAdminRoutes.js";
import jobsAdminRoutes from "./admin/jobsAdminRoutes.js";
import doctorOnboardingRoutes from "./doctor/onboardingRoutes.js";
import adminReviewRoutes from "./adminReviewRoutes.js";
import privacyRoutes from "./privacyRoutes.js";
import leadRoutes from "./leadRoutes.js";
import masterDataRoutes from "./masterDataRoutes.js";
import fileRoutes from "./fileRoutes.js";

/**
 * Single declarative registry of API route mounts (relative to `/api` and `/api/v1`).
 * Used both to mount Express routers and to introspect routes for the AuthZ matrix
 * and OpenAPI document without relying on internal Express path-to-regexp internals.
 */
export const API_ROUTE_MOUNTS = Object.freeze([
  { basePath: "/auth", router: authRoutes, tag: "Auth" },
  { basePath: "/files", router: fileRoutes, tag: "Files" },
  { basePath: "/privacy", router: privacyRoutes, tag: "Privacy" },
  { basePath: "/leads", router: leadRoutes, tag: "Leads" },
  { basePath: "/ai", router: aiRoutes, tag: "AI" },
  { basePath: "/ai/assist", router: aiAssistRoutes, tag: "AI Assist" },
  { basePath: "/doctors", router: doctorRoutes, tag: "Doctors" },
  { basePath: "/public", router: publicRoutes, tag: "Public" },
  { basePath: "/hospitals", router: hospitalRoutes, tag: "Multi-Hospital" },
  { basePath: "/clinical-ops", router: clinicalOpsRoutes, tag: "Clinical Ops" },
  { basePath: "/interop", router: interopRoutes, tag: "Interoperability" },
  { basePath: "/master-data", router: masterDataRoutes, tag: "Master Data" },
  { basePath: "/doctor", router: doctorWorkflowRoutes, tag: "Doctor Workflow" },
  { basePath: "/doctor", router: doctorPracticeRoutes, tag: "Doctor Practice" },
  { basePath: "/doctor", router: doctorCommandCenterRoutes, tag: "Doctor Command" },
  { basePath: "/doctor", router: doctorOnboardingRoutes, tag: "Doctor Onboarding" },
  { basePath: "/appointments", router: appointmentRoutes, tag: "Appointments" },
  { basePath: "/patient", router: patientWorkflowRoutes, tag: "Patient Workflow" },
  { basePath: "/payments", router: paymentRoutes, tag: "Payments" },
  { basePath: "/finance", router: financeRoutes, tag: "Finance" },
  { basePath: "/invoices", router: invoiceRoutes, tag: "Invoices" },
  { basePath: "/wallet", router: walletRoutes, tag: "Wallet" },
  { basePath: "/refunds", router: refundRoutes, tag: "Refunds" },
  { basePath: "/realtime", router: realtimeRoutes, tag: "Realtime" },
  { basePath: "/admin/services", router: serviceAdminRoutes, tag: "Admin Services" },
  { basePath: "/admin/doctors", router: doctorAdminRoutes, tag: "Admin Doctors" },
  { basePath: "/admin/appointments", router: appointmentAdminRoutes, tag: "Admin Appointments" },
  { basePath: "/admin/settings", router: settingsAdminRoutes, tag: "Admin Settings" },
  { basePath: "/admin/permissions", router: permissionAdminRoutes, tag: "Admin Permissions" },
  { basePath: "/admin/cms", router: cmsAdminRoutes, tag: "Admin CMS" },
  { basePath: "/admin/features", router: featureAdminRoutes, tag: "Admin Features" },
  { basePath: "/admin/activity", router: activityAdminRoutes, tag: "Admin Activity" },
  { basePath: "/admin/overview", router: overviewAdminRoutes, tag: "Admin Overview" },
  { basePath: "/admin/mission-control", router: missionControlAdminRoutes, tag: "Admin Mission Control" },
  { basePath: "/admin/command-center", router: commandCenterAdminRoutes, tag: "Admin Command Center" },
  { basePath: "/admin/platform-health", router: platformHealthAdminRoutes, tag: "Admin Platform Health" },
  { basePath: "/admin/widgets", router: widgetsAdminRoutes, tag: "Admin Widgets" },
  { basePath: "/admin/executive-actions", router: executiveActionRoutes, tag: "Admin Executive" },
  { basePath: "/admin/operations", router: operationsAdminRoutes, tag: "Admin Operations" },
  { basePath: "/admin/assignment", router: assignmentAdminRoutes, tag: "Admin Assignment" },
  { basePath: "/admin/automation-studio", router: automationStudioRoutes, tag: "Admin Automation" },
  { basePath: "/admin/monitoring", router: monitoringRoutes, tag: "Admin Monitoring" },
  { basePath: "/admin/intelligence", router: intelligenceRoutes, tag: "Admin Intelligence" },
  { basePath: "/admin/process", router: processAdminRoutes, tag: "Admin Process" },
  { basePath: "/admin/process-designer", router: processDesignerRoutes, tag: "Admin Process Designer" },
  { basePath: "/admin/process-analytics", router: processAnalyticsRoutes, tag: "Admin Process Analytics" },
  { basePath: "/admin/process-governance", router: processGovernanceRoutes, tag: "Admin Process Governance" },
  { basePath: "/admin/integrations", router: integrationHubRoutes, tag: "Admin Integrations" },
  { basePath: "/admin/exports", router: exportAdminRoutes, tag: "Admin Exports" },
  { basePath: "/admin/users", router: userAdminRoutes, tag: "Admin Users" },
  { basePath: "/admin/patients", router: patientAdminRoutes, tag: "Admin Patients" },
  { basePath: "/admin/payments", router: paymentAdminRoutes, tag: "Admin Payments" },
  { basePath: "/admin/refunds", router: refundAdminRoutes, tag: "Admin Refunds" },
  { basePath: "/admin/finance", router: financeAdminRoutes, tag: "Admin Finance" },
  { basePath: "/admin/withdrawals", router: withdrawalAdminRoutes, tag: "Admin Withdrawals" },
  { basePath: "/admin/jobs", router: jobsAdminRoutes, tag: "Admin Jobs" },
  { basePath: "/admin/reviews", router: adminReviewRoutes, tag: "Admin Reviews" },
]);

export const APP_INLINE_ENDPOINTS = Object.freeze([
  { method: "GET", fullPath: "/api/health", authN: "public", roles: [], permissionKey: null, requiresApprovedDoctor: false, tag: "System" },
  { method: "GET", fullPath: "/api/health/ready", authN: "public", roles: [], permissionKey: null, requiresApprovedDoctor: false, tag: "System" },
  { method: "GET", fullPath: "/api/health/metrics", authN: "required", roles: ["super_admin"], permissionKey: null, requiresApprovedDoctor: false, tag: "System" },
  { method: "POST", fullPath: "/api/payments/webhooks/razorpay", authN: "webhook_hmac", roles: [], permissionKey: null, requiresApprovedDoctor: false, tag: "Payments" },
]);
