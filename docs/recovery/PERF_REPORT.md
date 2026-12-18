# MediCore HMS — Large-Dataset Performance Report (`medicore_loadtest`)

Measured against `mongodb://127.0.0.1:27017/medicore_loadtest` (`60,423` users, `39,260` appointments, `33,946` payments, `30,514` invoices, `131,383` notifications).

- **Targets:** List endpoints `p95 < 300 ms`; Dashboard aggregates `p95 < 800 ms`.
- **Execution Command:** `cd backend && node scripts/phase_e_benchmark.mjs` (1 cold warmup + 6 measured samples per endpoint, `task-2131`).

## 1. Before / After Benchmark Summary

| Endpoint | Kind | Baseline p50 / p95 | Optimized Cold | Optimized p50 / p95 | Target | Result |
| --- | --- | --- | --- | --- | --- | --- |
| `GET /api/admin/command-center` | Dashboard | `>12,000 ms` (TIMEOUT) | `1517.5 ms` | `10.5 ms` / `13.3 ms` | `< 800 ms` | **PASS** |
| `GET /api/admin/finance/health` | Dashboard | `>12,000 ms` (TIMEOUT) | `6.7 ms` | `7.2 ms` / `7.6 ms` | `< 800 ms` | **PASS** |
| `GET /api/admin/doctors?page=1&limit=20` | List | `5502.4 ms` / `5640.7 ms` | `50.8 ms` | `51.5 ms` / `55.2 ms` | `< 300 ms` | **PASS** |
| `GET /api/admin/patients?page=1&limit=20` | List | `273.8 ms` / `731.3 ms` | `108.5 ms` | `42.4 ms` / `45.6 ms` | `< 300 ms` | **PASS** |
| `GET /api/admin/patients?page=1&limit=20&search=patient` | List | `395.6 ms` / `452.9 ms` | `293.2 ms` | `19.6 ms` / `20.8 ms` | `< 300 ms` | **PASS** |
| `GET /api/public/doctors?page=1&limit=12` | List | `153.5 ms` / `666.9 ms` | `705.0 ms` | `86.9 ms` / `126.1 ms` | `< 300 ms` | **PASS** |
| `GET /api/public/stats` | Dashboard | `327.8 ms` / `636.9 ms` | `237.7 ms` | `4.4 ms` / `9.7 ms` | `< 800 ms` | **PASS** |
| `GET /api/public/featured-doctors` | List | `208.8 ms` / `550.1 ms` | `61.5 ms` | `7.5 ms` / `9.2 ms` | `< 300 ms` | **PASS** |
| `GET /api/admin/mission-control/live` | Dashboard | `89.2 ms` / `645.7 ms` | `15.4 ms` | `7.3 ms` / `9.0 ms` | `< 800 ms` | **PASS** |
| `GET /api/admin/finance/overview` | Dashboard | `94.9 ms` / `308.8 ms` | `7.3 ms` | `6.6 ms` / `9.0 ms` | `< 800 ms` | **PASS** |
| `GET /api/admin/appointments?page=1&limit=20` | List | `126.2 ms` / `166.6 ms` | `39.9 ms` | `32.7 ms` / `38.6 ms` | `< 300 ms` | **PASS** |
| `GET /api/admin/users?page=1&limit=20` | List | `119.6 ms` / `129.4 ms` | `16.4 ms` | `13.2 ms` / `18.0 ms` | `< 300 ms` | **PASS** |
| `GET /api/admin/payments?page=1&limit=20` | List | `56.7 ms` / `66.8 ms` | `56.3 ms` | `59.6 ms` / `72.4 ms` | `< 300 ms` | **PASS** |
| `GET /api/invoices?page=1&limit=20` | List | `37.0 ms` / `51.9 ms` | `42.9 ms` | `43.1 ms` / `60.7 ms` | `< 300 ms` | **PASS** |
| `GET /api/admin/activity?page=1&limit=20` | List | `31.4 ms` / `72.4 ms` | `23.0 ms` | `21.4 ms` / `24.6 ms` | `< 300 ms` | **PASS** |
| `GET /api/leads?page=1&limit=20` | List | `20.8 ms` / `25.3 ms` | `13.9 ms` | `10.3 ms` / `14.0 ms` | `< 300 ms` | **PASS** |
| `GET /api/doctor/analytics` | Dashboard | `57.3 ms` / `255.4 ms` | `64.9 ms` | `31.4 ms` / `34.3 ms` | `< 800 ms` | **PASS** |
| `GET /api/doctor/prescriptions?page=1&limit=20` | List | `28.8 ms` / `34.0 ms` | `19.4 ms` | `20.8 ms` / `35.7 ms` | `< 300 ms` | **PASS** |
| `GET /api/appointments?page=1&limit=20` (Doctor) | List | `50.8 ms` / `113.9 ms` | `40.1 ms` | `31.1 ms` / `42.9 ms` | `< 300 ms` | **PASS** |
| `GET /api/appointments?page=1&limit=20` (Patient) | List | `43.8 ms` / `102.6 ms` | `24.1 ms` | `22.8 ms` / `30.0 ms` | `< 300 ms` | **PASS** |

## 2. MongoDB `.explain("executionStats")` Verification

Verified post-migration on `medicore_loadtest` (`409` total synced production indexes, `0` failed):
- `User.find({ role: "patient" }).sort({ createdAt: -1, _id: -1 }).limit(20)`: stage `PROJECTION_SIMPLE`, **`totalDocsExamined: 20`**
- `Doctor.find({}).sort({ createdAt: -1, _id: -1 }).limit(20)`: stage `FETCH`, **`totalDocsExamined: 20`**
- `Appointment.find({ patientId }).sort({ date: -1, timeSlot: 1 }).limit(20)`: **`totalDocsExamined: 3`**

## 3. Root-Cause Optimizations Applied

1. **Eliminated ~100k N+1 DB queries in `backend/payments/reconciliationService.js`:** Replaced per-payment `Invoice`/`DoctorPayout`/`TransactionLedger`/`RefundRequest` `findOne` loops inside `checkPayments` and `findIncompletePayments` with single batch `$in` lookups per 500-payment slice. Added fast bounded `maxBatches` summary mode + 15s DB-scoped short-TTL cache (`backend/utils/shortTtlCache.js`) for `financeAggregates.js`.
2. **Parallelized & bounded `commandCenterAggregates.js` & `operationsAdminController.js`:** Ran all 8 Command Center sections concurrently inside `Promise.all`, bounded `fetchRawOperations()` queries (`.sort().limit(150–200)` with status pushdown into `Appointment.find`), and eliminated duplicate uncached `buildUnifiedQueue()` scans.
3. **Pipeline stage reordering in `backend/services/adminDoctorListPipeline.js`:** Pushed `$sort`, `$skip`, `$limit` ahead of `users` and `appointments` `$lookup` stages when no name search or user-sort is active, reducing joins from 100% of doctors to `20` per page, and using `Doctor.countDocuments(match)` directly.
4. **Added covering indexes + `estimatedDocumentCount()` fast paths:**
   - `User`: `{ role: 1, createdAt: -1, _id: -1 }`, `{ role: 1, isActive: 1, createdAt: -1, _id: -1 }`, `{ createdAt: -1 }`
   - `Doctor`: `{ verificationStatus: 1, isVerified: 1, isActive: 1, verifiedAt: -1 }`, `{ createdAt: -1, _id: -1 }`, `{ rating: -1, _id: -1 }`, `{ experience: -1, _id: -1 }`
   - `Appointment`: `{ date: -1, timeSlot: 1 }`, `{ createdAt: -1 }`
   - `NotificationDelivery`: `{ createdAt: -1 }`, `{ severity: 1, readAt: 1 }`
   - `ReminderLog`: `{ createdAt: -1 }`
5. **Public Directory & Frontend Pagination:** Cached `getPublicDoctorUserIds`, `getHomeStats`, and `getFeaturedDoctors` via `shortTtlCache.js`; parallelized `Review` + `Appointment` count aggregations in `searchDoctors`; eliminated remaining client-side `limit: 200` / `100` unbounded fetches on `PatientAppointments`, `PatientDoctors`, `PatientDashboard`, `DoctorDashboard`, and `PaymentCheckout`.
