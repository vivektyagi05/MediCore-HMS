# MediCore HMS — Public Experience & Auth Design System

## 1. Visual Palette & Scoped Tokens

All public and auth tokens are scoped strictly to `.public-page` and `.auth-shell-root` inside [src/public/theme/tokens.css](file:///c:/Users/vivek/OneDrive/Desktop/MediCore%20HMS/MediCore-HMS/src/public/theme/tokens.css) so authenticated clinical and admin dashboards retain their existing styling unchanged.

| Token | Value | Role & Contrast |
| :--- | :--- | :--- |
| `--mc-ink` | `#0a1220` | Primary typography, deep navy bands, 3D core housing (18.4:1 on Frost) |
| `--mc-royal` | `#3a5ba0` | Interactive links, borders, icon-box accents, focus halos (6.7:1 on white) |
| `--mc-frost` | `#e8f0fb` | Light canvas tint, icon boxes, subtle tinted cards |
| `--mc-frost-soft` | `#f6f9fe` | Default light public page surface |
| `--mc-pulse` | `#35c4c0` | Life-signal highlight and primary tactile CTA surface (9.3:1 with `#0a1220` text) |
| `--mc-pulse-deep` | `#0c7875` | Text/eyebrow accent on light surfaces (5.2:1 on white/Frost) |
| `--mc-gold` | `#cba135` | Rare editorial & trust highlights; `--mc-gold-ink` (`#785b12`) for light text |

Orange and red warm accents were removed from public navigation, footers, buttons, and cards. Errors remain semantically bordered/texted using accessible high-contrast rose (`text-rose-800`).

---

## 2. Typography

- **Family**: Self-hosted `@fontsource/anek-latin` and `@fontsource/anek-devanagari` (`400`, `500`, `600`, `700`, `800`) imported in [src/public/theme/typography.css](file:///c:/Users/vivek/OneDrive/Desktop/MediCore%20HMS/MediCore-HMS/src/public/theme/typography.css), unifying English, Hindi, and Hinglish copy under a single geometric humanist typeface with zero external font CDNs.
- **Scale**: Responsive `clamp()` hierarchy (`mc-type-display`, `mc-type-h1`, `mc-type-h2`, `mc-type-h3`, `mc-type-body`).

---

## 3. Surface Architecture

1. **Page Surface (`--mc-surface-page`)**: Crisp cool-tinted light canvas with soft ambient radial gradient glow behind primary content.
2. **Frosted Panel (`--mc-surface-glass` / `GlassPanel`)**: Translucent `backdrop-filter: blur(18px)` panel used strictly where the persistent 3D Care Core or scene illustration passes behind it.
3. **Deep Navy Band (`--mc-surface-band` / `DeepBand`)**: High-contrast `#0a1220` rounded sections anchoring national reach, emergency infrastructure, and clinical trust statements.

---

## 4. Persistent 3D Care Core (`Home`)

- **Component**: Procedural Three.js geometry wrapped behind `<CareCore stage progress />` inside [src/public/three/CareCanvas.jsx](file:///c:/Users/vivek/OneDrive/Desktop/MediCore%20HMS/MediCore-HMS/src/public/three/CareCanvas.jsx) (lazy-loaded on demand; never downloaded on `/login`, `/register`, or legal pages).
- **Continuous Scroll Stages** ([src/public/three/stages/coreMorphTargets.js](file:///c:/Users/vivek/OneDrive/Desktop/MediCore%20HMS/MediCore-HMS/src/public/three/stages/coreMorphTargets.js)):
  1. `hero`: Glass medical cross with animated heartbeat pulse thread
  2. `specialties`: Orbiting clinical nodes paired with the fanned specialty cards
  3. `doctors`: Focused diagnostic lens ring beside featured specialists
  4. `coverage`: Flattened precision map beacon over the national coverage section
  5. `booking`: Stepped translational capsule aligned to booking stages
  6. `trust`: Returning protective shield and upright Core silhouette
- **Performance & Fallbacks**:
  - DPR capped at `1.5` (`dpr={[1, 1.5]}`).
  - Pauses render loop when offscreen (`IntersectionObserver`) or when the browser tab is hidden (`visibilitychange`).
  - Pointer tilt enabled only on desktop (`width >= 1024` & `pointer: fine`); touch devices use gentle idle drift only.
  - Renders static accessible `PosterFallback` when WebGL is unavailable, `webglcontextlost` fires, or `prefers-reduced-motion` is active.

---

## 5. Tactile Form Controls & Clean-Room Attribution

- Input pattern ([src/public/ui/Field.jsx](file:///c:/Users/vivek/OneDrive/Desktop/MediCore%20HMS/MediCore-HMS/src/public/ui/Field.jsx)): Left icon nested in a rounded Frost tile that shifts to Pulse on `:focus-within`, clear outline focus ring, right-hand password visibility toggle with accessible `aria-pressed`, and `aria-live="polite"` error output.
- Primary tactile CTA (`.mc-btn-pulse` in `tokens.css`): Raised 3D bottom ledge (`0 3px 0 #1f8e8b`) with physical `translateY(2px)` press feedback, hover lift, spinner/check state, and disabled state.
- **Clean-room status**: Inspired visually by tactile 3D login form concepts (Uiverse community layouts), implemented cleanly from scratch in project-native Tailwind v4 + CSS custom properties. No external third-party CSS or SVG files were copied.

---

## 6. Auth Scene & Dynamic Theme Engine

- **Split Shell** ([src/public/auth/AuthShell.jsx](file:///c:/Users/vivek/OneDrive/Desktop/MediCore%20HMS/MediCore-HMS/src/public/auth/AuthShell.jsx)):
  - **Mobile (`< 640px`)**: Compact brand strip + `ThemeChip`, **form container `order-1` first**, illustrated reception scene `order-2` below.
  - **Tablet (`640px–1023px`)**: Illustrated header band above the floating frosted card.
  - **Desktop (`>= 1024px`)**: Split scene left with floating frosted card overlapping seam (`lg:-ml-10`) and subtle pointer tilt.
- **Layered SVG Scene** ([src/public/auth/AuthScene.jsx](file:///c:/Users/vivek/OneDrive/Desktop/MediCore%20HMS/MediCore-HMS/src/public/auth/AuthScene.jsx)): Original claymorphism hospital consultation corner with separated sky, sun/moon, hospital window frame, indoor plant, reception lamp, doctor/patient care silhouette, ambient weather particles (rain/snow/mist), and modular festival layers.
- **Resolution Priority (Highest Wins)**:
  1. Manual override via `ThemeChip` (persisted safely in `sessionStorage`, or dev-only query params `?theme=<id>&time=<period>&weather=<code>&date=<yyyy-mm-dd>` guarded by `import.meta.env.DEV`).
  2. Active verified festival window (`-3` days lead-in through `+1` day post-festival).
  3. Local Open-Meteo current WMO weather (only if user clicks *"Use my location for matching scene"*; coordinates are never sent to MediCore's backend; 3.5s AbortController timeout with silent fallback).
  4. Device clock time period (`dawn`, `morning`, `noon`, `golden_hour`, `evening`, `night`).

### Verified Multi-Cultural Festival Calendar (2026–2028)

All lunar dates in [src/public/auth/themeEngine/festivals.js](file:///c:/Users/vivek/OneDrive/Desktop/MediCore%20HMS/MediCore-HMS/src/public/auth/themeEngine/festivals.js) were cross-checked against public calendar records (`timeanddate.com` & Drik Panchang) for 2026–2028 and span national civic dates, Hindu, Islamic, Sikh, and Christian traditions equitably with calm hospital-appropriate non-flashing accents (`diyas`, subtle crescent moon, floral marigold/lotus garland, stars, snowfall):

- Fixed Annual: **New Year** (Jan 1), **Republic Day** (Jan 26), **Independence Day** (Aug 15), **Gandhi Jayanti** (Oct 2), **Christmas** (Dec 25)
- Verified Movable (2026 / 2027 / 2028):
  - **Holi**: `2026-03-04`, `2027-03-22`, `2028-03-11`
  - **Eid al-Fitr**: `2026-03-20`, `2027-03-10`, `2028-02-27`
  - **Eid al-Adha**: `2026-05-27`, `2027-05-17`, `2028-05-05`
  - **Raksha Bandhan**: `2026-08-28`, `2027-08-17`, `2028-08-05`
  - **Ganesh Chaturthi**: `2026-09-14`, `2027-09-04`, `2028-08-23`
  - **Dussehra**: `2026-10-20`, `2027-10-09`, `2028-09-28`
  - **Diwali**: `2026-11-08`, `2027-10-29`, `2028-10-17`
  - **Guru Nanak Jayanti**: `2026-11-24`, `2027-11-14`, `2028-11-02`
