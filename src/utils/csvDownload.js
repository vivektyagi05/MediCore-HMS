import { adminApi } from "../api/adminApi";
import { getApiErrorMessage } from "../api/axios";

/**
 * Triggers a streaming CSV export through the canonical /api/admin/exports endpoint
 * with current filters preserved and formula-injection escaping handled server-side.
 */
export async function downloadAdminCsvExport({ resource, filters = {}, toast }) {
  try {
    const params = { resource, format: "csv" };
    if (filters.status) params.status = filters.status;
    if (filters.dateFrom) params.from = filters.dateFrom;
    if (filters.dateTo) params.to = filters.dateTo;
    const blob = await adminApi.exportData(params);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `medicore-${resource}-export.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast?.success?.(`${resource} CSV exported.`);
  } catch (err) {
    toast?.error?.(getApiErrorMessage(err) || "Failed to export CSV");
  }
}
