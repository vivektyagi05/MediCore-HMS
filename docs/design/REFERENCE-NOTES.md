# MediCore HMS — Reference Architecture, Motion & Visual Notes

## Honest Source & Verification Note
- **Video Frame Extraction & External Reference Image Status:** **`NOT VERIFIED`** — The 5 reference videos (`Cogni:wave`, `Florema`, `CBDC`, `Gold card fan`, `Orange neon city`) and `Bloomly` login reference image mentioned in the master directive were not attached inside this workspace, and `ffmpeg` is not installed in the environment.
- **Design Synthesis:** All layout geometry, camera curves, frosted material values, scroll-morphing choreography, easing, and split-card login architecture below are derived directly from the structural specifications defined in Sections 2, 3, 4, and 7 of the directive and tailored cleanly to MediCore HMS.

---

## 1. Visual & Spatial Principles Applied

| Reference Concept | Adopted Pattern (MediCore Adaptation) | Deliberately Left Behind |
| :--- | :--- | :--- |
| **Cogni:wave** | Editorial asymmetrical page cadence, soft frosted sky-to-frost wash, deep navy rounded bands (`DeepBand`), persistent translucent 3D centerpiece anchored behind scrolling copy | Non-clinical mental-health copy and branding |
| **Florema** | Layered cool frosted glass refraction (`MeshPhysicalMaterial` transmission/ior ~1.38–1.45, clearcoat, low roughness) with gentle buoyancy and ambient specular catchlights | Botanical/floral motifs and hand sculptures |
| **CBDC** | Three-tier surface elevation (Page `#f6f9fe`, Frosted GlassPanel `rgba(255,255,255,0.78)` with subtle edge highlight, Deep Ink Band `#0a1220`), compact inline status pills, smooth slide-in auth state transitions | Crypto terminology and speculative dark gradients |
| **Gold Card Fan** | Radial splayed fan deck (`FanCards`) for specialty discovery on `/`: desktop hover/focus spreads angled clinical cards from an overlapping deck; mobile falls back to crisp horizontal scroll-snap | Heavy metallic gold foil fills (gold `#cba135` reserved strictly for rare verification badges and highlight rules) |
| **Orange Neon City** | Continuous camera spline & subtle orbital drift synchronized cleanly to normalized `[0..1]` page scroll progress on `/` | Neon orange/red glow palettes (strictly banned across MediCore public/auth surfaces) |
| **Bloomly Auth** | Split desktop shell: softly illustrated rounded scene canvas on the left (`AuthScene`), overlapping frosted form card extending slightly across the right split edge (`AuthShell`), icon-in-rounded-box fields, single high-contrast tactile primary button (`#35c4c0` Pulse fill with `#0a1220` Ink typography), working Google button only | Purple character illustration, unrelated copy, decorative unbacked social buttons (no Microsoft button) |

---

## 2. Materials, Depth & Camera Choreography (`CareCore`)
- **Surface Hierarchy (3 Levels Only):**
  1. **Page Canvas:** `#f6f9fe` (`--mc-page`) with faint Frost `#e8f0fb` ambient corner gradients.
  2. **Frosted GlassPanel:** `rgba(255, 255, 255, 0.78)` + `backdrop-filter: blur(18px)` ONLY where the 3D Care Core or gradient atmosphere sits behind the card (`border: 1px solid rgba(58, 91, 160, 0.14)`).
  3. **Deep Navy Band (`DeepBand`):** `#0a1220` (`--mc-ink`) with rounded container edges (`2rem`), crisp Frost/White headings, and Pulse `#35c4c0` accents (`9.3:1` contrast).
- **Material Spec (`CareCore`):**
  - Outer shell: Royal/Frost tinted physical glass (`color: #d9ebff`, `transmission: 0.72` on capable GPUs, `roughness: 0.14`, `ior: 1.42`, `thickness: 1.4`, `clearcoat: 0.85`).
  - Inner vital core: Pulse teal (`#35c4c0`) core geometry & heartbeat ribbon (`emissive: #178d89`, `emissiveIntensity: 0.45`), restrained `#cba135` hairline accent collar on trust/shield stage.
- **Scroll-Driven Continuous Morph (Single `<CareCanvas>` on `/`):**
  - Progress `0.00 -> 0.18` (**Hero / Search**): Cross arms converge cleanly + animated clinical ECG pulse line passes horizontally through the center.
  - Progress `0.18 -> 0.36` (**Specialties**): Cross segments separate smoothly into 5 orbiting glass clinical nodes.
  - Progress `0.36 -> 0.54` (**Featured Doctors**): Orbiting nodes coalesce into a precision optical focus lens & dual ring.
  - Progress `0.54 -> 0.72` (**Coverage**): Ring tilts horizontally and compresses into a sculptural clinical map-pin beacon.
  - Progress `0.72 -> 0.88` (**How Booking Works**): Pin elongates upright into a dual-chamber capsule whose Pulse inner core fills proportionally (`step 1 -> 4`).
  - Progress `0.88 -> 1.00` (**Trust & Action**): Capsule expands into a beveled clinical shield silhouette before smoothly resolving back toward the cross crown.

---

## 3. Motion & Timing Curves
- **Standard Interactive Transition:** `cubic-bezier(0.22, 1, 0.36, 1)` (`180ms–320ms`) for card hover tilt, focus icon response, and drawer reveal.
- **Auth Card Swap:** Opacity + slight `12px` lateral glide (`260ms` ease-out) when toggling `/login` ↔ `/register`.
- **Damping (`CareCore`):** Frame-rate-independent lerp damping (`1 - Math.exp(-5.5 * delta)`) for smooth scroll & pointer parallax; zero damping snap under `prefers-reduced-motion: reduce`.
