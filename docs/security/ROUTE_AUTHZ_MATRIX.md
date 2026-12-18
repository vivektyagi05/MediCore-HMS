# MediCore HMS — Route Authorization & AuthZ Matrix

Auto-generated from live Express router introspection (`backend/routes/mountRegistry.js` + `backend/utils/routeIntrospection.js`).

- **Total Registered API Endpoints:** 647
- **Mandatory AuthN (`protect`):** 603
- **Public / Optional AuthN / Webhook Endpoints:** 44

| Method | Endpoint (`/api` & `/api/v1`) | Domain | AuthN | Allowed Roles | Extra Guards |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | System | public | public | — |
| `GET` | `/api/health/ready` | System | public | public | — |
| `GET` | `/api/health/metrics` | System | required | super_admin | — |
| `POST` | `/api/payments/webhooks/razorpay` | Payments | webhook_hmac | any authenticated | — |
| `POST` | `/api/auth/register` | Auth | none | public | — |
| `POST` | `/api/auth/login` | Auth | none | public | — |
| `POST` | `/api/auth/refresh` | Auth | none | public | — |
| `POST` | `/api/auth/logout` | Auth | required | any authenticated | — |
| `POST` | `/api/auth/logout-all` | Auth | required | any authenticated | — |
| `GET` | `/api/auth/sessions` | Auth | required | any authenticated | — |
| `DELETE` | `/api/auth/sessions/:sessionId` | Auth | required | any authenticated | — |
| `POST` | `/api/auth/verify-email` | Auth | none | public | — |
| `POST` | `/api/auth/resend-verification` | Auth | none | public | — |
| `GET` | `/api/auth/me` | Auth | required | any authenticated | — |
| `POST` | `/api/auth/forgot-password` | Auth | none | public | — |
| `POST` | `/api/auth/verify-password-reset-otp` | Auth | none | public | — |
| `POST` | `/api/auth/reset-password` | Auth | none | public | — |
| `GET` | `/api/files/signed/:token` | Files | optional | any authenticated | — |
| `GET` | `/api/privacy/public-config` | Privacy | none | public | — |
| `GET` | `/api/privacy/preferences` | Privacy | required | any authenticated | — |
| `PUT` | `/api/privacy/preferences` | Privacy | required | any authenticated | — |
| `POST` | `/api/privacy/requests` | Privacy | required | any authenticated | — |
| `GET` | `/api/privacy/requests` | Privacy | required | any authenticated | — |
| `GET` | `/api/privacy/export` | Privacy | required | any authenticated | — |
| `POST` | `/api/privacy/grievance` | Privacy | none | public | — |
| `POST` | `/api/leads` | Leads | optional | any authenticated | — |
| `GET` | `/api/leads` | Leads | required | super_admin | — |
| `POST` | `/api/leads/bulk-status` | Leads | required | super_admin | — |
| `GET` | `/api/leads/:id` | Leads | required | super_admin | — |
| `POST` | `/api/leads/:id/assign` | Leads | required | super_admin | — |
| `POST` | `/api/leads/:id/priority` | Leads | required | super_admin | — |
| `POST` | `/api/leads/:id/status` | Leads | required | super_admin | — |
| `POST` | `/api/leads/:id/notes` | Leads | required | super_admin | — |
| `POST` | `/api/ai/symptoms/analyze` | AI | required | patient | — |
| `GET` | `/api/ai/doctors/recommend` | AI | required | patient, super_admin | — |
| `POST` | `/api/ai/appointments/suggest-slots` | AI | required | patient, super_admin | — |
| `GET` | `/api/ai/search` | AI | required | any authenticated | — |
| `POST` | `/api/ai/chatbot` | AI | required | any authenticated | — |
| `GET` | `/api/ai/insights` | AI | required | super_admin | — |
| `POST` | `/api/ai/insights/generate` | AI | required | super_admin | — |
| `GET` | `/api/ai/predictions` | AI | required | super_admin | — |
| `GET` | `/api/ai/schedule/optimization` | AI | required | super_admin | — |
| `POST` | `/api/ai/automation/run` | AI | required | super_admin | — |
| `GET` | `/api/ai/automation/reminders` | AI | required | any authenticated | — |
| `GET` | `/api/ai/system-health` | AI | required | super_admin | — |
| `POST` | `/api/ai/assist/consultation-summary` | AI Assist | required | doctor | — |
| `POST` | `/api/ai/assist/clinical-note` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/patients/:patientId/brief` | AI Assist | required | doctor | — |
| `POST` | `/api/ai/assist/patients/:patientId/copilot` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/prescriptions/:prescriptionId/follow-up-suggestion` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/prescriptions/:prescriptionId/patient-education` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/appointments/:appointmentId/consultation-assistant` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/schedule/optimization` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/documents/suggestions` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/doctor/reviews/summary` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/doctor/revenue/insights` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/doctor/reputation/advisor` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/doctor/business/advisor` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/doctor/practice/profile-review` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/doctor/practice/verification-advisor` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/doctor/practice/growth-advisor` | AI Assist | required | doctor | — |
| `GET` | `/api/ai/assist/doctor/practice/missing-fields-advisor` | AI Assist | required | doctor | — |
| `POST` | `/api/ai/assist/prescriptions/:prescriptionId/explain` | AI Assist | required | patient | — |
| `POST` | `/api/ai/assist/documents/:reportId/summarize` | AI Assist | required | patient | — |
| `POST` | `/api/ai/assist/appointments/:appointmentId/prep` | AI Assist | required | patient | — |
| `POST` | `/api/ai/assist/payments/:paymentId/explain` | AI Assist | required | patient | — |
| `POST` | `/api/ai/assist/invoices/:invoiceId/explain` | AI Assist | required | patient | — |
| `POST` | `/api/ai/assist/refunds/:refundRequestId/explain` | AI Assist | required | patient | — |
| `GET` | `/api/ai/assist/expense-summary` | AI Assist | required | patient | — |
| `GET` | `/api/ai/assist/family/insights` | AI Assist | required | patient | — |
| `POST` | `/api/ai/assist/insurance/:insuranceId/explain` | AI Assist | required | patient | — |
| `GET` | `/api/ai/assist/insurance/:insuranceId/eligibility` | AI Assist | required | patient | — |
| `GET` | `/api/ai/assist/health-profile/review` | AI Assist | required | patient | — |
| `GET` | `/api/ai/assist/health-journey/summary` | AI Assist | required | patient | — |
| `POST` | `/api/ai/assist/communications/draft` | AI Assist | required | any authenticated | — |
| `POST` | `/api/ai/assist/drafts/:draftId/approve` | AI Assist | required | any authenticated | — |
| `POST` | `/api/ai/assist/drafts/:draftId/discard` | AI Assist | required | any authenticated | — |
| `GET` | `/api/ai/assist/drafts` | AI Assist | required | any authenticated | — |
| `GET` | `/api/ai/assist/tools` | AI Assist | required | any authenticated | — |
| `POST` | `/api/ai/assist/tools/invoke` | AI Assist | required | any authenticated | — |
| `GET` | `/api/ai/assist/rag/search` | AI Assist | required | any authenticated | — |
| `GET` | `/api/ai/assist/multi-hospital/insights` | AI Assist | required | super_admin, staff, doctor | — |
| `GET` | `/api/ai/assist/admin/brief` | AI Assist | required | super_admin | — |
| `GET` | `/api/ai/assist/admin/review-sentiment` | AI Assist | required | super_admin | — |
| `GET` | `/api/ai/assist/admin/patients/:patientId/operational-summary` | AI Assist | required | super_admin | — |
| `GET` | `/api/ai/assist/workflow/suggestions` | AI Assist | required | any authenticated | — |
| `GET` | `/api/ai/assist/search` | AI Assist | required | any authenticated | — |
| `GET` | `/api/doctors` | Doctors | none | public | — |
| `GET` | `/api/doctors/patients` | Doctors | required | doctor | approvedDoctor |
| `POST` | `/api/doctors` | Doctors | required | super_admin | — |
| `PUT` | `/api/doctors/:id` | Doctors | required | super_admin | — |
| `DELETE` | `/api/doctors/:id` | Doctors | required | super_admin | — |
| `GET` | `/api/doctors/pending` | Doctors | required | super_admin | — |
| `PUT` | `/api/doctors/:id/approve` | Doctors | required | super_admin | — |
| `PUT` | `/api/doctors/:id/reject` | Doctors | required | super_admin | — |
| `PUT` | `/api/doctors/:doctorId/documents/:documentId/verify` | Doctors | required | super_admin | — |
| `GET` | `/api/doctors/reviews` | Doctors | required | doctor | approvedDoctor |
| `PATCH` | `/api/doctors/reviews/:id/reply` | Doctors | required | doctor | approvedDoctor |
| `GET` | `/api/doctors/earnings` | Doctors | required | doctor | approvedDoctor |
| `GET` | `/api/doctors/payouts` | Doctors | required | doctor | approvedDoctor |
| `GET` | `/api/doctors/earnings/attention` | Doctors | required | doctor | approvedDoctor |
| `GET` | `/api/doctors/earnings/reconciliation` | Doctors | required | doctor | approvedDoctor |
| `GET` | `/api/doctors/earnings/position` | Doctors | required | doctor | approvedDoctor |
| `POST` | `/api/doctors/refund-reviews` | Doctors | required | doctor | approvedDoctor |
| `GET` | `/api/doctors/refund-reviews` | Doctors | required | doctor | approvedDoctor |
| `GET` | `/api/doctors/withdrawals/balance` | Doctors | required | doctor | approvedDoctor |
| `POST` | `/api/doctors/withdrawals` | Doctors | required | doctor | approvedDoctor |
| `GET` | `/api/doctors/withdrawals` | Doctors | required | doctor | approvedDoctor |
| `GET` | `/api/doctors/withdrawals/:id` | Doctors | required | doctor | approvedDoctor |
| `PATCH` | `/api/doctors/reviews/:id/pin` | Doctors | required | doctor | approvedDoctor |
| `GET` | `/api/doctors/business/overview` | Doctors | required | doctor | approvedDoctor |
| `GET` | `/api/public/seo/home` | Public | none | public | — |
| `GET` | `/api/public/stats` | Public | none | public | — |
| `GET` | `/api/public/featured-doctors` | Public | none | public | — |
| `GET` | `/api/public/search-meta` | Public | none | public | — |
| `GET` | `/api/public/doctor-coverage` | Public | none | public | — |
| `GET` | `/api/public/next-availability` | Public | none | public | — |
| `GET` | `/api/public/doctor-availability` | Public | none | public | — |
| `GET` | `/api/public/specialties` | Public | none | public | — |
| `GET` | `/api/public/doctors` | Public | none | public | — |
| `GET` | `/api/public/doctors/compare` | Public | none | public | — |
| `GET` | `/api/public/doctors/:id` | Public | none | public | — |
| `GET` | `/api/public/doctors/:id/reviews` | Public | none | public | — |
| `GET` | `/api/public/doctors/:id/similar` | Public | none | public | — |
| `GET` | `/api/public/testimonials` | Public | none | public | — |
| `GET` | `/api/public/services/categories` | Public | none | public | — |
| `GET` | `/api/public/services` | Public | none | public | — |
| `GET` | `/api/public/services/:slug` | Public | none | public | — |
| `GET` | `/api/public/articles/categories` | Public | none | public | — |
| `GET` | `/api/public/articles/:slug` | Public | none | public | — |
| `GET` | `/api/public/articles` | Public | none | public | — |
| `GET` | `/api/public/hospital-info` | Public | none | public | — |
| `GET` | `/api/public/facilities` | Public | none | public | — |
| `GET` | `/api/public/facilities/:facilityId/blueprint` | Public | none | public | — |
| `GET` | `/api/public/doctor/profile-strength` | Public | required | doctor | — |
| `GET` | `/api/public/doctor/reputation` | Public | required | doctor | — |
| `GET` | `/api/hospitals/organizations` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `POST` | `/api/hospitals/organizations` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `PATCH` | `/api/hospitals/organizations/:id` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `GET` | `/api/hospitals/list` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `POST` | `/api/hospitals` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `PATCH` | `/api/hospitals/:id` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `GET` | `/api/hospitals/:hospitalId/tree` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `GET` | `/api/hospitals/facilities` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `POST` | `/api/hospitals/facilities` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `PATCH` | `/api/hospitals/facilities/:id` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `GET` | `/api/hospitals/facilities/:facilityId/blueprint` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `GET` | `/api/hospitals/branches` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `POST` | `/api/hospitals/branches` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `GET` | `/api/hospitals/departments` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `POST` | `/api/hospitals/departments` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `GET` | `/api/hospitals/wards` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `POST` | `/api/hospitals/wards` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `GET` | `/api/hospitals/rooms` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `POST` | `/api/hospitals/rooms` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `PATCH` | `/api/hospitals/rooms/:id` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `GET` | `/api/hospitals/beds` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `POST` | `/api/hospitals/beds` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `PATCH` | `/api/hospitals/beds/:id` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `GET` | `/api/hospitals/staff-memberships` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `POST` | `/api/hospitals/staff-memberships` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `PATCH` | `/api/hospitals/staff-memberships/:id/revoke` | Multi-Hospital | required | super_admin, staff, doctor | — |
| `GET` | `/api/clinical-ops/directory/lookup` | Clinical Ops | required | super_admin, staff, doctor | — |
| `GET` | `/api/clinical-ops/queue` | Clinical Ops | required | super_admin, staff, doctor | — |
| `POST` | `/api/clinical-ops/queue/check-in` | Clinical Ops | required | super_admin, staff, doctor | — |
| `PATCH` | `/api/clinical-ops/queue/:id/status` | Clinical Ops | required | super_admin, staff, doctor | — |
| `GET` | `/api/clinical-ops/emergency` | Clinical Ops | required | super_admin, staff, doctor | — |
| `POST` | `/api/clinical-ops/emergency` | Clinical Ops | required | super_admin, staff, doctor | — |
| `PATCH` | `/api/clinical-ops/emergency/:id/triage` | Clinical Ops | required | super_admin, staff, doctor | — |
| `PATCH` | `/api/clinical-ops/emergency/:id/status` | Clinical Ops | required | super_admin, staff, doctor | — |
| `GET` | `/api/clinical-ops/admissions` | Clinical Ops | required | super_admin, staff, doctor, patient | — |
| `POST` | `/api/clinical-ops/admissions` | Clinical Ops | required | super_admin, staff, doctor | — |
| `PATCH` | `/api/clinical-ops/admissions/:id/transfer-bed` | Clinical Ops | required | super_admin, staff, doctor | — |
| `PATCH` | `/api/clinical-ops/admissions/:id/discharge` | Clinical Ops | required | super_admin, staff, doctor | — |
| `GET` | `/api/clinical-ops/nursing` | Clinical Ops | required | super_admin, staff, doctor, patient | — |
| `POST` | `/api/clinical-ops/nursing` | Clinical Ops | required | super_admin, staff, doctor | — |
| `GET` | `/api/clinical-ops/lab/catalog` | Clinical Ops | required | super_admin, staff, doctor, patient | — |
| `POST` | `/api/clinical-ops/lab/catalog` | Clinical Ops | required | super_admin, staff, doctor | — |
| `GET` | `/api/clinical-ops/lab/orders` | Clinical Ops | required | super_admin, staff, doctor, patient | — |
| `POST` | `/api/clinical-ops/lab/orders` | Clinical Ops | required | super_admin, staff, doctor | — |
| `PATCH` | `/api/clinical-ops/lab/orders/:id/status` | Clinical Ops | required | super_admin, staff, doctor | — |
| `POST` | `/api/clinical-ops/lab/orders/:orderId/report` | Clinical Ops | required | super_admin, staff, doctor | — |
| `GET` | `/api/clinical-ops/lab/orders/:orderId/report` | Clinical Ops | required | super_admin, staff, doctor, patient | — |
| `GET` | `/api/clinical-ops/pharmacy/inventory` | Clinical Ops | required | super_admin, staff, doctor | — |
| `POST` | `/api/clinical-ops/pharmacy/inventory` | Clinical Ops | required | super_admin, staff, doctor | — |
| `GET` | `/api/clinical-ops/pharmacy/dispenses` | Clinical Ops | required | super_admin, staff, doctor, patient | — |
| `POST` | `/api/clinical-ops/pharmacy/dispenses` | Clinical Ops | required | super_admin, staff, doctor | — |
| `GET` | `/api/interop/fhir/metadata` | Interoperability | none | public | — |
| `GET` | `/api/interop/fhir/Patient/:patientId` | Interoperability | required | patient, doctor, staff, super_admin | — |
| `GET` | `/api/interop/fhir/Appointment/:appointmentId` | Interoperability | required | patient, doctor, staff, super_admin | — |
| `GET` | `/api/interop/fhir/DiagnosticReport/:reportId` | Interoperability | required | patient, doctor, staff, super_admin | — |
| `GET` | `/api/interop/fhir/Patient/:patientId/$everything` | Interoperability | required | patient, doctor, staff, super_admin | — |
| `POST` | `/api/interop/fhir/$validate` | Interoperability | required | patient, doctor, staff, super_admin | — |
| `GET` | `/api/interop/consents` | Interoperability | required | patient, doctor, staff, super_admin | — |
| `POST` | `/api/interop/consents` | Interoperability | required | patient, doctor, staff, super_admin | — |
| `PATCH` | `/api/interop/consents/:id/revoke` | Interoperability | required | patient, doctor, staff, super_admin | — |
| `GET` | `/api/interop/abdm/capabilities` | Interoperability | required | patient, doctor, staff, super_admin | — |
| `POST` | `/api/interop/abdm/validate-abha` | Interoperability | required | patient, doctor, staff, super_admin | — |
| `POST` | `/api/interop/abdm/hip/prepare-care-context` | Interoperability | required | patient, doctor, staff, super_admin | — |
| `GET` | `/api/master-data/specializations` | Master Data | none | public | — |
| `GET` | `/api/master-data/states` | Master Data | none | public | — |
| `GET` | `/api/master-data/districts` | Master Data | none | public | — |
| `GET` | `/api/master-data/cities` | Master Data | none | public | — |
| `GET` | `/api/doctor/prescriptions` | Doctor Workflow | required | doctor | approvedDoctor |
| `POST` | `/api/doctor/prescriptions` | Doctor Workflow | required | doctor | approvedDoctor |
| `PUT` | `/api/doctor/prescriptions/:id` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/prescriptions/:id/download` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/notes` | Doctor Workflow | required | doctor | approvedDoctor |
| `POST` | `/api/doctor/notes` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/history` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/schedule` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/schedule/day` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/schedule/range` | Doctor Workflow | required | doctor | approvedDoctor |
| `POST` | `/api/doctor/patients/:patientId/schedule-follow-up` | Doctor Workflow | required | doctor | approvedDoctor |
| `PUT` | `/api/doctor/schedule` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/leaves` | Doctor Workflow | required | doctor, super_admin | — |
| `POST` | `/api/doctor/leaves` | Doctor Workflow | required | doctor | — |
| `PUT` | `/api/doctor/leaves/:id/status` | Doctor Workflow | required | super_admin | — |
| `GET` | `/api/doctor/documents` | Doctor Workflow | required | doctor | — |
| `POST` | `/api/doctor/documents` | Doctor Workflow | required | doctor | — |
| `DELETE` | `/api/doctor/documents/:id` | Doctor Workflow | required | doctor | — |
| `GET` | `/api/doctor/documents/:id/download` | Doctor Workflow | required | doctor | — |
| `GET` | `/api/doctor/documents/overview` | Doctor Workflow | required | doctor | — |
| `GET` | `/api/doctor/analytics` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/exports` | Doctor Workflow | required | doctor | approvedDoctor |
| `POST` | `/api/doctor/prescriptions/check` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/medicine-templates` | Doctor Workflow | required | doctor | approvedDoctor |
| `POST` | `/api/doctor/medicine-templates` | Doctor Workflow | required | doctor | approvedDoctor |
| `DELETE` | `/api/doctor/medicine-templates/:id` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/favourite-medicines` | Doctor Workflow | required | doctor | approvedDoctor |
| `POST` | `/api/doctor/favourite-medicines` | Doctor Workflow | required | doctor | approvedDoctor |
| `DELETE` | `/api/doctor/favourite-medicines/:id` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/certificates` | Doctor Workflow | required | doctor | approvedDoctor |
| `POST` | `/api/doctor/certificates` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/certificates/:id/download` | Doctor Workflow | required | doctor | approvedDoctor |
| `PUT` | `/api/doctor/certificates/:id/revoke` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/schedule/templates` | Doctor Workflow | required | doctor | approvedDoctor |
| `POST` | `/api/doctor/schedule/templates` | Doctor Workflow | required | doctor | approvedDoctor |
| `DELETE` | `/api/doctor/schedule/templates/:id` | Doctor Workflow | required | doctor | approvedDoctor |
| `POST` | `/api/doctor/schedule/templates/:id/apply` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/patients/:patientId/clinical-profile` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/patients/:patientId/reports` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/patients/:patientId/reports/:reportId/download` | Doctor Workflow | required | doctor | approvedDoctor |
| `PATCH` | `/api/doctor/patients/:patientId/reports/:reportId/review` | Doctor Workflow | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/practice/overview` | Doctor Practice | required | doctor | — |
| `GET` | `/api/doctor/practice/profile-intelligence` | Doctor Practice | required | doctor | — |
| `GET` | `/api/doctor/practice/professional-profile` | Doctor Practice | required | doctor | — |
| `PATCH` | `/api/doctor/practice/professional-profile` | Doctor Practice | required | doctor | — |
| `POST` | `/api/doctor/practice/profile-photo` | Doctor Practice | required | doctor | — |
| `DELETE` | `/api/doctor/practice/profile-photo` | Doctor Practice | required | doctor | — |
| `GET` | `/api/doctor/practice/verification` | Doctor Practice | required | doctor | — |
| `PATCH` | `/api/doctor/practice/settings` | Doctor Practice | required | doctor | — |
| `GET` | `/api/doctor/practice/analytics` | Doctor Practice | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/command-center` | Doctor Command | required | doctor | approvedDoctor |
| `PATCH` | `/api/doctor/reports/:reportId/reviewed` | Doctor Command | required | doctor | approvedDoctor |
| `GET` | `/api/doctor/onboarding` | Doctor Onboarding | required | doctor | — |
| `POST` | `/api/doctor/onboarding` | Doctor Onboarding | required | doctor | — |
| `PUT` | `/api/doctor/onboarding` | Doctor Onboarding | required | doctor | — |
| `GET` | `/api/appointments/doctor/today-clinic` | Appointments | required | doctor | — |
| `GET` | `/api/appointments/admin/operations` | Appointments | required | super_admin | — |
| `GET` | `/api/appointments/available-slots` | Appointments | required | patient, super_admin, doctor | — |
| `GET` | `/api/appointments/next-available` | Appointments | required | patient, super_admin, doctor | — |
| `GET` | `/api/appointments/summary` | Appointments | required | doctor, patient | — |
| `POST` | `/api/appointments` | Appointments | required | patient | — |
| `GET` | `/api/appointments/:id` | Appointments | required | super_admin, doctor, patient | — |
| `GET` | `/api/appointments` | Appointments | required | super_admin, doctor, patient | — |
| `PUT` | `/api/appointments/:id/status` | Appointments | required | super_admin, doctor | — |
| `PATCH` | `/api/appointments/:id/cancel` | Appointments | required | patient, doctor | — |
| `PATCH` | `/api/appointments/:id/reschedule` | Appointments | required | patient, doctor, super_admin | — |
| `GET` | `/api/appointments/:id/actions` | Appointments | required | patient, doctor, super_admin | — |
| `POST` | `/api/appointments/:id/check-in` | Appointments | required | patient | — |
| `POST` | `/api/appointments/:id/call` | Appointments | required | doctor | — |
| `POST` | `/api/appointments/:id/no-show` | Appointments | required | doctor, super_admin | — |
| `POST` | `/api/appointments/:id/report-doctor-no-show` | Appointments | required | patient | — |
| `POST` | `/api/appointments/:id/resolve` | Appointments | required | doctor, super_admin | — |
| `GET` | `/api/patient/health-ecosystem/overview` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/reports` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/reports/categories` | Patient Workflow | required | patient | — |
| `POST` | `/api/patient/reports` | Patient Workflow | required | patient | — |
| `PATCH` | `/api/patient/reports/:id` | Patient Workflow | required | patient | — |
| `DELETE` | `/api/patient/reports/:id` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/reports/:id/download` | Patient Workflow | required | patient | — |
| `POST` | `/api/patient/reports/:id/signed-url` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/prescriptions` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/prescriptions/:id/download` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/certificates` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/certificates/:id/download` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/family` | Patient Workflow | required | patient | — |
| `POST` | `/api/patient/family` | Patient Workflow | required | patient | — |
| `PUT` | `/api/patient/family/:id` | Patient Workflow | required | patient | — |
| `DELETE` | `/api/patient/family/:id` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/family/:id/workspace` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/insurance` | Patient Workflow | required | patient | — |
| `POST` | `/api/patient/insurance` | Patient Workflow | required | patient | — |
| `PATCH` | `/api/patient/insurance/:id` | Patient Workflow | required | patient | — |
| `DELETE` | `/api/patient/insurance/:id` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/insurance/:id/download` | Patient Workflow | required | patient | — |
| `POST` | `/api/patient/insurance/:id/signed-url` | Patient Workflow | required | patient | — |
| `POST` | `/api/patient/insurance/:id/claim` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/insurance/:id/utilization` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/reviews` | Patient Workflow | required | patient | — |
| `POST` | `/api/patient/reviews` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/saved-doctors` | Patient Workflow | required | patient | — |
| `POST` | `/api/patient/saved-doctors` | Patient Workflow | required | patient | — |
| `PATCH` | `/api/patient/saved-doctors/:doctorId` | Patient Workflow | required | patient | — |
| `DELETE` | `/api/patient/saved-doctors/:doctorId` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/profile-completion` | Patient Workflow | required | patient | — |
| `PUT` | `/api/patient/profile` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/health-profile` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/health-journey` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/timeline` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/notifications` | Patient Workflow | required | patient | — |
| `GET` | `/api/patient/exports` | Patient Workflow | required | patient | — |
| `POST` | `/api/payments/orders` | Payments | required | patient | — |
| `POST` | `/api/payments/verify` | Payments | required | patient | — |
| `POST` | `/api/payments/test/complete` | Payments | required | patient | — |
| `GET` | `/api/payments/status/:appointmentId` | Payments | required | patient | — |
| `POST` | `/api/payments/:id/retry` | Payments | required | patient | — |
| `GET` | `/api/payments` | Payments | required | super_admin, patient | — |
| `GET` | `/api/payments/summary` | Payments | required | super_admin | — |
| `GET` | `/api/payments/analytics` | Payments | required | super_admin, patient | — |
| `POST` | `/api/finance/coupons/validate` | Finance | required | patient | — |
| `GET` | `/api/finance/coupons` | Finance | required | super_admin | — |
| `POST` | `/api/finance/coupons` | Finance | required | super_admin | — |
| `GET` | `/api/finance/coupons/:id/usage` | Finance | required | super_admin | — |
| `PATCH` | `/api/finance/coupons/:id` | Finance | required | super_admin | — |
| `GET` | `/api/finance/ledger` | Finance | required | super_admin, patient, doctor | — |
| `POST` | `/api/finance/wallet/recharge/orders` | Finance | required | patient | — |
| `POST` | `/api/finance/wallet/recharge/verify` | Finance | required | patient | — |
| `POST` | `/api/finance/wallet/recharge/cancel` | Finance | required | patient | — |
| `GET` | `/api/finance/wallet/recharge/history` | Finance | required | patient | — |
| `GET` | `/api/finance/wallet/recharge/:gatewayOrderId/status` | Finance | required | patient | — |
| `POST` | `/api/finance/payments/retry-due` | Finance | required | super_admin | — |
| `GET` | `/api/finance/reconciliation` | Finance | required | super_admin | — |
| `POST` | `/api/finance/reconciliation/repair` | Finance | required | super_admin | — |
| `GET` | `/api/finance/payouts` | Finance | required | super_admin | — |
| `PATCH` | `/api/finance/payouts/:id/settle` | Finance | required | super_admin | — |
| `GET` | `/api/invoices` | Invoices | required | super_admin, patient, doctor | — |
| `GET` | `/api/invoices/summary` | Invoices | required | super_admin, patient, doctor | — |
| `GET` | `/api/invoices/:id` | Invoices | required | super_admin, patient, doctor | — |
| `GET` | `/api/invoices/:id/download` | Invoices | required | super_admin, patient, doctor | — |
| `GET` | `/api/wallet` | Wallet | required | super_admin, patient | — |
| `GET` | `/api/wallet/analytics` | Wallet | required | super_admin, patient | — |
| `GET` | `/api/refunds` | Refunds | required | super_admin, patient | — |
| `GET` | `/api/refunds/eligibility/:paymentId` | Refunds | required | super_admin, patient | — |
| `GET` | `/api/refunds/requests/:id/detail` | Refunds | required | super_admin, patient | — |
| `POST` | `/api/refunds/requests/:paymentId` | Refunds | required | super_admin, patient | — |
| `POST` | `/api/refunds/report-problem/:paymentId` | Refunds | required | super_admin, patient | — |
| `PATCH` | `/api/refunds/requests/:id/approve` | Refunds | required | super_admin | perm:manage_payments |
| `PATCH` | `/api/refunds/requests/:id/reject` | Refunds | required | super_admin | perm:manage_payments |
| `PATCH` | `/api/refunds/requests/:id/retry` | Refunds | required | super_admin | perm:manage_payments |
| `POST` | `/api/refunds/requests/:id/reconcile` | Refunds | required | super_admin | perm:manage_payments |
| `POST` | `/api/refunds/:paymentId` | Refunds | required | super_admin | perm:manage_payments |
| `GET` | `/api/realtime/notifications` | Realtime | required | any authenticated | — |
| `GET` | `/api/realtime/inbox` | Realtime | required | any authenticated | — |
| `PATCH` | `/api/realtime/notifications/:id/read` | Realtime | required | any authenticated | — |
| `GET` | `/api/realtime/presence` | Realtime | required | any authenticated | — |
| `GET` | `/api/realtime/chat/conversations` | Realtime | required | any authenticated | — |
| `GET` | `/api/realtime/chat/contacts` | Realtime | required | any authenticated | — |
| `GET` | `/api/realtime/chat/unread-count` | Realtime | required | any authenticated | — |
| `GET` | `/api/realtime/chat/messages/:messageId/attachment` | Realtime | required | any authenticated | — |
| `GET` | `/api/realtime/chat/:userId` | Realtime | required | any authenticated | — |
| `GET` | `/api/realtime/chat/:userId/sync` | Realtime | required | any authenticated | — |
| `POST` | `/api/realtime/chat/:userId/messages` | Realtime | required | any authenticated | — |
| `POST` | `/api/realtime/chat/:userId/attachments` | Realtime | required | any authenticated | — |
| `POST` | `/api/realtime/chat/:userId/read` | Realtime | required | any authenticated | — |
| `POST` | `/api/realtime/chat/:userId/delivered` | Realtime | required | any authenticated | — |
| `GET` | `/api/admin/services/categories` | Admin Services | required | super_admin | — |
| `GET` | `/api/admin/services/stats` | Admin Services | required | super_admin | — |
| `GET` | `/api/admin/services` | Admin Services | required | super_admin | — |
| `GET` | `/api/admin/services/:id` | Admin Services | required | super_admin | — |
| `POST` | `/api/admin/services` | Admin Services | required | super_admin | perm:manage_services |
| `PUT` | `/api/admin/services/:id` | Admin Services | required | super_admin | perm:manage_services |
| `POST` | `/api/admin/services/:id/publish` | Admin Services | required | super_admin | perm:manage_services |
| `POST` | `/api/admin/services/:id/archive` | Admin Services | required | super_admin | perm:manage_services |
| `DELETE` | `/api/admin/services/:id` | Admin Services | required | super_admin | perm:manage_services |
| `GET` | `/api/admin/doctors/stats` | Admin Doctors | required | super_admin | — |
| `GET` | `/api/admin/doctors/eligible-users` | Admin Doctors | required | super_admin | — |
| `GET` | `/api/admin/doctors` | Admin Doctors | required | super_admin | — |
| `GET` | `/api/admin/doctors/:id` | Admin Doctors | required | super_admin | — |
| `GET` | `/api/admin/doctors/:id/earnings` | Admin Doctors | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/doctors/:doctorId/documents/:documentId/download` | Admin Doctors | required | super_admin | — |
| `GET` | `/api/admin/appointments/summary` | Admin Appointments | required | super_admin | — |
| `GET` | `/api/admin/appointments` | Admin Appointments | required | super_admin | — |
| `GET` | `/api/admin/appointments/:id` | Admin Appointments | required | super_admin | — |
| `PATCH` | `/api/admin/appointments/:id/cancel` | Admin Appointments | required | super_admin | — |
| `GET` | `/api/admin/settings` | Admin Settings | required | super_admin | — |
| `PUT` | `/api/admin/settings` | Admin Settings | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/permissions` | Admin Permissions | required | super_admin | perm:manage_admins |
| `PUT` | `/api/admin/permissions/:role` | Admin Permissions | required | super_admin | perm:manage_admins |
| `GET` | `/api/admin/permissions/hierarchy/admins` | Admin Permissions | required | super_admin | perm:manage_admins |
| `PUT` | `/api/admin/permissions/hierarchy/admins/:id` | Admin Permissions | required | super_admin | perm:manage_admins |
| `GET` | `/api/admin/cms` | Admin CMS | required | super_admin | — |
| `GET` | `/api/admin/cms/:id` | Admin CMS | required | super_admin | — |
| `GET` | `/api/admin/cms/:id/preview` | Admin CMS | required | super_admin | perm:manage_cms |
| `POST` | `/api/admin/cms/banner` | Admin CMS | required | super_admin | perm:manage_cms |
| `POST` | `/api/admin/cms` | Admin CMS | required | super_admin | perm:manage_cms |
| `PUT` | `/api/admin/cms/:id` | Admin CMS | required | super_admin | perm:manage_cms |
| `POST` | `/api/admin/cms/:id/publish` | Admin CMS | required | super_admin | perm:manage_cms |
| `POST` | `/api/admin/cms/:id/archive` | Admin CMS | required | super_admin | perm:manage_cms |
| `DELETE` | `/api/admin/cms/:id` | Admin CMS | required | super_admin | perm:manage_cms |
| `GET` | `/api/admin/features` | Admin Features | required | super_admin | — |
| `PUT` | `/api/admin/features/:key` | Admin Features | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/activity` | Admin Activity | required | super_admin | — |
| `GET` | `/api/admin/overview` | Admin Overview | required | super_admin | — |
| `GET` | `/api/admin/overview/analytics` | Admin Overview | required | super_admin | — |
| `GET` | `/api/admin/mission-control/dashboard` | Admin Mission Control | required | super_admin | — |
| `GET` | `/api/admin/mission-control/live` | Admin Mission Control | required | super_admin | — |
| `GET` | `/api/admin/mission-control/alerts` | Admin Mission Control | required | super_admin | — |
| `GET` | `/api/admin/command-center` | Admin Command Center | required | super_admin | — |
| `GET` | `/api/admin/command-center/executive-summary` | Admin Command Center | required | super_admin | — |
| `GET` | `/api/admin/platform-health` | Admin Platform Health | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/platform-health/infrastructure` | Admin Platform Health | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/platform-health/operational` | Admin Platform Health | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/platform-health/operations-queue` | Admin Platform Health | required | super_admin | — |
| `GET` | `/api/admin/widgets/registry` | Admin Widgets | required | super_admin | — |
| `GET` | `/api/admin/widgets/:key` | Admin Widgets | required | super_admin | — |
| `GET` | `/api/admin/executive-actions/action-center` | Admin Executive | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/executive-actions/recommendations` | Admin Executive | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/executive-actions/decisions` | Admin Executive | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/executive-actions/timeline` | Admin Executive | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/executive-actions/business-rules` | Admin Executive | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/executive-actions/explain/:metricKey` | Admin Executive | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/executive-actions/broadcast` | Admin Executive | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/executive-actions/registrations/pause` | Admin Executive | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/operations/queue` | Admin Operations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/operations/business-rules` | Admin Operations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/operations/workflow-registry` | Admin Operations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/operations/workflow-lifecycle` | Admin Operations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/operations/sla-overview` | Admin Operations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/operations/:operationKey` | Admin Operations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/operations/:operationKey/ai-summary` | Admin Operations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/operations/:operationKey/workflow-explain` | Admin Operations | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/operations/:operationKey/claim` | Admin Operations | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/operations/:operationKey/release` | Admin Operations | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/operations/:operationKey/assign` | Admin Operations | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/operations/:operationKey/escalate` | Admin Operations | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/operations/:operationKey/resolve` | Admin Operations | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/operations/:operationKey/cancel` | Admin Operations | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/operations/:operationKey/pin` | Admin Operations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/assignment/workload` | Admin Assignment | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/assignment/conflicts` | Admin Assignment | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/assignment/analytics` | Admin Assignment | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/assignment/business-rules` | Admin Assignment | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/assignment/sweep` | Admin Assignment | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/assignment/ai/workload-advisor` | Admin Assignment | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/assignment/ai/sla-advisor` | Admin Assignment | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/assignment/ai/explain` | Admin Assignment | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/assignment/:operationKey/recommendations` | Admin Assignment | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/assignment/:operationKey/reassignment` | Admin Assignment | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/assignment/:operationKey/ai-recommendation` | Admin Assignment | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/assignment/:operationKey/ai-reassignment` | Admin Assignment | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/automation-studio/home` | Admin Automation | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/automation-studio/triggers` | Admin Automation | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/automation-studio/actions` | Admin Automation | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/automation-studio/templates` | Admin Automation | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/automation-studio/templates/:templateKey/use` | Admin Automation | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/automation-studio/flows` | Admin Automation | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/automation-studio/flows` | Admin Automation | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/automation-studio/flows/:id` | Admin Automation | required | super_admin | perm:manage_settings |
| `PUT` | `/api/admin/automation-studio/flows/:id` | Admin Automation | required | super_admin | perm:manage_settings |
| `DELETE` | `/api/admin/automation-studio/flows/:id` | Admin Automation | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/automation-studio/flows/:id/publish` | Admin Automation | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/automation-studio/flows/:id/archive` | Admin Automation | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/automation-studio/flows/:id/restore` | Admin Automation | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/automation-studio/flows/:id/clone` | Admin Automation | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/automation-studio/flows/:id/rollback` | Admin Automation | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/automation-studio/flows/:id/compare-versions` | Admin Automation | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/automation-studio/flows/:id/pin` | Admin Automation | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/automation-studio/flows/:id/favorite` | Admin Automation | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/automation-studio/flows/:id/simulate` | Admin Automation | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/automation-studio/flows/:id/runs` | Admin Automation | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/automation-studio/flows/:id/inspector` | Admin Automation | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/automation-studio/flows/:id/ai-explain` | Admin Automation | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/automation-studio/flows/:id/ai-advisor` | Admin Automation | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/overview` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/overview/ai-summary` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/executions` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/executions/:id` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/executions/:id/ai-explain` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/flow-health` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/cron-health` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/performance` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/performance/ai-advisor` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/failures` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/failures/ai-explain` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/dependency-fanout` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/retry-queue` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/monitoring/retry-queue/ai-advisor` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/monitoring/retry-queue/:paymentId/resolve` | Admin Monitoring | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/overview` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/overview/ai-summary` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/registry` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/predictions` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/predictions/:predictionId/ai-explain` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/anomalies` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/anomalies/:anomalyId/ai-explain` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/capacity-forecast` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/capacity-forecast/ai-advisor` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/optimization` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/optimization/ai-advisor` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/healing-actions/allowed` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/healing-actions/queue` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/intelligence/healing-actions/ai-advisor` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/intelligence/healing-actions/queue` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/intelligence/healing-actions/:actionLogId/approve` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/intelligence/healing-actions/:actionLogId/reject` | Admin Intelligence | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/command-center` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/registry` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/registry/:processId` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/registry/:processId/ai-explain` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/orchestration/rules` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/orchestration/ai-advisor` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/orchestration/:processId/plan` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/graphs/dependency` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/graphs/approval` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/graphs/automation` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/graphs/failure` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/graphs/all` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/graphs/execution/:processId` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/impact/:processId` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/impact/:processId/ai-explain` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/events/registry` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/events/failed` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process/events/trace/:sourceId` | Admin Process | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-designer/node-registry` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-designer/processes` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-designer/processes` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-designer/processes/:id` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `PUT` | `/api/admin/process-designer/processes/:id` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `DELETE` | `/api/admin/process-designer/processes/:id` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-designer/processes/:id/clone` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-designer/processes/:id/versions` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-designer/processes/:id/compare-versions` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-designer/processes/:id/validate` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-designer/processes/:id/simulate` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-designer/processes/:id/runs` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-designer/processes/:id/impact` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-designer/processes/:id/publish` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-designer/processes/:id/activate` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-designer/processes/:id/pause` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-designer/processes/:id/archive` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-designer/processes/:id/ai-explain` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-designer/processes/:id/ai-simulation-explain` | Admin Process Designer | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/overview` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/cross-process` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes/:key/performance` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes/:key/health` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes/:key/trend` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes/:key/bottlenecks` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes/:key/failures` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes/:key/sla` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `PUT` | `/api/admin/process-analytics/processes/:key/sla-target` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes/:key/versions` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes/:key/version-comparison` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/recommendations` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-analytics/recommendations/detect` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-analytics/recommendations/:id/review` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-analytics/recommendations/:id/propose-version` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-analytics/recommendations/:id/simulate` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-analytics/recommendations/:id/decide` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-analytics/recommendations/:id/mark-implemented` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes/:key/ai-explain` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes/:key/ai-bottleneck-explain` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes/:key/ai-optimization-advisor` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-analytics/processes/:key/ai-version-comparison-explain` | Admin Process Analytics | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-governance/overview` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-governance/approval-queue` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-governance/compliance-matrix` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-governance/exceptions` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-governance/processes/:id` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-governance/processes/:id/audit-timeline` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `PUT` | `/api/admin/process-governance/processes/:id/classification` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-governance/processes/:id/submit-review` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-governance/processes/:id/approve` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-governance/processes/:id/reject` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-governance/processes/:id/request-changes` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-governance/processes/:id/emergency-publish` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/process-governance/processes/:id/exceptions/:exceptionId/resolve` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-governance/processes/:id/ai-explain` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-governance/processes/:id/ai-approval-risk` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-governance/processes/:id/ai-compliance-summary` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/process-governance/processes/:id/ai-change-impact` | Admin Process Governance | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/integrations/edges` | Admin Integrations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/integrations/health` | Admin Integrations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/integrations/connected-disconnected` | Admin Integrations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/integrations/live-traffic` | Admin Integrations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/integrations/dead-events` | Admin Integrations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/integrations/edges/:edgeId/ai-explain` | Admin Integrations | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/exports` | Admin Exports | required | super_admin | perm:export_data |
| `GET` | `/api/admin/users` | Admin Users | required | super_admin | — |
| `GET` | `/api/admin/users/:id` | Admin Users | required | super_admin | — |
| `PUT` | `/api/admin/users/:id` | Admin Users | required | super_admin | — |
| `DELETE` | `/api/admin/users/:id` | Admin Users | required | super_admin | — |
| `PATCH` | `/api/admin/users/:id/status` | Admin Users | required | super_admin | — |
| `GET` | `/api/admin/patients/stats` | Admin Patients | required | super_admin | — |
| `GET` | `/api/admin/patients` | Admin Patients | required | super_admin | — |
| `GET` | `/api/admin/patients/:id` | Admin Patients | required | super_admin | — |
| `GET` | `/api/admin/patients/reports/:reportId/download` | Admin Patients | required | super_admin | — |
| `GET` | `/api/admin/patients/prescriptions/:prescriptionId/download` | Admin Patients | required | super_admin | — |
| `GET` | `/api/admin/payments/summary` | Admin Payments | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/payments` | Admin Payments | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/payments/capture-cases` | Admin Payments | required | super_admin | perm:manage_payments |
| `POST` | `/api/admin/payments/:id/capture-cases/resolve` | Admin Payments | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/payments/wallet-reservations` | Admin Payments | required | super_admin | perm:manage_payments |
| `POST` | `/api/admin/payments/:id/wallet-reservations/resolve` | Admin Payments | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/payments/:id` | Admin Payments | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/refunds/summary` | Admin Refunds | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/refunds/reviews` | Admin Refunds | required | super_admin | perm:manage_payments |
| `POST` | `/api/admin/refunds/reviews/:id/resolve` | Admin Refunds | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/refunds` | Admin Refunds | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/refunds/:id` | Admin Refunds | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/finance/overview` | Admin Finance | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/finance/health` | Admin Finance | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/finance/revenue-trend` | Admin Finance | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/finance/revenue-breakdown` | Admin Finance | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/finance/collections` | Admin Finance | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/finance/reconciliation` | Admin Finance | required | super_admin | perm:manage_payments |
| `POST` | `/api/admin/finance/reconciliation/wallets` | Admin Finance | required | super_admin | perm:manage_payments |
| `POST` | `/api/admin/finance/reconciliation/wallets/:userId` | Admin Finance | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/finance/reconciliation/discrepancies` | Admin Finance | required | super_admin | perm:manage_payments |
| `POST` | `/api/admin/finance/reconciliation/recharges/:id/backfill-ledger` | Admin Finance | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/finance/outbox` | Admin Finance | required | super_admin | perm:manage_payments |
| `POST` | `/api/admin/finance/outbox/:id/requeue` | Admin Finance | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/finance/attention-queue` | Admin Finance | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/finance/activity-timeline` | Admin Finance | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/finance/ai/executive-summary` | Admin Finance | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/withdrawals` | Admin Withdrawals | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/withdrawals/reconcile/:doctorId` | Admin Withdrawals | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/withdrawals/:id` | Admin Withdrawals | required | super_admin | perm:manage_payments |
| `PATCH` | `/api/admin/withdrawals/:id/processing` | Admin Withdrawals | required | super_admin | perm:manage_payments |
| `PATCH` | `/api/admin/withdrawals/:id/complete` | Admin Withdrawals | required | super_admin | perm:manage_payments |
| `PATCH` | `/api/admin/withdrawals/:id/fail` | Admin Withdrawals | required | super_admin | perm:manage_payments |
| `PATCH` | `/api/admin/withdrawals/:id/retry` | Admin Withdrawals | required | super_admin | perm:manage_payments |
| `PATCH` | `/api/admin/withdrawals/:id/cancel` | Admin Withdrawals | required | super_admin | perm:manage_payments |
| `GET` | `/api/admin/jobs` | Admin Jobs | required | super_admin | — |
| `POST` | `/api/admin/jobs/enqueue` | Admin Jobs | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/jobs/process-now` | Admin Jobs | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/jobs/trigger-cron` | Admin Jobs | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/jobs/:id/retry` | Admin Jobs | required | super_admin | perm:manage_settings |
| `POST` | `/api/admin/jobs/:id/cancel` | Admin Jobs | required | super_admin | perm:manage_settings |
| `GET` | `/api/admin/reviews/summary` | Admin Reviews | required | super_admin | — |
| `GET` | `/api/admin/reviews/attention-queue` | Admin Reviews | required | super_admin | — |
| `GET` | `/api/admin/reviews` | Admin Reviews | required | super_admin | — |
| `GET` | `/api/admin/reviews/:id` | Admin Reviews | required | super_admin | — |
| `DELETE` | `/api/admin/reviews/:id` | Admin Reviews | required | super_admin | — |
