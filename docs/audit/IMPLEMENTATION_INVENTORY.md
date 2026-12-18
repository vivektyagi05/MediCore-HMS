# MediCore HMS — Implementation Inventory & Phase 00 Audit

**Audit Date:** 2026-12-11
**Scope:** Full static inspection of frontend (`src/`), backend (`backend/`), shared contracts (`shared/`), infrastructure configs, CI/CD, and documentation (`docs/`).

---

## 1. Repository Footprint & Architecture Overview

- **Frontend (`src/`):** React 19, Vite 8, Tailwind CSS v4, React Router 7, Framer Motion, Leaflet, Socket.IO Client, Axios, Vitest + Testing Library.
  - ~110 page components under `src/pages/` (`public/`, `auth/`, `patient/`, `doctor/`, `admin/`, `finance/`, `payment/`, `invoice/`, `chat/`, `ai/`, `dashboard/`).
  - ~32 API client modules under `src/api/`, shared navigation catalog in `src/config/navigation.js`, central router in `src/routes/AppRoutes.jsx`.
- **Backend (`backend/`):** Node.js (>=22.12.0, ESM), Express 5, Mongoose 9, Socket.IO 4, Razorpay, AWS SDK S3, Google GenAI (`@google/genai`), PDFKit, Multer, Helmet, Bcrypt, JWT.
  - Entrypoints: `backend/server.js` (HTTP + Socket.IO + optional scheduler), `backend/worker.js` (dedicated scheduler worker), `backend/app.js` (Express middleware & 52 route mounts).
  - Process topology (`backend/config/productionGuards.js`): `SERVICE_ROLE=web|worker|all`.
  - Financial engine (`backend/payments/`): state machines for Payment, Refund, WalletRecharge, Withdrawal, WalletReservation, Coupon lifecycle, Invoice generation, Razorpay webhooks, and reconciliation cron.
  - Clinical & workflow core: Appointment lifecycle & visit states, `clinicalAccessService.js` (record & chat access policy), Doctor lifecycle & verification, Chat engine, Automation Studio, Process Designer/Governance, AI providers (`geminiProvider`, `templateProvider`, `phiMinimizer`).
- **Environment State at Audit:**
  - `node_modules/` and `backend/node_modules/` are **absent** (`False`).
  - No `.git` operations permitted (no git commands run).

---

## 2. Confirmed Bugs, Technical Debt & Architectural Gaps

### 2.1 Engineering Foundation & Dependencies (Phase 01 Targets)
1. **Uninstalled dependencies:** Both root `node_modules` and `backend/node_modules` are missing.
2. **CI gap:** `.github/workflows/ci.yml` runs backend tests, backend Mongo tests, frontend lint, and frontend build, but **omits `npm run test:frontend`** (21+ Vitest files exist).
3. **Environment template drift:**
   - `backend/.env.example` still lists obsolete `INVOICE_STORAGE_DIR=` (removed from `backend/config/env.js`) and omits ~25 active variables (`SERVICE_ROLE`, `ENABLE_IN_PROCESS_SCHEDULER`, `PAYMENT_GATEWAY_MODE`, `AI_TEXT_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `STORAGE_DRIVER`, `STORAGE_LOCAL_ROOT`, `STORAGE_LOCAL_PERSISTENT`, `STORAGE_S3_*`, `TEST_PAYMENT_GATEWAY_SECRET`, `DOCTOR_WITHDRAWAL_*`, etc.).
   - Root `.env.example` mixes backend-only variables (`PAYMENT_GATEWAY_MODE`, `TEST_PAYMENT_SCENARIO`, `PLATFORM_FEE_PERCENT`, `BREVO_OTP_TEMPLATE_ID`) into the frontend root template.
4. **Stray binary artifacts:** Three Python wheel files (`dnspython-2.8.0-py3-none-any.whl`, `pymongo-4.18.2-*.whl`, `pymongo_inmemory-0.5.0-py3-none-any.whl`) exist in `backend/` with zero references in the codebase.
5. **Subscription billing coupling:** Subscription billing is woven into `Subscription`, `Invoice`, `TransactionLedger`, `WebhookEvent`, `Doctor`, `practiceController`, `financeController`, `aiAssistController`, `financialScheduler`, `webhookHandler`, `doctorInboxAggregates`, `featureToggleService`, `seed.js`, and frontend routes/nav/UI (see Section 4).

### 2.2 Security, Privacy & Clinical Safety (Phase 02 Targets)
1. **Unencrypted/disk-path PHI storage (`MedicalReport`, `Insurance`):**
   - `backend/routes/patient/workflowRoutes.js` uses `multer.diskStorage` (`localCategoryDir`) and stores raw server `filePath` on `MedicalReport` and `Insurance.document`.
   - `patientWorkflowController.js`, `patientAdminController.js`, and `workflowController.js` download/unlink via `fs` / `res.download(report.filePath)`, bypassing `storageService` (breaks `STORAGE_DRIVER=s3` and exposes local path architecture).
   - `cmsAdminController.js` and `practiceController.js` unlink `/uploads/...` via `path.resolve(process.cwd(), ...)` instead of `env.storage.localRoot` / `storageService`, and `app.js` exposes `/uploads/doctor-profile` and `/uploads/cms` via `express.static`.
2. **Signed / authorized file URLs:** Downloads currently rely exclusively on authenticated API endpoints streaming local files; S3/private storage signed or tokenized short-lived URLs and unified secure download streaming via `storageService` are not implemented for `MedicalReport`, `Insurance`, or `ChatAttachment` consistently.
3. **Session lifecycle gaps:** `sessionAuthService.js` validates JWT signature + `isActive` + `securityVersion`, but there is no refresh-token rotation, explicit session revocation (`UserSession` / token jti blocklist), logout endpoint invalidating active session/tokens, or session listing/revocation UI/API.
4. **AI PHI Minimization:** `backend/ai/providers/phiMinimizer.js` drops known identifier keys and tokenizes `name` fields, but explicitly notes it does **not** scrub free-text clinical notes/symptoms (e.g., inline emails, phone numbers, Aadhaar/PAN, MRNs, or URLs embedded in free text) and lacks a formal clinical-data privacy gateway / consent check before external AI transmission.
5. **Threat model missing:** `docs/security/THREAT_MODEL.md` does not exist.
6. **Master data route (`backend/routes/masterDataRoutes.js`):** Publicly exposed without `protect` (expected for public location dropdowns, should be verified for read-only & rate-limit safety).
7. **Admin pagination & query validation:** `AdminPatients`, `AdminAppointments`, `AdminPayments`, `AdminInvoices`, `AdminRefunds` lack interactive pagination controls in UI; some admin query endpoints (reviews, withdrawals, finance cursor filters) need strict ObjectId/type validation parity with `queryObjectId.js`.

### 2.3 Infrastructure & Scalability (Phase 03 Targets)
1. **Single-instance Realtime & Presence:** `backend/socket/socketServer.js` and `backend/socket/presenceManager.js` have no Redis adapter (`@socket.io/redis-adapter`) and store presence snapshots in process memory.
2. **Single-instance Rate Limiting:** `backend/app.js` and `backend/middleware/accountRateLimit.js` use in-memory stores; counters diverge across multiple web replicas.
3. **Background Job Recovery & Backups:** `CronRunLog` provides single-owner locking, but there is no dead-letter / retry queue abstraction for non-financial async tasks, no Redis cache/pub-sub client abstraction with graceful fallback, and no automated MongoDB/storage backup & documented restore runbook/script.
4. **Observability:** Basic `/api/health` and `/api/health/ready` exist, plus `monitoringAggregates.js`, but structured request correlation IDs (`x-request-id`), Prometheus-style metrics/telemetry endpoint, and slow-query/error aggregation hooks need formalization.

### 2.4 Multi-Hospital Architecture (Phase 04 Targets)
- **Completely absent:** No models, routes, or tenant isolation exist for `Organization`, `Hospital`, `Facility`, `Branch`, `Department`, `Ward`, `Room`, `Bed`, `StaffMembership`, or facility-scoped roles (`receptionist`, `lab_technician`, `pharmacist`, `nurse`, `hospital_admin`, etc.).
- Existing `User`, `Doctor`, `Appointment`, `MedicalReport`, `Prescription`, `Invoice`, `Payment`, `Service`, `AdminActivityLog` have no `organizationId` / `hospitalId` / `facilityId` / `branchId` / `departmentId` scoping.

### 2.5 Advanced Clinical Workflows (Phase 05 Targets)
- **Completely absent:**
  - IPD admissions, transfers, bed allocation/release, discharge summaries (`Admission`, `BedAllocation`).
  - Laboratory orders, sample collection tracking, diagnostic results & verified reports (`LabTestCatalog`, `LabOrder`, `DiagnosticReport`).
  - Pharmacy inventory, stock batches/expiry, dispensing linked to `Prescription` (`Medicine`, `InventoryBatch`, `PharmacyDispense`).
  - Emergency registration, triage scoring (ESI/acuity), vitals & nursing care flowsheets (`EmergencyVisit`, `TriageAssessment`, `NursingNote`).
  - Reception check-in / queue / front-desk registration workflow.
  - Note: `Encounter` / `Appointment` linkage needs clean domain bridging without duplicating outpatient appointment logic.

### 2.6 Healthcare Interoperability (Phase 06 Targets)
- **Completely absent:** No HL7 FHIR R4 resource mappers/validators (`Patient`, `Appointment`, `Encounter`, `Observation`, `DiagnosticReport`), no consent-aware exchange envelopes, no ABDM (Ayushman Bharat Digital Mission) boundary adapters/schemas, and no terminology mapping (SNOMED CT / LOINC / ICD-10 subsets).

### 2.7 UX/UI, 3D Spatial Experience & AI Governance (Phases 07–09 Targets)
- **UX/UI (Phase 07):** Existing pages use inconsistent Tailwind utility styling, lack a unified MediCore design-token system, lack dedicated role portals for Reception, Lab, Pharmacy, and Facility Management, and have design/visual polish gaps across public, patient, doctor, and admin portals.
- **3D Spatial Experience (Phase 08):** Three.js / React Three Fiber / Drei are not installed; no 3D campus/building/floor/room digital twin, wayfinding, or 2D fallback exists.
- **AI Intelligence (Phase 09):** `backend/ai/` and `AIDraft`/`AIInsight` models exist, but lack facility-scoped clinical/operational insights, permission-scoped tool calling, structured human-approval gates for all consequential/clinical actions, and an AI safety/evaluation harness.

---

## 3. Duplicate / Overlapping Modules Identified

1. **Appointment/Clinical Helpers:** `backend/controllers/appointmentController.js` vs `appointmentOperationsController.js` vs `services/appointmentLifecycleService.js` — mostly well-factored, though `workflowController.js` (doctor) and `patientWorkflowController.js` both touch `MedicalReport` directly rather than sharing one `medicalReportStorageService`.
2. **Invoice Generation:** `backend/invoices/generateInvoicePDF.js` and `backend/utils/generateInvoice.js` — `utils/generateInvoice.js` wraps PDF generation & storage; needs clean audit when removing subscription invoice templates (`createSubscriptionInvoiceRecord`).
3. **Frontend Auth/Dashboard Layouts:** Multiple admin operational pages (`AdminOperationsCenter`, `AdminOperationsCommandWorkspace`, `AdminMissionControl`, `AdminProcessCommandCenter`, `AdminWorkflowEngine`, `AdminWorkflowIntelligence`) overlap conceptually and should be visually unified under the Phase 07 design system without breaking existing routes.

---

## 4. Subscription Billing Dependency Map (Complete Removal Scope)

Core financial workflows (**Payment, Wallet, WalletRecharge, WalletReservation, RefundRequest, RefundReview, DoctorPayout, Withdrawal, Coupon, Invoice [appointment], TransactionLedger [appointment/wallet/refund/payout/withdrawal]**) MUST be preserved intact.

**68 files referencing `subscription` (excluding `docs/history/`):**

| Layer | Files to Modify or Remove |
|---|---|
| **Backend Models** | Remove `backend/models/Subscription.js`. Remove `subscription` / `subscriptionId` / `subscription_payment` enum values & fields in `backend/models/Invoice.js`, `backend/models/TransactionLedger.js`, `backend/models/CronRunLog.js`, `backend/models/NotificationDelivery.js`, `backend/models/ReminderLog.js`, `backend/models/Doctor.js`, `backend/models/Wallet.js` (if any ref). |
| **Backend Payments & Cron** | Remove `backend/payments/subscriptionService.js`, `backend/payments/subscriptionLifecycle.js`, `backend/cron/subscriptionRenewals.js`, `backend/emails/subscriptionEmail.js`. Remove subscription branches in `backend/payments/webhookHandler.js`, `backend/cron/financialScheduler.js`, `backend/automation/cronJobs.js`. |
| **Backend Controllers & Routes** | Remove subscription endpoints & handlers in `backend/controllers/financeController.js`, `backend/routes/financeRoutes.js`, `backend/controllers/doctor/practiceController.js`, `backend/routes/doctor/practiceRoutes.js`, `backend/controllers/aiAssistController.js`, `backend/routes/aiAssistRoutes.js`, `backend/controllers/admin/featureAdminController.js`, `backend/controllers/paymentController.js`. |
| **Backend Services, AI & Realtime** | Remove subscription logic in `backend/services/invoiceService.js`, `backend/invoices/invoiceTemplates.js`, `backend/utils/generateInvoice.js`, `backend/services/financialEmails.js`, `backend/services/featureToggleService.js`, `backend/services/doctorInboxAggregates.js`, `backend/services/finance/financeAggregates.js`, `backend/realtime/practiceEmitter.js`, `backend/ai/generativeAssistant.js`, `backend/ai/promptLibrary.js`, `backend/ai/providers/templateProvider.js`. |
| **Backend Migrations, Seed & Tests** | Remove `backend/migrations/010_report_unpaid_active_subscriptions.js` & `package.json` script `report:unpaid-subscriptions`; update `backend/migrations/lib/indexInventory.js`, `backend/seed.js`, and all affected tests (`subscriptionRenewal.test.mjs`, `phase01PaymentCore.test.mjs`, `financialConcurrency.mongo.test.mjs`, `cronJobLocking.test.mjs`, `financialScheduler.test.mjs`, `featureToggleEnforcement.test.mjs`, `financialEmails.test.mjs`, `financialSummaryDestructuring.test.mjs`, `financialRulesF005F006F007F003F001.test.mjs`, `doctorInboxAggregates.test.mjs`, `indexInventoryMigration.test.mjs`, `mongooseHookCompatibility.test.mjs`, `workflowNotifications.test.mjs`, `automationCronEntrypoint.test.mjs`, `helpers/phase02Harness.mjs`). |
| **Frontend** | Remove `src/pages/finance/SubscriptionBilling.jsx`, `src/components/subscription/SubscriptionPlans.jsx`; remove `/doctor/billing` route in `src/routes/AppRoutes.jsx`; remove Subscription nav entry in `src/config/navigation.js` and `src/components/practice/PracticeManagementNav.jsx`; remove subscription API methods in `src/api/financeApi.js`, `src/api/practiceApi.js`, `src/api/aiAssistApi.js`; remove subscription UI references in `src/pages/doctor/DoctorPracticeOverview.jsx`, `src/pages/doctor/DoctorSmartInbox.jsx`, `src/pages/admin/AdminInvoices.jsx`, `src/components/admin/InvoiceDetailWorkspace.jsx`, `src/hooks/useFinancialSync.js`, and `src/i18n/locales/{en,hi,hinglish}.js`. |

---

## 5. Frontend Page & Route Inventory (`src/routes/AppRoutes.jsx`)

- **Public (`MainLayout`):** `/`, `/about`, `/contact`, `/doctors`, `/doctors/compare`, `/doctors/:id`, `/services`, `/services/:slug`, `/articles`, `/articles/:slug`, `/privacy-policy`, `/terms`, `/medical-disclaimer`, `/cookie-policy`, `/privacy-preferences`, `/data-rights`.
- **Auth (`MainLayout`):** `/login`, `/register`, `/forgot-password`, `/verify-otp`, `/verify-email`, `/reset-password`.
- **Patient (`PrivateRoute(["patient"])`, `/patient/*`):** `dashboard`, `communication`, `communication/:userId`, `wallet`, `appointments`, `appointments/:id`, `appointments/book`, `payments`, `payments/:appointmentId`, `invoices`, `records`, `family`, `insurance`, `doctors`, `saved-doctors`, `profile`, `journey`, `ai`.
- **Doctor (`PrivateRoute(["doctor"])`, `/doctor/*`):** `onboarding`, `dashboard`, `communication`, `communication/:userId`, `inbox`, `patients`, `patients/:patientId`, `appointments`, `clinical`, `earnings`, `schedule`, `documents`, `analytics`, `billing` *(to remove in Phase 01)*, `reviews`, `reputation`, `business`, `profile-strength`, `practice`, `profile/edit`, `verification`, `practice-settings`.
- **Super Admin (`PrivateRoute(["super_admin"])`, `/admin/*`):** `dashboard`, `mission-control`, `platform-health`, `operations-center`, `operations-command-workspace`, `workflow-engine`, `smart-assignment`, `automation-studio`, `monitoring`, `workflow-intelligence`, `process-orchestrator`, `process-designer`, `process-analytics`, `process-governance`, `process-command-center`, `integration-hub`, `widgets`, `executive-actions`, `doctors`, `patients`, `appointments`, `payments`, `capture-cases`, `refunds`, `withdrawals`, `reviews`, `leads`, `finance`, `finance/ops`, `invoices`, `ai`, `services`, `articles`, `settings`, `user-management`, `access-control`, `feature-management`, `export-center`, `audit`, `notifications`, `analytics`, `cms`.
- **Shared Authenticated:** `/invoices/:invoiceId` (`super_admin`, `patient`), `/chat/:userId` (`super_admin`, `doctor`, `patient`).

---

## 6. Backend Route Mounts (`backend/app.js`)

- Public & Health: `/robots.txt`, `/sitemap.xml`, `/api/health`, `/api/health/ready`, `/api/public`, `/api/master-data`, `/api/leads`
- Auth & Privacy: `/api/auth`, `/api/privacy`
- AI: `/api/ai`, `/api/ai/assist`
- Clinical / Roles: `/api/doctors`, `/api/doctor` (workflow, practice, commandCenter, onboarding), `/api/appointments`, `/api/patient` (workflow)
- Finance (core preserved, subscription endpoints to be removed): `/api/payments` (incl. `/api/payments/webhooks/razorpay`), `/api/finance`, `/api/invoices`, `/api/wallet`, `/api/refunds`
- Realtime: `/api/realtime`
- Admin (`/api/admin/*`, 34 sub-routers under `rejectRepeatedQuery`)

---

## 7. Next Action

Proceed to **Phase 01: Engineering Foundation & Subscription Billing Removal**.
