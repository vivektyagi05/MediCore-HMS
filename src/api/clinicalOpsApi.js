import apiClient from "./axios";

export const clinicalOpsApi = {
  getDirectoryLookup: (params = {}) =>
    apiClient.get("/clinical-ops/directory/lookup", { params }).then((r) => r.data),

  // Reception Queue
  getQueue: (params = {}) => apiClient.get("/clinical-ops/queue", { params }).then((r) => r.data),
  checkIn: (payload) => apiClient.post("/clinical-ops/queue/check-in", payload).then((r) => r.data),
  updateQueueStatus: (id, status, reason = "") =>
    apiClient.patch(`/clinical-ops/queue/${id}/status`, { status, reason }).then((r) => r.data),

  // Emergency & Triage
  getEmergencyVisits: (params = {}) => apiClient.get("/clinical-ops/emergency", { params }).then((r) => r.data),
  registerEmergencyVisit: (payload) => apiClient.post("/clinical-ops/emergency", payload).then((r) => r.data),
  triageEmergencyVisit: (id, payload) =>
    apiClient.patch(`/clinical-ops/emergency/${id}/triage`, payload).then((r) => r.data),
  updateEmergencyStatus: (id, status, note = "") =>
    apiClient.patch(`/clinical-ops/emergency/${id}/status`, { status, note }).then((r) => r.data),

  // IPD Admissions & Nursing
  getAdmissions: (params = {}) => apiClient.get("/clinical-ops/admissions", { params }).then((r) => r.data),
  admitPatient: (payload) => apiClient.post("/clinical-ops/admissions", payload).then((r) => r.data),
  transferBed: (admissionId, targetBedId, reason = "") =>
    apiClient.patch(`/clinical-ops/admissions/${admissionId}/transfer-bed`, { targetBedId, reason }).then((r) => r.data),
  dischargePatient: (admissionId, payload) =>
    apiClient.patch(`/clinical-ops/admissions/${admissionId}/discharge`, payload).then((r) => r.data),
  getNursingRecords: (params = {}) => apiClient.get("/clinical-ops/nursing", { params }).then((r) => r.data),
  createNursingRecord: (payload) => apiClient.post("/clinical-ops/nursing", payload).then((r) => r.data),

  // Laboratory
  getLabCatalog: (params = {}) => apiClient.get("/clinical-ops/lab/catalog", { params }).then((r) => r.data),
  upsertLabTest: (payload) => apiClient.post("/clinical-ops/lab/catalog", payload).then((r) => r.data),
  getLabOrders: (params = {}) => apiClient.get("/clinical-ops/lab/orders", { params }).then((r) => r.data),
  createLabOrder: (payload) => apiClient.post("/clinical-ops/lab/orders", payload).then((r) => r.data),
  updateLabOrderStatus: (id, status, note = "") =>
    apiClient.patch(`/clinical-ops/lab/orders/${id}/status`, { status, note }).then((r) => r.data),
  submitDiagnosticReport: (orderId, payload) =>
    apiClient.post(`/clinical-ops/lab/orders/${orderId}/report`, payload).then((r) => r.data),
  getDiagnosticReport: (orderId) =>
    apiClient.get(`/clinical-ops/lab/orders/${orderId}/report`).then((r) => r.data),

  // Pharmacy
  getInventory: (params = {}) => apiClient.get("/clinical-ops/pharmacy/inventory", { params }).then((r) => r.data),
  upsertInventoryBatch: (payload) => apiClient.post("/clinical-ops/pharmacy/inventory", payload).then((r) => r.data),
  getDispenses: (params = {}) => apiClient.get("/clinical-ops/pharmacy/dispenses", { params }).then((r) => r.data),
  dispenseMedicines: (payload) => apiClient.post("/clinical-ops/pharmacy/dispenses", payload).then((r) => r.data),
};
