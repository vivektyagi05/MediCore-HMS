# MediCore HMS — Art Direction & Visual Identity

## 1. Visual Thesis
MediCore communicates **Clinical Precision, Architectural Clarity, and Institutional Trust**. Unlike generic SaaS templates (dark neon accents, translucent frosted blurs, repetitive rounded icon cards), MediCore draws inspiration from precision diagnostic monitors, Swiss hospital wayfinding signage, and architectural CAD blueprints.

## 2. Role-Within-System Character
Every interface shares one typography, grid discipline, border geometry, and spacing scale while subtle structural accents distinguish clinical responsibility:
- **Public Experience (`/`, `/doctors`, `/services`, `/explore`):** Warm Alabaster canvas (`#F7F9FC`), Crisp White clinical surfaces (`#FFFFFF`), Deep Obsidian Navy (`#0A1220`) headers, and Precision Clinical Teal (`#0F766E`) interactive CTAs.
- **Patient Portal (`/patient/*`):** Calm Clinical Jade accents (`#0F766E`), timeline clarity for appointments, prescriptions, diagnostic reports, consent control, and 3D hospital wayfinding.
- **Doctor Workspace (`/doctor/*`):** High-legibility Diagnostic Cobalt (`#2F4C8A`) + high-contrast clinical typography for notes, schedules, patient snapshots, and draft review.
- **Hospital & Operations Desks (`/ops/*` — Reception, Emergency, IPD/Nursing, Lab, Pharmacy):** Dense, scannable tabular workflows, color-coded ESI triage/bed/lab flags with explicit text labels (never color-alone), and low-latency state transition controls.
- **Executive / Super-Admin Command (`/admin/*`):** Obsidian Navy chrome (`#0A1220`) paired with restrained Warm Brass (`#B8912C`) for multi-hospital telemetry, digital-twin occupancy overlays, and governance controls.

## 3. Anti-Patterns Explicitly Prohibited
- Zero blurred neon/orange glow overlays behind hero panels.
- Zero multi-color gradients on body text or random decorative floating icons.
- Zero glassmorphism overlays obscuring clinical tabular contrast.
- Motion strictly adheres to `@media (prefers-reduced-motion: reduce)` and transitions only purposeful spatial/drawer/chart state.
