# MediCore HMS — Phase B Visual, Contrast & Responsive QA Report

> Verified live in headless Chromium (`1920×1080`, `1280×800`, `768×1024`, `360×800`) using Playwright + `@axe-core/playwright` (`color-contrast`) against live Express + Vite + MongoDB (`medicore_recovery`).

---

## 1. Summary of UI, Token & Layout Fixes Applied

1. **Removed Destructive `!important` Public CSS Overrides (`src/index.css`):**
   - Deleted `.public-page .text-white { color: #0f172a !important; }`, `.public-page [class*="bg-black/"]`, `.public-page [class*="bg-[#"]`, `.public-page .bg-gradient-to-br`, and `.public-page .text-xs` overrides that previously produced `1.05:1` black text on dark navy surfaces (`Home.jsx`).
2. **Cohesive MediCore Obsidian (`navy-950`) + Precision Teal (`teal-700`) Identity:**
   - Normalized `PublicPageFrame.jsx`, `AuthPageFrame.jsx`, `Login.jsx`, `Register.jsx`, `ForgotPassword.jsx`, `ResetPassword.jsx`, `VerifyOtp.jsx`, `Home.jsx`, `Services.jsx`, `About.jsx`, `Articles.jsx`, `DoctorSearch.jsx`, `Contact.jsx`, and `CoverageMap.jsx` off legacy orange/red drift onto unified clinical obsidian + teal (`bg-teal-700` for WCAG AA white-on-teal contrast `5.48:1`).
   - Added `whitespace-nowrap` on `MainLayout.jsx` top navigation links so desktop headers stay on a single clean horizontal line.
3. **Bespoke Optimized Public Architecture & Clinical Photography (`public/images/`):**
   - Generated and WebP-encoded 3 flagship MediCore assets (`medicore-campus-hero`, `medicore-care-interior`, `medicore-diagnostics-suite`) in `1280w` WebP (`79–150 KB`), `640w` WebP (`30–51 KB`), and `.jpg` fallback via shared `<HospitalVisual>` component (`src/components/public/HospitalVisual.jsx`).
   - Integrated across `Home.jsx`, `Services.jsx`, `About.jsx`, `Articles.jsx`, and `Contact.jsx` with `fetchPriority="high"` on heroes and lazy loading below the fold.
4. **Shared Component Library Completion (`src/components/ui/`):**
   - Added `DatePicker.jsx`, `Drawer.jsx`, `Pagination.jsx`, `Table.jsx` (reusing `AdminTable`), `Stat.jsx` (reusing `MetricCard`), and barrel export `src/components/ui/index.js`.
   - Upgraded `Input.jsx`, `Select.jsx`, `Textarea.jsx` placeholders & disabled states (`placeholder:text-slate-500`, `disabled:text-slate-600`), `Button.jsx` disabled contrast (`disabled:bg-slate-200 disabled:text-slate-600`), `Badge.jsx` (`warning`/`premium` contrast), `MetricCard.jsx`, `SectionHeader.jsx`, `AdminTable.jsx`, and `FinanceCharts.jsx` to pass WCAG AA (`>= 4.5:1`).
5. **Layout, Routing & Contrast Fixes Across Authenticated Roles:**
   - Fixed `AuthContext.jsx:roleDashboardPath("staff")` returning `"/login"` -> now directs staff cleanly to `"/ops/reception"`.
   - Mounted `/doctor/notifications` and `/patient/notifications` in `AppRoutes.jsx` and `navigation.js` (eliminating `404 NotFound`).
   - Fixed `Navbar.jsx` search bar `min-w-0` + anchored `Ctrl K` inside the input container, eliminating `33px` mobile (`360px`) horizontal overflow across all dashboard pages (`scrollW: 360 <= innerW: 360`), and fixed `FacilityCommandWorkspace.jsx` `flex-wrap` preventing `447px` mobile overflow.
   - Fixed `Sidebar.jsx` section group headers (`text-slate-300` on `#0a1220`), `Breadcrumbs.jsx` (`text-slate-600` on `bg-slate-100`, `staff` home route), and normalized `DoctorDashboard.jsx` greeting so seeded names starting with `"Dr."` do not print `"Dr. Dr."`.
   - Skipped `GET /api/auth/me` from `authLimiter` (`backend/app.js`) so normal page transitions never trigger `429` lockouts.

---

## 2. Live Verification Results (`overflowX`, Contrast & Role Redirects)

### Post-Login Role Redirect Verification (`1280×800`, Playwright Live Submit)
| Account | HTTP Status | Expected Landing | Actual Landing | Result |
| :--- | :---: | :--- | :--- | :--- |
| `admin@recovery.test` | `200` | `/admin/dashboard` | `/admin/dashboard` | **PASS** |
| `doctor@recovery.test` | `200` | `/doctor/dashboard` | `/doctor/dashboard` | **PASS** |
| `patient@recovery.test` | `200` | `/patient/dashboard` | `/patient/dashboard` | **PASS** |
| `staff@recovery.test` | `200` | `/ops/reception` | `/ops/reception` | **PASS** |

### Axe Color-Contrast & Responsive Checks
- **Horizontal Overflow (`overflowX` across `360px`, `768px`, `1280px`, `1920px`):** **`0` failures** across all 32 Public viewport checks and all 4 role suites.
- **Public MediCore Images:** `0` broken local/API images across `/`, `/services`, `/articles`, `/about`, `/contact`. *(Note: Leaflet `<TileLayer>` in `CoverageMap.jsx` requests external `tile.openstreetmap.org` PNG tiles on `/doctors`, which may remain incomplete in offline/throttled test runs and now cleanly remove failed tiles on `tileerror` while preserving GeoJSON vector polygons.)*
- **Verified Zero Axe `color-contrast` Violations After Final Edits:** `/`, `/doctors`, `/services`, `/articles`, `/about`, `/contact`, `/login`, `/register`, `/admin/dashboard` (`ADMIN_DASH_AXE_COUNT=0`), `/admin/automation-studio`, `/patient/appointments`, `/patient/wallet`, `/ops/laboratory`, `/ops/pharmacy`.

---

## 3. Captured Screenshots (`docs/recovery/screenshots/`)

- [home-desktop.png](file:///c:/Users/vivek/OneDrive/Desktop/MediCore%20HMS/MediCore-HMS/docs/recovery/screenshots/home-desktop.png) — Single-line top navigation, MediCore flagship campus visual, Obsidian Trust Layer card, high-contrast CTAs (`1280×800`).
- [home-mobile.png](file:///c:/Users/vivek/OneDrive/Desktop/MediCore%20HMS/MediCore-HMS/docs/recovery/screenshots/home-mobile.png) — Stacked mobile layout with zero horizontal overflow (`360×800`).
- [admin-dashboard-desktop.png](file:///c:/Users/vivek/OneDrive/Desktop/MediCore%20HMS/MediCore-HMS/docs/recovery/screenshots/admin-dashboard-desktop.png) — Executive Command Center with readable sidebar group headers, anchored `Ctrl K` search bar, and KPI contrast (`1280×800`).
- [ops-emergency-desktop.png](file:///c:/Users/vivek/OneDrive/Desktop/MediCore%20HMS/MediCore-HMS/docs/recovery/screenshots/ops-emergency-desktop.png) — Staff Emergency Triage Board (`1280×800`).
- Additional captures on disk: `doctors-desktop/mobile.png`, `services-desktop/mobile.png`, `articles-desktop/mobile.png`, `about-desktop/mobile.png`, `contact-desktop/mobile.png`, `login-desktop/mobile.png`, `admin-patients-desktop/mobile.png`, `doctor-dashboard-desktop/mobile.png`, `patient-dashboard-desktop/mobile.png`, `ops-emergency-mobile.png`.
