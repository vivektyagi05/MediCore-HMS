# MediCore HMS — UI Structure, Contrast & Layout Diff (Phase A)

> Baseline captured from `src/index.css`, layout components (`MainLayout.jsx`, `DashboardLayout.jsx`, `PublicPageFrame.jsx`, `AuthPageFrame.jsx`, `Sidebar.jsx`, `PrivateRoute.jsx`), `src/context/AuthContext.jsx`, and live headless Chromium computed contrast & DOM telemetry across `45+` routes.

---

## 1. Critical CSS & Contrast Regressions (WCAG AA Failures)

### 1.1 Destructive `.public-page` `!important` Overrides (`src/index.css:177–205`)
Previously, an incomplete light-theme patch added blanket `!important` overrides inside `src/index.css`:
- `.public-page .text-white { color: #0f172a !important; }` (line `177`)
  - **Live Breakage:** Turns intentional white text on dark `bg-navy-950` and dark teal surfaces into `#0f172a` (`rgb(15, 23, 42)`).
  - **Measured in Chrome on `/` (`Home.jsx`):**
    - Hero `"Find care"` `<BUTTON>`: foreground `rgb(15, 23, 42)` on `rgb(10, 18, 32)` → **`1.05:1` contrast (unreadable)**.
    - Dark CTA Banner `<H2>` `"The right doctor is easier to choose when..."`: foreground `rgb(15, 23, 42)` on `rgb(10, 18, 32)` → **`1.05:1` contrast (unreadable)**.
- `.public-page [class*="bg-black/"] { background-color: #ffffff !important; }` (line `196`) & `.public-page [class*="bg-[#"] { background-color: #ffffff !important; }` (line `197`)
  - **Live Breakage:** Destroys dark hero scrims, modal backdrops, and intentional obsidian sections.
- `.public-page .bg-gradient-to-br { background-image: linear-gradient(135deg, rgb(255 247 237), rgb(239 246 255)) !important; }` (line `204`)
  - **Live Breakage:** Forces leftover warm orange-50/blue-50 gradient across every card/hero using `bg-gradient-to-br`.
- `.public-page .border-orange-400/25, .border-orange-400/30` (lines `199–200`): Leaves orange border/gradient artifacts competing with the MediCore Obsidian + Precision Teal palette.

### 1.2 Authenticated Workspace `1:1` & `1.1:1` Text Failures (Measured Live in Chrome)
`static audit` detected `lowContrastTokens` across **`85 / 112` JSX files** (e.g., legacy `text-slate-200`, `text-slate-300`, `text-slate-400`, `bg-white/60`, or white text on light pills/buttons without contrasting dark backgrounds). Live Chromium confirmed severe failures:

| Route | DOM Element & Text | Measured Foreground | Measured Effective Background | Computed Ratio | Cause / Impact |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/admin/patients` | `<BUTTON>` `"Delete"` | `rgb(255, 255, 255)` | `rgb(255, 255, 255)` | **`1.00:1`** | Invisible danger action button |
| `/admin/user-management` | `<BUTTON>` `"Delete"` (×4) | `rgb(255, 255, 255)` | `rgb(255, 255, 255)` | **`1.00:1`** | Invisible user deletion buttons |
| `/doctor/earnings` | `<BUTTON>` `"Month"` | `rgb(255, 255, 255)` | `rgb(255, 255, 255)` | **`1.00:1`** | Invisible active range button |
| `/doctor/earnings` | `<A>` `"Earnings—"`, `<P>` `"Earnings"` | `rgb(255, 255, 255)` | `rgb(241, 245, 249)` | **`1.10:1`** | Unreadable header/card label |
| `/patient/appointments` | `<BUTTON>` `"All"` | `rgb(255, 255, 255)` | `rgb(255, 255, 255)` | **`1.00:1`** | Invisible active filter tab |
| `/patient/wallet` | `<P>` `"INR 0"` | `rgb(255, 255, 255)` | `rgb(255, 255, 255)` | **`1.00:1`** | Invisible wallet balance display |
| `/doctor/dashboard` | `<H1>` `"Good morning, Dr. Dr."` | `rgb(255, 255, 255)` | `rgb(241, 245, 249)` | **`1.10:1`** | Invisible main dashboard greeting H1 |
| `/patient/records` | `<A>` / `<P>` `"Digital Health Records"` | `rgb(255, 255, 255)` | `rgb(241, 245, 249)` | **`1.10:1`** | Invisible section banner text |
| `/admin/automation-studio`, `/monitoring`, `/integration-hub`, `/process-analytics`, `/process-governance`, `/settings` | Tab `<BUTTON>` (`Home`, `Dashboard`, `Integration Health`, `30d`, `Executive Overview`, `Overview`, `Hospital`) | `rgb(255, 255, 255)` | `rgb(241, 245, 249)` | **`1.10:1`** | Shared tab pill pattern applies `text-white` over an unrecognized or stripped background class |
| `/admin/*` (Sidebar) | `<SPAN>` `"1"` unread badge | `rgb(255, 255, 255)` | `rgb(241, 245, 249)` | **`1.10:1`** | Sidebar unread count / dark background propagation vs light default |
| `/doctor/notifications`, `/patient/notifications` | `<A>` `"Go to home"` (`NotFound.jsx`) | `rgb(255, 255, 255)` | `rgb(241, 245, 249)` | **`1.10:1`** | Invisible button link on 404 screen |

**Root Cause of the `1:1` / `1.1:1` Button/Card Pattern:** Several pages still use undefined custom Tailwind v4 color tokens (or pre-v4 theme names like `bg-slate-900/xx` vs `bg-obsidian`, `bg-brand-*`, or `.btn-primary` / `.bg-white` overrides) or dark-theme text colors (`text-white`, `text-slate-200`, `text-slate-300`, `text-slate-400`) inside light opaque `bg-white` / `bg-slate-100` surfaces (`Card` / `Button` overrides).

---

## 2. Design Language Drift (Public & Auth Surfaces)

- `src/components/public/PublicPageFrame.jsx` renders leftover `bg-orange-400/10 blur-3xl` glow blobs and `text-orange-600` eyebrows alongside `src/index.css` clinical teal tokens (`--color-teal-700: #0f766e`).
- `src/components/public/AuthPageFrame.jsx` similarly uses orange ambient blur (`bg-orange-400/10 blur-3xl`) and orange eyebrow icons.
- `src/pages/auth/Login.jsx` explicitly overrides `<Button>` with `!bg-orange-500 !text-slate-950`, breaking design cohesion across MediCore's Obsidian + Precision Teal clinical identity.

---

## 3. Public Website Missing Hero & Section Imagery

Measured `imgsCount` during live Chromium crawl (`1280×800`):
- `/` (`Home.jsx`): `8` `<img>` tags, **all doctor profile avatars** — **0 hero architecture/hospital imagery and 0 section background imagery**.
- `/services`: `0` `<img>` tags.
- `/about`: `0` `<img>` tags.
- `/contact`: `0` `<img>` tags.
- `/articles`: `0` `<img>` tags.

---

## 4. Layout, Navigation & Routing Regressions

1. **Broken Staff Post-Login Redirect (`src/context/AuthContext.jsx:10–28`):**
   - `MainLayout.jsx:9-14` maps `staff -> "/ops/reception"` and `PrivateRoute.jsx:47` maps `staff -> "/ops/reception"`, **but `AuthContext.jsx:roleDashboardPath(role)` lacks `if (role === "staff") return "/ops/reception";` and returns `"/login"`**.
   - Confirmed live in Chromium (`task-1209`): logging in as `staff@recovery.test` resulted in `postLoginUrl: "/login"`.
2. **Missing Doctor & Patient Notification Routes (`src/routes/AppRoutes.jsx`):**
   - Only `/admin/notifications` exists; navigating to `/doctor/notifications` or `/patient/notifications` hits `NotFound` (`"We couldn't find that page"`).
3. **Orphan Finance Page (`src/pages/finance/FinanceHistory.jsx`):**
   - Exists on disk (`src/pages/finance/FinanceHistory.jsx`), zero imports or routes reference it.
4. **Shared UI Consistency Gaps (`src/components/ui/`):**
   - Several pages bypass shared `Button`, `Input`, `Select`, `Table`, `Badge`, `EmptyState`, `Skeleton`, and `ConfirmDialog` primitives with raw inline `<button>`/`<table>`/`className="bg-white/60..."` markup, leading directly to the `1:1` button contrast failures observed above.

---

## 5. Responsive Verification Plan (Phase B)

After repairing tokens, shared UI primitives, layouts, and public imagery in Phase B, live Playwright verification will audit **desktop (`1920×1080`, `1280×800`), tablet (`768×1024`), and mobile (`360×800`)** for:
- Zero horizontal overflow (`scrollWidth <= innerWidth`)
- Zero contrast ratio `< 4.5:1` (normal text) or `< 3.0:1` (large >=18px text)
- Responsive `<img>` loading (`complete && naturalWidth > 0`) with WebP/SVG assets and CSS fallback backgrounds
- Sidebar drawer toggle on `< 1024px` viewports and unified AppShell per role (`MainLayout`, `DashboardLayout` across Patient/Doctor/Admin/Staff).
