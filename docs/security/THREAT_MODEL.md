# MediCore HMS — Threat Model & Security Controls

**Last Updated:** 2026-12-11
**Scope:** Web client (`src/`), Express/Socket.IO API (`backend/`), Background Worker (`backend/worker.js`), File Storage (`storageService.js`), Generative AI Gateway (`clinicalPrivacyGateway.js`, `phiMinimizer.js`), and Financial Engine (`backend/payments/`).

> **Honest Compliance Statement:** MediCore HMS implements engineering security and privacy controls described below, but **no formal HIPAA, DPDP, PCI-DSS, SOC 2, or ISO 27001 certification or independent third-party penetration test is claimed or evidenced in this repository.**

---

## 1. Asset & Data Classification

| Classification | Examples | Protection Requirements |
|---|---|---|
| **PHI (Protected Health Information)** | Medical reports, prescriptions, clinical notes, triage/vitals, symptom sessions, certificates, insurance claims | Ownership + care-relationship authorization (`clinicalAccessService.js`), private storage (`storageKey`, no static `/uploads` serving), short-lived HMAC signed URLs, PHI minimization/redaction before external AI calls, access audit logging |
| **PII (Personally Identifiable Information)** | Patient/doctor emails, phones, DOB, addresses, emergency contacts, Aadhaar/PAN in uploaded docs | Bcrypt password hashing, field exclusion in public serializers, free-text AI scrubbing, consent/privacy request endpoints |
| **Financial & Ledger Data** | Payments, Wallet balances/holds, Refunds, DoctorPayouts, Withdrawals, Invoices, TransactionLedger | Server-side price derivation, atomic CAS state transitions, idempotency keys, webhook raw-body HMAC verification, `manage_payments` RBAC, audit logging |
| **Credentials & Tokens** | `JWT_SECRET`, `FILE_SIGNING_SECRET`, `RAZORPAY_*`, `GEMINI_API_KEY`, `BREVO_API_KEY`, session refresh tokens | Environment-only secrets, production fail-fast guards (`productionGuards.js`), SHA-256 hashed refresh tokens in `UserSession`, `securityVersion` invalidation |

---

## 2. Trust Boundaries

1. **Browser <-> Express API / Socket.IO:** Untrusted network boundary. Protected by TLS (deployment edge), Helmet strict API CSP (`default-src 'none'; frame-ancestors 'none'`), CORS origin allowlist, `express.json({ limit: '10kb' })`, NoSQL operator key stripping (`sanitizeRequest`), repeated query key rejection (`rejectRepeatedQuery`), and layered rate limiting.
2. **REST / Socket.IO Auth Boundary:** `sessionAuthService.js` is the single authority for JWT signature verification, `isActive`, `securityVersion`, and `UserSession` revocation/expiry checks across REST and Socket.IO.
3. **Storage Boundary (`storageService.js`):** PHI files (`patient-reports`, `insurance-documents`, `doctor-documents`, `invoices`, `prescriptions`, `certificates`, `chat-attachments`) are stored strictly outside static web roots under opaque UUID keys (`storageKey`) and validated via file magic bytes (`fileValidation.js`) before persistence.
4. **External Third-Party Boundaries:**
   - **Razorpay:** Raw body HMAC-SHA256 webhook verification (`timingSafeEqual`), payload minimization, authoritative `fetchPayment` verification.
   - **Google Gemini AI:** `phiMinimizer.js` drops direct identifier keys, tokenizes names (`[NAME_n]`), and scrubs embedded free-text PII/PHI (`email`, `phone`, `Aadhaar`, `PAN`, `MRN/UHID/ABHA`, `IPv4`) before outbound dispatch.

---

## 3. STRIDE Threat Analysis & Mitigations

| Category | Threat | Mitigation Implemented | Residual Risk / Next Step |
|---|---|---|---|
| **Spoofing** | Stolen JWT or replayed refresh token | Short-lived access JWT (`15m` default) + `UserSession` SHA-256 refresh token rotation with **family-wide reuse detection**, `securityVersion` bump + socket disconnect on password reset | Access tokens remain valid up to TTL unless `sid` check hits revoked `UserSession` (which it now does on REST & socket revalidation) |
| **Tampering** | NoSQL injection (`$ne`, `$gt` in body/query), price/fee manipulation, MIME spoofing | `sanitizeRequest` strips `$`/`.` keys; `rejectRepeatedQuery` blocks array/object query pollution; server derives all prices/fees; `fileValidation.js` verifies magic bytes on buffers/files | Ensure future clinical/hospital endpoints also apply `rejectRepeatedQuery` and strict ObjectId validation |
| **Repudiation** | Unaudited admin PHI downloads, financial overrides, or AI clinical dispatches | `AdminActivityLog` records admin actions, PHI report/prescription downloads, signed file downloads, and `ClinicalPrivacyGateway` dispatches | Log retention/archival policy depends on deployment MongoDB backup strategy |
| **Information Disclosure** | Public static exposure of PHI files, stack traces, or PII leaks to Gemini | Zero PHI under `/uploads/*`; `MedicalReport` & `Insurance` migrated to `storageService` + `toJSON` omits `filePath`/`storageKey`; `/api/files/signed/:token` uses actor-bound HMAC tokens (`nosniff`, `no-store`); `scrubFreeTextPHI` scrubs free text | Unstructured clinical prose (e.g., rare diagnosis + uncommon location) can still carry contextual re-identification risk |
| **Denial of Service** | Auth brute-force, OTP flooding, oversized payloads, expensive regex queries | Dedicated `authLimiter`, `forgotPasswordIpLimiter`, per-account `accountRateLimit`, `10kb` JSON body limit, bounded pagination (`clampPagination`), regex escaping (`regexSafe.js`) | In-memory rate limits are single-instance until Phase 03 Redis store wiring |
| **Elevation of Privilege** | IDOR across patients/doctors/facilities, role escalation | `clinicalAccessService.js` enforces paid/active care relationship + per-record sharing scope; `assertCanManageRole` prevents peer/upward escalation; `tenantMiddleware.js` prepares multi-hospital isolation | Complete facility-level RBAC enforcement across new hospital models in Phase 04 |

---

## 4. Security Verification Checklist

- Route AuthZ Matrix auto-generated from live Express router introspection (`docs/security/ROUTE_AUTHZ_MATRIX.md`, `647` routes verified via `backend/tests/phaseG_routeAuthzMatrix.test.mjs`).
- Automated security checks in `backend/tests/phaseG_securityHardening.test.mjs`, `phase02SecurityControls.test.mjs`, `sessionAuthService.test.mjs`, `phiMinimizer.test.mjs`, `clinicalAccessPolicy.test.mjs`, `productionConfigGuards.test.mjs`.
- Phase G hardening verified: multi-origin `CORS_ORIGIN` allowlist parsing (`env.corsOrigins`), non-overlapping rate-limit buckets (`ERR_ERL_DOUBLE_COUNT` eliminated), Express 5 `$`/bracket query-operator blocking (`rejectRepeatedQuery.js`), post-auth tenant header integrity enforcement (`syncTenantContext`), narrowed `ROLES.PATIENT` read-only boundaries on `/api/clinical-ops/*`, and dependency remediation (`0` root vulnerabilities, `0` high/critical backend vulnerabilities; `2` dev-only moderate `nodemon`/`minimatch` advisories documented).
- Executed during Phase G post-upgrade validation and as part of the final verification suite.
