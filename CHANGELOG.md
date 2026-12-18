# Changelog

This file is the entry point to MediCore HMS history. The project was built in many phase-by-phase passes, and each pass has its own detailed changelog under [`docs/history/changelogs/`](docs/history/changelogs/) (88 files). This file does not restate them, and the historical files are preserved as written — their claims describe the state at their date, not the current state. For the current verified position use [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md) and [`docs/REMAINING_RISKS.md`](docs/REMAINING_RISKS.md).

## Public Experience Rebuild, Themed Auth & Google Sign-In (2026-12-17)

- **Public UI & Care Core 3D**: Rebuilt all public routes under scoped design tokens (`#0a1220`, `#3a5ba0`, `#e8f0fb`, `#35c4c0`, `#cba135`) and self-hosted `@fontsource/anek-latin` / `@fontsource/anek-devanagari` typography with zero orange/red accents and no impact to authenticated clinical/admin dashboards. Added `<CareCanvas>` + `<CareCore stage progress />` scroll-linked 3D backdrop behind Home with `dpr <= 1.5`, offscreen/hidden tab pause, pointer desktop tilt, and static `PosterFallback` when WebGL or motion is disabled; added `/specialties` and `/how-it-works` and restyled `/explore` and `*` (404 inside `PublicHeader` and `PublicFooter`). Fixed tablet (`640px–1023px`) navigation drawer, `"All cities"` localization (`en`/`hi`/`hinglish`), separated `/doctors` error vs empty states, and synced root/backend lockfiles.
- **Themed Auth & Dynamic Environment Engine**: Rebuilt `Login`, `Register`, `ForgotPassword`, `VerifyOtp`, `ResetPassword`, and `VerifyEmail` inside a split `AuthShell` (form-first on `<640px` mobile, floating frosted card overlapping original layered SVG claymorphism consultation `AuthScene` on desktop) featuring icon-in-box fields, tactile Pulse CTA controls, card swap transitions, and `useAuthTheme()` supporting time-of-day periods, explicit-opt-in Open-Meteo weather (`src/api/weatherApi.js`), verified 2026–2028 multi-cultural festivals (`festivals.js`), WCAG AA contrast, and reduced-motion compliance.
- **End-to-End Google Sign-In**: Added `POST /api/auth/google` verified server-side via `google-auth-library` (`OAuth2Client.verifyIdToken`), additive `User` fields (`googleId` partial unique index, `authProvider`, `avatarUrl`, conditional `password` + null-password safety), idempotent `backfillAuthProvider.js` helper, dedicated account/IP rate limit, CSP + `Cross-Origin-Opener-Policy: same-origin-allow-popups` in Helmet/nginx/Vercel, lazy `GoogleButton`, docs (`docs/auth/GOOGLE-SIGNIN.md`, `docs/design/PUBLIC-DESIGN-SYSTEM.md`, `docs/design/REQUIREMENTS-LEDGER.md`), and mocked backend/frontend tests (`backend/tests/googleAuth.test.mjs`, `src/public/auth/GoogleButton.test.jsx`).

## Most recent recorded work
The latest dated changelogs in the repository (dates as written inside the files) are the financial-foundation phases:

- [Phase 00 — Foundation](docs/history/changelogs/CHANGELOG-PHASE-00-FOUNDATION.md) (2026-10-13)
- [Phase 01 — Payment core](docs/history/changelogs/CHANGELOG-PHASE-01-PAYMENT-CORE.md) (2026-10-13 to 2026-10-14)
- [Phase 02 — Wallet and split payment](docs/history/changelogs/CHANGELOG-PHASE-02-WALLET-SPLIT-PAYMENT.md) (undated)
- [Phase 03 — Financial operations hub](docs/history/changelogs/CHANGELOG-PHASE-03-FINANCIAL-OPERATIONS-HUB.md) (2026-10-17)

They follow the earlier P23 financial-correctness work: [Fake-success elimination](docs/history/changelogs/CHANGELOG-P23-FAKE-SUCCESS-ELIMINATION.md), [Concurrency hardening](docs/history/changelogs/CHANGELOG-P23-CONCURRENCY-HARDENING.md), [Continuation](docs/history/changelogs/CHANGELOG-P23-CONTINUATION.md), [Payment/Refund 3.0](docs/history/changelogs/CHANGELOG-PHASE-P23-PAYMENT-REFUND-3.0.md), and the [financial hardening slices](docs/history/changelogs/CHANGELOG-FINANCIAL-HARDENING-SLICE1.md) ([slice 2](docs/history/changelogs/CHANGELOG-FINANCIAL-HARDENING-SLICE2.md)). Ordering beyond the dates above was not established from file contents.

## Earlier phases
Public discovery and SEO, authentication, booking, the clinical workspace, doctor practice management, patient relationship tooling, admin operations, workflow automation and governance, and others. The complete list is indexed in [`docs/README.md`](docs/README.md#history).

## Documentation changes
The documentation was audited and reorganised against the repository snapshot; see [`docs/audits/DOCUMENTATION_AUDIT_REPORT.md`](docs/audits/DOCUMENTATION_AUDIT_REPORT.md). Reports that previously sat in the repository root now live under `docs/history/` and `docs/audits/historical-audits/` with unchanged filenames.
