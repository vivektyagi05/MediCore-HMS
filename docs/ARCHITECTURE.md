# Architecture

> **Status: rewritten from the code in the audited snapshot.** Nothing was executed. Deep dives: [system design](architecture/system-design.md) · [database](architecture/database-design.md) · [auth](architecture/authentication-authorization.md) · [payments](architecture/payments-financial-architecture.md) · [realtime](architecture/realtime-architecture.md) · [scheduler](SCHEDULER-ARCHITECTURE.md) · [AI](AI-ARCHITECTURE.md).

## Overview
MediCore HMS is a React single-page application (Vite) talking to a Node.js/Express API backed by MongoDB (Mongoose), with Socket.IO for realtime events.

```mermaid
flowchart LR
  B[Browser SPA] -->|HTTPS /api, /socket.io| W[web: server.js, SERVICE_ROLE=web]
  B -->|static files| N[nginx or Vercel]
  W --> M[(MongoDB)]
  K[worker: worker.js] --> M
  R[release: scripts/release.mjs] --> M
  W --> P[Razorpay]
  W --> E[Brevo email]
  W --> G[Gemini]
  P -->|webhook| W
```
The release job runs before web/worker on each deploy; the worker runs the in-process scheduler; only web serves HTTP and sockets.

## Repository layout
| Path | Contents |
|---|---|
| `src/` | Frontend: `pages/` (public, patient, doctor, admin, auth, ai, chat, dashboard, finance, invoice, payment), `components/`, `api/`, `context/`, `layout/`, `routes/` (`AppRoutes.jsx`, `PrivateRoute.jsx`), `socket/`, `i18n/` |
| `backend/` | `app.js`, `server.js`, `worker.js`; `routes/`, `controllers/`, `services/`, `models/`, `middleware/`, `payments/`, `socket/`, `cron/`, `automation/`, `ai/`, `migrations/`, `master-data/`, `scripts/`, `tests/` |
| `shared/` | Code shared by frontend and backend |
| `scripts/` | Repository-level scripts (smoke test, validators) |
| `docs/` | Documentation ([index](README.md)) |

## Request path
Page → API client (`src/api/`) → Express route → middleware (auth → role/facility-permission → rate limit → tenant context) → controller → service / `payments/` / `interop/` / `clinicalOps/` → Mongoose model → MongoDB. Global roles: `super_admin`, `staff`, `doctor`, `patient` (plus discipline-scoped `FACILITY_ROLES` in `StaffMembership`).

## Components
- **Authentication:** Bearer JWT with `securityVersion`, `UserSession` refresh rotation & family reuse detection (`/api/auth/refresh`, `/api/auth/logout-all`); see [auth](architecture/authentication-authorization.md).
- **Security & Privacy:** Clinical Privacy Gateway + `scrubFreeTextPHI`, HMAC-signed file downloads (`/api/files/signed/:token`), private `storageService` keys on `MedicalReport`/`Insurance`, `tenantMiddleware`. See [Threat Model](security/THREAT_MODEL.md).
- **Payments:** gateway adapter (`backend/payments/paymentGateway.js`) with Razorpay or in-repo test gateway; webhook handled in `app.js` before JSON parser; core payments, wallet, refunds, payouts, withdrawals, invoices, and `TransactionLedger` intact (subscription billing completely removed in Phase 01); see [payments](architecture/payments-financial-architecture.md).
- **Realtime & Infrastructure:** Socket.IO with `@socket.io/redis-adapter` + Redis presence/rate-limit stores (memory fallback when `REDIS_URL` is unset), durable `BackgroundJob` retry/backoff queue, `/api/health/metrics`, and backup/restore scripts (`docs/deployment/BACKUP_AND_RESTORE.md`).
- **Multi-Hospital & Clinical Ops:** 8-level Org → Hospital → Facility → Branch → Dept → Ward → Room → Bed tree + Reception, Emergency Triage (ESI 1–5), IPD Admissions/Bed Allocation/Discharge, Nursing Flowsheet, Lab Orders/DiagnosticReports, Pharmacy Inventory/Dispensing (`/api/hospitals/*`, `/api/clinical-ops/*`).
- **Interoperability:** HL7 FHIR R4 mappers/validators, LOINC/ActCode mappings, consent-aware `$everything` export, and offline ABDM gateway boundary (`/api/interop/*`); see [FHIR & ABDM Spec](architecture/FHIR_AND_ABDM_SPEC.md).
- **3D Spatial & UX:** MediCore Obsidian + Teal Design System (`src/index.css`) + lazy-loaded Three.js/React Three Fiber/Drei multi-floor hospital explorer & Digital Twin with 2D SVG fallback (`docs/design/3D_SPATIAL_DESIGN_SPEC.md`).
- **AI Governance:** Gemini or template output gated behind Clinical Privacy Gateway, `toolRegistry` role/permission checks, prompt-injection defense, `clinicalRagService`, and mandatory clinician `AIDraft` approval (`docs/architecture/AI_SAFETY_ARCHITECTURE.md`).
- **Data:** 76+ Mongoose models across core + Phases 02–06 modules; numbered migrations (`001`–`014`) with index inventory lint enforcement.

## Limitations
Live external third-party credentials (Razorpay, Brevo, Gemini, S3, ABDM sandbox) and local MongoDB/Redis service runtimes were not active in this validation workspace; see [Remaining risks](REMAINING_RISKS.md).
