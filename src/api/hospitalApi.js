import apiClient from "./axios";

export const hospitalApi = {
  getOrganizations: () => apiClient.get("/hospitals/organizations").then((r) => r.data),
  createOrganization: (payload) => apiClient.post("/hospitals/organizations", payload).then((r) => r.data),

  getHospitals: (params = {}) => apiClient.get("/hospitals/list", { params }).then((r) => r.data),
  createHospital: (payload) => apiClient.post("/hospitals", payload).then((r) => r.data),
  getHospitalTree: (hospitalId) => apiClient.get(`/hospitals/${hospitalId}/tree`).then((r) => r.data),

  getFacilities: (params = {}) => apiClient.get("/hospitals/facilities", { params }).then((r) => r.data),
  createFacility: (payload) => apiClient.post("/hospitals/facilities", payload).then((r) => r.data),
  updateFacility: (id, payload) => apiClient.patch(`/hospitals/facilities/${id}`, payload).then((r) => r.data),
  getFacilityBlueprint: (facilityId) => apiClient.get(`/hospitals/facilities/${facilityId}/blueprint`).then((r) => r.data),

  getBranches: (params = {}) => apiClient.get("/hospitals/branches", { params }).then((r) => r.data),
  createBranch: (payload) => apiClient.post("/hospitals/branches", payload).then((r) => r.data),

  getDepartments: (params = {}) => apiClient.get("/hospitals/departments", { params }).then((r) => r.data),
  createDepartment: (payload) => apiClient.post("/hospitals/departments", payload).then((r) => r.data),

  getWards: (params = {}) => apiClient.get("/hospitals/wards", { params }).then((r) => r.data),
  createWard: (payload) => apiClient.post("/hospitals/wards", payload).then((r) => r.data),

  getRooms: (params = {}) => apiClient.get("/hospitals/rooms", { params }).then((r) => r.data),
  createRoom: (payload) => apiClient.post("/hospitals/rooms", payload).then((r) => r.data),
  updateRoom: (id, payload) => apiClient.patch(`/hospitals/rooms/${id}`, payload).then((r) => r.data),

  getBeds: (params = {}) => apiClient.get("/hospitals/beds", { params }).then((r) => r.data),
  createBed: (payload) => apiClient.post("/hospitals/beds", payload).then((r) => r.data),
  updateBed: (id, payload) => apiClient.patch(`/hospitals/beds/${id}`, payload).then((r) => r.data),

  getStaffMemberships: (params = {}) => apiClient.get("/hospitals/staff-memberships", { params }).then((r) => r.data),
  assignStaffMembership: (payload) => apiClient.post("/hospitals/staff-memberships", payload).then((r) => r.data),
  revokeStaffMembership: (id) => apiClient.patch(`/hospitals/staff-memberships/${id}/revoke`).then((r) => r.data),
};
