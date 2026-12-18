import { useEffect, useState } from "react";
import { FlaskConical, FileCheck2, RefreshCw } from "lucide-react";
import { clinicalOpsApi } from "../../api/clinicalOpsApi";
import { hospitalApi } from "../../api/hospitalApi";
import { getApiErrorMessage } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function LaboratoryWorkspace() {
  const toast = useToast();
  const [facilities, setFacilities] = useState([]);
  const [facilityId, setFacilityId] = useState("");
  const [catalog, setCatalog] = useState([]);
  const [orders, setOrders] = useState([]);
  const [patients, setPatients] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [reportForm, setReportForm] = useState({ parameter: "Hemoglobin", value: "", unit: "g/dL", referenceRange: "13.0-17.0", flag: "normal", impression: "", verify: true });
  const [orderForm, setOrderForm] = useState({ patientId: "", testCode: "", testName: "", priority: "routine" });
  const [orderErrors, setOrderErrors] = useState({});
  const [reportErrors, setReportErrors] = useState({});
  const [isOrdering, setIsOrdering] = useState(false);
  const [isReporting, setIsReporting] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const load = async (facId = facilityId) => {
    setError("");
    try {
      const [facRes, catRes, ordRes, dirRes] = await Promise.all([
        hospitalApi.getFacilities(),
        clinicalOpsApi.getLabCatalog(),
        clinicalOpsApi.getLabOrders(facId ? { facilityId: facId } : {}),
        clinicalOpsApi.getDirectoryLookup(),
      ]);
      const facList = facRes.data || [];
      setFacilities(facList);
      if (!facId && facList[0]?._id) setFacilityId(facList[0]._id);
      setCatalog(catRes.data || []);
      setOrders(ordRes.data || []);
      setPatients(dirRes.data?.patients || []);
    } catch (err) {
      setError(getApiErrorMessage(err) || "Unable to load laboratory data");
    }
  };

  useEffect(() => { load(); }, []);

  const handleOrder = async (e) => {
    e.preventDefault();
    if (isOrdering) return;
    const errs = {};
    if (!facilityId) errs.facilityId = "Select a facility.";
    if (!orderForm.patientId) errs.patientId = "Select a patient.";
    if (!orderForm.testCode.trim()) errs.testCode = "Test code is required.";
    if (!orderForm.testName.trim()) errs.testName = "Test name is required.";
    setOrderErrors(errs);
    if (Object.keys(errs).length) return;
    setError("");
    setIsOrdering(true);
    try {
      await clinicalOpsApi.createLabOrder({
        facilityId,
        patientId: orderForm.patientId,
        priority: orderForm.priority,
        tests: [{ code: orderForm.testCode.trim().toUpperCase(), name: orderForm.testName.trim(), priceInr: 450 }],
      });
      toast.success("Diagnostic lab order created");
      setOrderForm({ patientId: "", testCode: "", testName: "", priority: "routine" });
      setOrderErrors({});
      await load(facilityId);
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Order creation failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsOrdering(false);
    }
  };

  const handleTransition = async (id, status) => {
    if (busyId) return;
    setBusyId(id);
    setError("");
    try {
      await clinicalOpsApi.updateLabOrderStatus(id, status);
      toast.success(`Lab order updated to ${status.replace("_", " ")}`);
      await load(facilityId);
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Lab status update rejected";
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyId("");
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOrderId || isReporting) return;
    const errs = {};
    if (!reportForm.parameter.trim()) errs.parameter = "Parameter is required.";
    if (!String(reportForm.value).trim()) errs.value = "Result value is required.";
    setReportErrors(errs);
    if (Object.keys(errs).length) return;
    setError("");
    setIsReporting(true);
    try {
      await clinicalOpsApi.submitDiagnosticReport(selectedOrderId, {
        findings: [
          {
            parameter: reportForm.parameter.trim(),
            value: String(reportForm.value).trim(),
            unit: reportForm.unit,
            referenceRange: reportForm.referenceRange,
            flag: reportForm.flag,
          },
        ],
        impression: reportForm.impression.trim(),
        verify: reportForm.verify,
      });
      toast.success("Diagnostic report saved & verified");
      setSelectedOrderId("");
      setReportForm((p) => ({ ...p, value: "", impression: "" }));
      setReportErrors({});
      await load(facilityId);
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Diagnostic report failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsReporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">Pathology & Diagnostics</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950">Laboratory Orders & Verified Reports</h1>
        </div>
        <Button variant="secondary" onClick={() => load(facilityId)}><RefreshCw size={15} /> Refresh</Button>
      </div>

      {error && <div className="rounded-control border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-sm font-black text-slate-950"><FlaskConical size={16} /> Diagnostic Orders ({orders.length})</h2>
          <div className="mt-4 divide-y divide-slate-100">
            {orders.map((ord) => (
              <div key={ord._id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
                <div>
                  <p className="font-bold text-slate-950">
                    {ord.orderNumber} · {ord.patientId?.name || "Patient"}
                    <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold uppercase text-slate-700">{ord.priority}</span>
                  </p>
                  <p className="text-xs text-slate-600">
                    Barcode: {ord.sampleBarcode || "—"} · Tests: {(ord.tests || []).map((t) => t.name).join(", ")} · Status: <strong className="uppercase">{ord.status}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ord.status === "ordered" && <Button size="sm" disabled={busyId === ord._id} onClick={() => handleTransition(ord._id, "sample_collected")}>Collect Sample</Button>}
                  {ord.status === "sample_collected" && <Button size="sm" disabled={busyId === ord._id} onClick={() => handleTransition(ord._id, "processing")}>Start Analysis</Button>}
                  {["sample_collected", "processing", "verified"].includes(ord.status) && (
                    <Button size="sm" variant="secondary" disabled={busyId === ord._id} onClick={() => setSelectedOrderId(ord._id)}><FileCheck2 size={14} /> Enter Report</Button>
                  )}
                </div>
              </div>
            ))}
            {orders.length === 0 && <p className="py-6 text-sm text-slate-600">No laboratory orders found.</p>}
          </div>
          {catalog.length > 0 && (
            <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
              Active Test Catalog: {catalog.map((c) => `${c.code} (${c.name})`).join(" · ")}
            </p>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="text-sm font-black text-slate-950">Create Lab Order</h3>
            <form onSubmit={handleOrder} className="mt-3 space-y-2.5" noValidate>
              <select aria-label="Facility" value={facilityId} onChange={(e) => setFacilityId(e.target.value)} className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                {facilities.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
              </select>
              <div>
                <select value={orderForm.patientId} onChange={(e) => setOrderForm((o) => ({ ...o, patientId: e.target.value }))} className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                  <option value="">Select patient...</option>
                  {patients.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.email})</option>)}
                </select>
                {orderErrors.patientId && <p className="mt-1 text-xs font-semibold text-rose-700">{orderErrors.patientId}</p>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input placeholder="Test Code (CBC)" value={orderForm.testCode} onChange={(e) => setOrderForm((o) => ({ ...o, testCode: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                  {orderErrors.testCode && <p className="mt-1 text-xs font-semibold text-rose-700">{orderErrors.testCode}</p>}
                </div>
                <div>
                  <input placeholder="Test Name" value={orderForm.testName} onChange={(e) => setOrderForm((o) => ({ ...o, testName: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                  {orderErrors.testName && <p className="mt-1 text-xs font-semibold text-rose-700">{orderErrors.testName}</p>}
                </div>
              </div>
              <Button type="submit" className="w-full" isLoading={isOrdering} disabled={!facilityId || isOrdering}>Place Lab Order</Button>
            </form>
          </Card>

          {selectedOrderId && (
            <Card className="border-blue-500/30 p-5">
              <h3 className="text-sm font-black text-slate-950">Submit & Verify Diagnostic Report</h3>
              <form onSubmit={handleReportSubmit} className="mt-3 space-y-2.5" noValidate>
                <div>
                  <input placeholder="Parameter (Hemoglobin)" value={reportForm.parameter} onChange={(e) => setReportForm((r) => ({ ...r, parameter: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                  {reportErrors.parameter && <p className="mt-1 text-xs font-semibold text-rose-700">{reportErrors.parameter}</p>}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <input placeholder="Value" value={reportForm.value} onChange={(e) => setReportForm((r) => ({ ...r, value: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                    {reportErrors.value && <p className="mt-1 text-xs font-semibold text-rose-700">{reportErrors.value}</p>}
                  </div>
                  <select value={reportForm.flag} onChange={(e) => setReportForm((r) => ({ ...r, flag: e.target.value }))} className="rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                    <option value="normal">Normal</option>
                    <option value="low">Low</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <textarea rows={2} placeholder="Clinical Impression" value={reportForm.impression} onChange={(e) => setReportForm((r) => ({ ...r, impression: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                <Button type="submit" className="w-full" isLoading={isReporting} disabled={isReporting}>Save & Verify Report</Button>
              </form>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
