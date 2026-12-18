# MediCore HMS — Page Design & Experience Inventory

| Surface | Route(s) | Primary Purpose | Live Backend Sources |
| :--- | :--- | :--- | :--- |
| Public Home & Discovery | `/`, `/doctors`, `/services`, `/articles`, `/about` | Facility, specialty, verified doctor & consultation booking discovery | `/api/public/stats`, `/api/public/facilities`, `/api/public/doctors`, `/api/public/services`, `/api/public/articles` |
| 3D Hospital Explorer | `/explore`, `/patient/wayfinding`, `/admin/digital-twin` | Architectural multi-floor 3D/2D hospital inspection, room selection, wayfinding & bed telemetry | `/api/public/facilities/:id/blueprint`, `/api/hospitals/facilities/:id/blueprint` |
| Patient Portal | `/patient/dashboard`, `/appointments`, `/records`, `/interoperability`, `/wallet`, `/ai` | Longitudinal care timeline, signed files, FHIR consents & ABDM export, wallet, AI assistant | `/api/appointments`, `/api/patient/*`, `/api/interop/*`, `/api/wallet`, `/api/ai/*` |
| Doctor Workspace | `/doctor/dashboard`, `/appointments`, `/clinical`, `/schedule`, `/earnings`, `/inbox` | Daily clinical queue, EMR notes, e-prescriptions, lab ordering, follow-ups & payouts | `/api/doctor/*`, `/api/clinical-ops/lab/*`, `/api/appointments`, `/api/ai/assist/*` |
| Reception Desk | `/ops/reception` | Walk-in/appointment check-in, OPD priority tokens, status progression | `/api/clinical-ops/queue*`, `/api/hospitals/facilities` |
| Emergency & Triage | `/ops/emergency` | Acute arrival registration, ESI 1–5 vitals triage & bay assignment | `/api/clinical-ops/emergency*` |
| IPD & Nursing Station | `/ops/ipd` | Bed allocation, atomic ward transfers, discharge summary, vitals/MAR flowsheet | `/api/clinical-ops/admissions*`, `/api/clinical-ops/nursing*`, `/api/hospitals/beds` |
| Laboratory Workbench | `/ops/laboratory` | Diagnostic test catalog, sample barcoding/collection, verified lab reports | `/api/clinical-ops/lab/*` |
| Pharmacy Dispensary | `/ops/pharmacy` | Batch inventory, expiry/reorder alerts, atomic stock dispensing | `/api/clinical-ops/pharmacy/*` |
| Multi-Hospital Facilities | `/admin/facilities`, `/ops/facilities` | 8-level Org -> Bed tree management & staff role assignment | `/api/hospitals/*` |
| Admin Command & AI Governance | `/admin/dashboard`, `/admin/ai`, `/admin/mission-control`, `/admin/finance` | Hospital analytics, AI draft/governance telemetry, financial reconciliation, RBAC | `/api/admin/*`, `/api/finance/*`, `/api/ai/*` |
