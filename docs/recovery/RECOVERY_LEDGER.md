# MediCore HMS — Recovery Ledger

Tracks the end-to-end recovery, integration, performance hardening, 3D digital-twin build, security hardening, and system-design cleanup directive in strict sequential order: `A → B → C → D → E → F → G → H → Final Verification`.

## Current Status Overview

| Phase | Name | Status | Summary |
| :--- | :--- | :--- | :--- |
| **A** | Truth Audit | **DONE** | Static crawl (`112` JSX pages, `629` backend routes), live headless Chrome crawl (`45+` routes across Public, Admin, Doctor, Patient, Staff), and large-data loadtest baseline on `medicore_loadtest` completed. |
| **B** | UI Structure & Style Repair | **DONE** | Removed `.public-page` `!important` contrast bugs, unified Obsidian + Teal design system, generated 3 WebP hero/section images (`HospitalVisual`), repaired `staff` login redirect & notification routes, completed `src/components/ui/` primitives, verified 0 mobile/desktop overflow & 0 Axe contrast errors on key routes (`docs/recovery/VISUAL_QA_REPORT.md`). |
| **C** | Make Every Button & Form Real | **DONE** | Fixed `HTTP 500` on `/api/clinical-ops/queue`, fixed `useToast().showError` crashes across admin hubs, fixed `axios` `AbortController` + StrictMode `pendingGets` race, implemented server-paged `PatientAppointments` + summary counts & bounded `PatientDoctors`/`PatientDashboard`/`DoctorDashboard`/`PaymentCheckout`, removed duplicate `FinanceHistory.jsx` (`docs/RECOVERY_REPORT.md`), added `/api/clinical-ops/directory/lookup` + full validation/loading/toast error handling across all 5 `/ops/*` workspaces, and verified 10/10 flows in Chrome (`scratch/phase_c_e2e.mjs`, `task-1813`; IPD verified in `task-1786` then marked bed `cleaning`). |
| **D** | Admin Side & Automation | **DONE** | Implemented `backend/services/backgroundJobHandlers.js` (4 default job types), updated `CronRunLog` + `automationCronJobs.runAll({ triggeredBy })` + `financialScheduler.js` (9 live scheduled jobs including `automationSweep` and `lowStockAlertSweep`), built `/api/admin/jobs` & `/admin/jobs` control workspace, added `/api/leads/bulk-status` + bulk selector UI, and added CSV export actions on `AdminDoctors`, `AdminPatients`, `AdminAppointments`. Live scheduler execution (`task-1957` log) & 6/6 Playwright checks (`task-1982`, `scratch/phase_d_e2e.mjs`) passed with zero console/500 errors. |
| **E** | Performance on Large Data | **DONE** | Eliminated N+1 queries in `reconciliationService.js`, reordered `adminDoctorListPipeline.js` (`5640ms -> 55.2ms p95`), parallelized & bounded `commandCenterAggregates` + `operationsAdminController` (`>12s -> 13.3ms p95`), fixed `finance/health` (`>12s -> 7.6ms p95`), added covering compound indexes (`409` indexes synced on `medicore_loadtest` & `medicore_recovery`) + `shortTtlCache.js`, and verified 20/20 endpoints pass `<300ms/<800ms` p95 targets with `docsExamined=20` (`docs/recovery/PERF_REPORT.md`, `task-2131`). |
| **F** | Real MediCore 3D Digital Twin | **DONE** | Added `exteriorSignage`, `corridorNodes`, `corridorEdges` to `Facility.js` and `doorSide`/`doorOffset` to `Room.js`; built `PATCH /api/hospitals/rooms/:id` + live `doctors`/`liveQueue` digital-twin telemetry; created `FacilityLayoutEditor` inside `/admin/facilities`; upgraded procedural 4-wall + doorway rooms, instanced mullions, canvas signage, corridor Dijkstra wayfinding, exploded multi-floor view, Socket.IO live refresh, FPS HUD, and 2D corridor/route SVG fallback (`docs/design/3D_SPATIAL_DESIGN_SPEC.md`). Verified 7/7 live checks in Chrome (`scratch/phase_f_e2e.mjs`, `task-2305`). |
| **G** | Server Security Hardening | **IN PROGRESS** | Fix multi-origin CORS parsing & `ERR_ERL_DOUBLE_COUNT`, restrict `clinicalOpsRoutes` patient scope, generate `docs/security/ROUTE_AUTHZ_MATRIX.md` + automated guard test, verify IDOR/mass-assignment/NoSQL/auth/payment/file HTTP tests, and audit CVEs. |
| **H** | System Design Improvement | NOT STARTED | Enforce `routes -> validators -> controllers -> services -> models`, uniform `/api/v1` + `/api` envelope, OpenAPI spec generation, DB transactions, docs sync. |
| **Final** | Full Live Verification | NOT STARTED | Run backend/frontend tests, lint, production build, full Playwright E2E, axe accessibility, 4-width responsive screenshots, 3D FPS, perf & security suites → `FINAL_REPORT.md`. |

---

## Phase Log

### Phase A — Truth Audit (`DONE`)
- **Evidence Collected:**
  - `scratch/truth_matrix_data.json`: `112` JSX page files crawled statically against `629` backend route handlers.
  - `scratch/live_crawl_audit.json` + `scratch/live_crawl_roles_part2.json`: Live headless Chrome crawl (`1280×800`) against Express backend (`port 5000`) and Vite (`port 5173`) backed by synthetic `medicore_recovery` DB.
  - `scratch/perf_baseline.json` + `scratch/perf_baseline_part2.json`: Timed API p50/p95 latencies against `medicore_loadtest` (`60,423` users, `39,260` appointments, `30,514` invoices, `33,946` payments, `131,383` notifications).
- **Files Created:**
  - `docs/recovery/FUNCTIONAL_TRUTH_MATRIX.md`: Complete route & control audit across all roles with verified statuses and fix plans.
  - `docs/recovery/UI_STRUCTURE_DIFF.md`: Root-cause documentation of CSS `!important` contrast breakage, white-on-white controls, orange/teal token drift, `staff` login redirect failure, and missing public imagery.
  - `docs/recovery/DUMMY_DATA_REGISTER.md`: Register of hardcoded/demo blueprints, disconnected automation cron schedules, and unverified/stub surfaces.
  - `docs/recovery/PERF_BASELINE.md`: Quantitative baseline showing timeouts (`>12s`) and slow list/aggregate endpoints (`p95 > 300ms / 800ms`).
  - `docs/recovery/RECOVERY_LEDGER.md`: This continuity ledger.
- **Confirmed High-Severity Bugs Discovered During Phase A:**
  1. `src/index.css:177-205` overrides `.public-page .text-white` to `#0f172a !important`, producing `1.05:1` black-on-navy text on hero CTA & banner, and overrides `bg-gradient-to-br` and `bg-black/` with `!important`.
  2. Live Chrome measured `1:1` white-on-white / `1.1:1` white-on-slate text on authenticated workspaces (`/admin/patients` Delete, `/admin/user-management` Delete, `/doctor/dashboard` H1 `"Good morning, Dr. Dr."`, `/doctor/earnings` `"Month"` button, `/patient/appointments` `"All"` tab, `/patient/wallet` `"INR 0"` text, Admin Sidebar `<SPAN>1</SPAN>`, Notification/Automation tab buttons).
  3. `src/context/AuthContext.jsx:10-28`: `roleDashboardPath("staff")` lacks a `"staff"` branch and returns `"/login"`, stranding logged-in staff users on `/login`.
  4. `backend/app.js:150-161`: `authLimiter` (`limit: 20 / 15m`) wraps all `/api/auth` routes including `GET /api/auth/me`, causing HTTP `429` lockouts during normal SPA page navigation/refreshes.
  5. `backend/routes/clinicalOpsRoutes.js:34`: Authorizes `ROLES.PATIENT` across all `/api/clinical-ops/*` routes AND `GET /api/clinical-ops/queue` returned `HTTP 500` during `/ops/reception` live load.
  6. `src/pages/admin/AdminIntegrationHub.jsx:36` & `src/pages/admin/AdminProcessOrchestrator.jsx:50`: Destructure `showError` from `useToast()`, which throws `TypeError` because `ToastContext.jsx` only exports `{ success, error, warning, info }`.
  7. `backend/config/env.js` & `backend/app.js:211`: Multi-origin `CORS_ORIGIN` comma-separated values are not split into an array.
  8. `backend/cron/financialScheduler.js`: Never registers `automationCronJobs.runAll()` (the 9 healthcare automation sweeps), leaving scheduled hospital automations dormant unless manually triggered.
  9. `medicore_loadtest` timeouts & slow endpoints: `GET /api/admin/command-center` (`>12s`), `GET /api/admin/finance/health` (`>12s`), `GET /api/admin/doctors` (`p95 5640.7ms`), `GET /api/admin/patients` (`p95 731.3ms`), `GET /api/public/doctors` (`p95 666.9ms`).
- **Exact Next Step:** Execute **Phase B — UI Structure & Style Repair** (repair `src/index.css` & shared UI contrast tokens, fix `AuthContext.roleDashboardPath("staff")`, fix notification routes for doctor/patient, add bespoke optimized public WebP/SVG hero & section imagery, unify layouts across 4 responsive widths, and write `docs/recovery/VISUAL_QA_REPORT.md`).
