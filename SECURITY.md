# Security Policy

MediCore HMS is a healthcare-domain project under active development (see
`docs/PROJECT_STATUS.md`). It is not currently operating as a deployed
production service processing real patient data. This document explains
how to report a security issue and what security posture actually exists
today — see `docs/REMAINING_RISKS.md` for a fuller, honest list of open
gaps.

## Reporting a vulnerability

If you find a security issue in this repository:

1. **Do not open a public GitHub issue for it.** Public issues are
   searchable and would disclose the problem before it can be fixed.
2. Report it privately to the maintainer (see the repository's GitHub
   profile / commit history for current contact details).
3. Include: what you found, the affected file(s)/endpoint(s), how to
   reproduce it, and its potential impact.
4. Please allow time for a fix before any public disclosure.

There is currently no formal bug-bounty program and no dedicated security
team — this is a solo/small-scale project. Reports are still welcome and
will be taken seriously.

## Do not report or publish sensitive data

Because this is a healthcare-domain project:

- Never include real patient information, real credentials, or real
  payment details in an issue, pull request, commit, or vulnerability
  report. Use synthetic/example data only.
- If you discover real sensitive data accidentally committed to the
  repository (a leaked `.env`, a real API key, etc.), report it privately
  first rather than opening a public issue that points to it.

## What is actually in place today

- Passwords are hashed with `bcrypt`; sessions use short-lived access JWTs (`securityVersion` + `sid`) paired with opaque SHA-256 hashed refresh tokens rotated with reuse-family revocation (`backend/models/UserSession.js`, `/api/auth/refresh`, `/api/auth/logout-all`).
- Role-based & facility-scoped access control (`super_admin`, `staff`, `doctor`, `patient` + `FACILITY_ROLES` / `FACILITY_PERMISSIONS`) is enforced in backend middleware (`backend/middleware/`, `backend/services/tenantAccessService.js`), not hidden in UI.
- Patient file privacy: `MedicalReport` & `Insurance` documents store opaque `storageKey` objects behind HMAC-signed URLs (`/api/files/signed/:token`), private storage drivers, and `toJSON` path stripping.
- AI Privacy & Safety: external AI calls pass through `clinicalPrivacyGateway` + `scrubFreeTextPHI`, permission-scoped `toolRegistry.js` with prompt-injection guards, and mandatory clinician `AIDraft` approval (`docs/architecture/AI_SAFETY_ARCHITECTURE.md`).
- Interoperability: HL7 FHIR R4 exports check `InteroperabilityConsent` and record `AdminActivityLog` audit events.
- `helmet`, `express-rate-limit` (with optional Redis store), and boot-time `productionGuards.js` enforce fail-fast configuration safety; see `docs/security/THREAT_MODEL.md`.

## What is explicitly not in place / known limitations

See `docs/REMAINING_RISKS.md` for the current maintained list: dependency CVEs (`npm audit --omit=dev` flagged runtime advisories requiring upstream bumps), live vendor gateway verification (Razorpay/Brevo/Gemini/S3/ABDM), independent penetration testing, SAST/DAST scanning, and formal HIPAA/DPDP/PCI-DSS/SOC 2 compliance certification have NOT been completed.

Do not treat this project as HIPAA-compliant, PCI-DSS-compliant, or
production-hardened for real patient or payment data without independently
verifying these gaps have been closed.

## Supported versions

This project does not yet follow a versioned release/support model (see
`docs/PROJECT_STATUS.md`). Security fixes are applied to the `main` branch.
