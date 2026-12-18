import apiClient from "./axios";

export const interopApi = {
  getCapabilities: () => apiClient.get("/interop/fhir/metadata").then((r) => r.data),
  getPatientBundle: (patientId, consentId = null) =>
    apiClient.get(`/interop/fhir/Patient/${patientId}/$everything`, {
      params: consentId ? { consentId } : {},
    }).then((r) => r.data),
  validateFhirResource: (resource) => apiClient.post("/interop/fhir/$validate", resource).then((r) => r.data),

  getConsents: (params = {}) => apiClient.get("/interop/consents", { params }).then((r) => r.data),
  grantConsent: (payload) => apiClient.post("/interop/consents", payload).then((r) => r.data),
  revokeConsent: (id, note = "") => apiClient.patch(`/interop/consents/${id}/revoke`, { note }).then((r) => r.data),

  getAbdmCapabilities: () => apiClient.get("/interop/abdm/capabilities").then((r) => r.data),
  validateAbha: (abhaAddress) => apiClient.post("/interop/abdm/validate-abha", { abhaAddress }).then((r) => r.data),
  prepareAbdmPackage: (payload) => apiClient.post("/interop/abdm/hip/prepare-care-context", payload).then((r) => r.data),
};
