# MediCore HMS — HL7 FHIR R4 & ABDM Interoperability Specification

## 1. HL7 FHIR R4 Resource Mapping Coverage
| Resource | MediCore Source | Terminology Standards | Endpoint |
| :--- | :--- | :--- | :--- |
| `Patient` | `User` (`patientProfile`, ABHA identifier) | HL7 AdministrativeGender, ABDM Health ID URI | `GET /api/interop/fhir/Patient/:patientId` |
| `Appointment` | `Appointment` | FHIR R4 AppointmentStatus mapping | `GET /api/interop/fhir/Appointment/:appointmentId` |
| `Encounter` | `Appointment` / `Admission` / `EmergencyVisit` | `v3-ActCode` (`AMB`, `VR`, `EMER`, `IMP`) | `GET /api/interop/fhir/Patient/:patientId/$everything` |
| `Observation` | `NursingRecord` (vitals) & `DiagnosticReport.findings` | LOINC (`8480-6`, `8462-4`, `8867-4`, `2708-6`, `718-7`, etc.), UCUM | Included in Bundle & DiagnosticReport |
| `DiagnosticReport` | `DiagnosticReport` + `LabOrder` | `v2-0074` (`LAB`), `v3-ObservationInterpretation` (`N`, `L`, `H`, `AA`) | `GET /api/interop/fhir/DiagnosticReport/:reportId` |
| `Bundle` | Aggregated consented patient export | FHIR R4 `collection` Bundle + validator | `GET /api/interop/fhir/Patient/:patientId/$everything` |

## 2. Consent-Aware Exchange
- Implemented via `InteroperabilityConsent` (`active` | `revoked` | `expired`, explicit `resourceTypes`, `validUntil`, `purposeOfUse`, and `auditTrail`).
- Patients may access/export their own FHIR resources directly (`patient_self`).
- Staff/Doctors performing cross-facility/interoperability exports must hold an active `InteroperabilityConsent` covering the requested FHIR `resourceType` (unless audited `super_admin` clinical governance lookup).
- Every `$everything` export records an entry in `AdminActivityLog` (`fhir_bundle_exported`).

## 3. ABDM (Ayushman Bharat Digital Mission) Boundary
- MediCore implements **offline boundary adapters** in `backend/interop/abdmBoundaryService.js`:
  - M1: ABHA address syntax validation (`<handle>@abdm` / `@sbx` / `@ndhm`).
  - M2/M3: Consented FHIR R4 HIP Care-Context Bundle packaging (`DiagnosticReport`, `Prescription`, `DischargeSummary`, `OPConsultation`, `WellnessRecord`).
- **Live ABDM Gateway Status:** Unless `ABDM_CLIENT_ID`, `ABDM_CLIENT_SECRET`, and `ABDM_GATEWAY_URL` are supplied and tested against NHA ABDM sandbox infrastructure, `/api/interop/abdm/capabilities` explicitly reports `mode: "offline_boundary"`. MediCore claims **zero** ABDM production/sandbox certification until external credential verification passes.
