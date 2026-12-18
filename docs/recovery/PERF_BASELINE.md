# MediCore HMS — Large-Dataset Performance Baseline (Phase A)

> Measured **prior to Phase E optimizations** against local MongoDB database `medicore_loadtest` (`157.4 MB`) containing:
> - **Users:** `60,423` (`103` `super_admin`, `10,200` `doctor`, `50,120` `patient`)
> - **Appointments:** `39,260`
> - **Invoices:** `30,514`
> - **Payments:** `33,946`
> - **Notifications:** `131,383`
>
> Directives targets for Phase E: **List endpoints `p95 < 300 ms`**, **Dashboard aggregates `p95 < 800 ms`**.

---

## 1. Measured API Latency Baseline (`medicore_loadtest`)

| Category | Label | Endpoint | HTTP Status | Payload (bytes) | p50 (ms) | p95 (ms) | Target (ms) | Baseline Result |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| Aggregate | **Admin Command Center** | `GET /api/admin/command-center` | **TIMEOUT (>12s)** | 0 | **12,000.0** | **12,000.0** | `< 800` | **FAIL (CRITICAL — blocked >12s, >90s uncapped)** |
| Aggregate | **Admin Finance Health** | `GET /api/admin/finance/health` | **TIMEOUT (>12s)** | 0 | **12,000.0** | **12,000.0** | `< 800` | **FAIL (CRITICAL — timed out >12s)** |
| List | **Admin Doctors (p1, l20)** | `GET /api/admin/doctors?page=1&limit=20` | `200` | 80,562 | 5,502.4 | **5,640.7** | `< 300` | **FAIL (~19x over target, 80KB payload)** |
| List | **Admin Patients (p1, l20)** | `GET /api/admin/patients?page=1&limit=20` | `200` | 11,239 | 273.8 | **731.3** | `< 300` | **FAIL (~2.4x over target)** |
| List | **Public Doctors List** | `GET /api/public/doctors?page=1&limit=12` | `200` | 36,663 | 153.5 | **666.9** | `< 300` | **FAIL (>2x over target)** |
| Aggregate | **Admin Mission Control Live** | `GET /api/admin/mission-control/live` | `200` | 644 | 89.2 | **645.7** | `< 800` | **PASS (warm 89ms, cold hit 518–646ms)** |
| Aggregate | **Public Home Stats** | `GET /api/public/stats` | `200` | 203 | 327.8 | **636.9** | `< 800` | **PASS (slow for 203 bytes; cache in Phase E)** |
| List | **Public Featured Doctors** | `GET /api/public/featured-doctors` | `200` | 30,327 | 208.8 | **550.1** | `< 300` | **FAIL (>300ms list target)** |
| List | **Admin Patients Search** | `GET /api/admin/patients?page=1&limit=20&search=patient` | `200` | 11,239 | 395.6 | **452.9** | `< 300` | **FAIL (>300ms target)** |
| Aggregate | **Admin Finance Overview** | `GET /api/admin/finance/overview` | `200` | 533 | 94.9 | **308.8** | `< 800` | **PASS (optimize warm/cold cache)** |
| Aggregate | **Doctor Analytics** | `GET /api/doctor/analytics` | `200` | 1,197 | 57.3 | **255.4** | `< 800` | **PASS** |
| List | **Admin Appointments (p1, l20)** | `GET /api/admin/appointments?page=1&limit=20` | `200` | 42,763 | 126.2 | **166.6** | `< 300` | **PASS (payload heavy at 42KB — trim fields)** |
| List | **Admin Users (p1, l20)** | `GET /api/admin/users?page=1&limit=20` | `200` | 16,939 | 119.6 | **129.4** | `< 300` | **PASS** |
| List | **Doctor Appointments** | `GET /api/appointments?page=1&limit=20` | `200` | 6,746 | 50.8 | **113.9** | `< 300` | **PASS** |
| List | **Patient Appointments (l200!)** | `GET /api/appointments?page=1&limit=200` | `200` | 9,199 | 43.8 | **102.6** | `< 300` | **FLAGGED (`limit=200` anti-pattern on UI)** |
| List | **Admin Activity Logs (p1, l20)** | `GET /api/admin/activity?page=1&limit=20` | `200` | 9,267 | 31.4 | **72.4** | `< 300` | **PASS** |
| List | **Admin Payments (p1, l20)** | `GET /api/admin/payments?page=1&limit=20` | `200` | 37,060 | 56.7 | **66.8** | `< 300` | **PASS (trim fields in Phase E)** |
| List | **Invoices List (p1, l20)** | `GET /api/invoices?page=1&limit=20` | `200` | 20,541 | 37.0 | **51.9** | `< 300` | **PASS** |
| List | **Doctor Prescriptions (p1, l20)** | `GET /api/doctor/prescriptions?page=1&limit=20` | `200` | 91 | 28.8 | **34.0** | `< 300` | **PASS** |
| List | **Admin Leads (p1, l20)** | `GET /api/leads?page=1&limit=20` | `200` | 130 | 20.8 | **25.3** | `< 300` | **PASS** |
| List | **Public Facilities Explorer** | `GET /api/public/facilities` | `200` | 119 | 6.5 | **14.7** | `< 300` | **PASS** |

---

## 2. Primary Root Causes Observed (To Fix in Phase E)

1. **`GET /api/admin/command-center` (`TIMEOUT > 12s`) & `GET /api/admin/finance/health` (`TIMEOUT > 12s`):** Run uncached multi-collection scans/counts or unindexed `$lookup` / N+1 pipelines over `60k+` users / `39k` appointments / `33k` payments / `131k` notifications.
2. **`GET /api/admin/doctors` (`5,640.7ms` p95, `80.5KB` for 20 rows):** Likely performs per-doctor N+1 queries (appointments/reviews/earnings/docs) or heavy unprojected `.populate()` across 10,200 doctors.
3. **`GET /api/admin/patients` (`731.3ms` / `452.9ms` search):** Unindexed regex scans + `countDocuments` overhead on 50,120 patients.
4. **`GET /api/public/doctors` (`666.9ms` p95) & `featured-doctors` (`550.1ms` p95):** Missing covering compound index (`isActive + doctorOnboardingStatus + createdAt / rating`) and full-document fetch instead of lean projection + short-TTL response cache.
5. **Frontend Overfetching:** `PatientAppointments.jsx` & `PatientDoctors.jsx` request `limit: 200` instead of server-paginated queries (`limit: 12`–`20`), and multiple list views lack debounced search + `AbortController` request cancellation.
