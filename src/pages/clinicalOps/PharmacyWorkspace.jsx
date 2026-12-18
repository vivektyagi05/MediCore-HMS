import { useEffect, useState } from "react";
import { PackageCheck, Pill, RefreshCw } from "lucide-react";
import { clinicalOpsApi } from "../../api/clinicalOpsApi";
import { hospitalApi } from "../../api/hospitalApi";
import { getApiErrorMessage } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function PharmacyWorkspace() {
  const toast = useToast();
  const [facilities, setFacilities] = useState([]);
  const [facilityId, setFacilityId] = useState("");
  const [inventory, setInventory] = useState([]);
  const [dispenses, setDispenses] = useState([]);
  const [patients, setPatients] = useState([]);
  const [error, setError] = useState("");
  const [dispenseErrors, setDispenseErrors] = useState({});
  const [batchErrors, setBatchErrors] = useState({});
  const [isDispensing, setIsDispensing] = useState(false);
  const [isSavingBatch, setIsSavingBatch] = useState(false);
  const [batchForm, setBatchForm] = useState({ sku: "", genericName: "", batchNumber: "", expiryDate: "", quantityAvailable: 100, unitPriceInr: 12 });
  const [dispenseForm, setDispenseForm] = useState({ patientId: "", inventoryId: "", quantity: 10, paymentStatus: "pending" });

  const load = async (facId = facilityId) => {
    setError("");
    try {
      const [facRes, invRes, dispRes, dirRes] = await Promise.all([
        hospitalApi.getFacilities(),
        clinicalOpsApi.getInventory(facId ? { facilityId: facId } : {}),
        clinicalOpsApi.getDispenses(facId ? { facilityId: facId } : {}),
        clinicalOpsApi.getDirectoryLookup(),
      ]);
      const facList = facRes.data || [];
      setFacilities(facList);
      if (!facId && facList[0]?._id) setFacilityId(facList[0]._id);
      setInventory(invRes.data || []);
      setDispenses(dispRes.data || []);
      setPatients(dirRes.data?.patients || []);
    } catch (err) {
      setError(getApiErrorMessage(err) || "Unable to load pharmacy data");
    }
  };

  useEffect(() => { load(); }, []);

  const handleBatchSave = async (e) => {
    e.preventDefault();
    if (isSavingBatch) return;
    const errs = {};
    if (!batchForm.sku.trim()) errs.sku = "SKU is required.";
    if (!batchForm.batchNumber.trim()) errs.batchNumber = "Batch # is required.";
    if (!batchForm.genericName.trim()) errs.genericName = "Generic name is required.";
    if (!batchForm.expiryDate) errs.expiryDate = "Expiry date is required.";
    setBatchErrors(errs);
    if (Object.keys(errs).length) return;
    setError("");
    setIsSavingBatch(true);
    try {
      await clinicalOpsApi.upsertInventoryBatch({
        ...batchForm,
        sku: batchForm.sku.trim(),
        batchNumber: batchForm.batchNumber.trim(),
        genericName: batchForm.genericName.trim(),
        facilityId,
      });
      toast.success("Medicine batch saved to inventory");
      setBatchForm({ sku: "", genericName: "", batchNumber: "", expiryDate: "", quantityAvailable: 100, unitPriceInr: 12 });
      setBatchErrors({});
      await load(facilityId);
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Inventory update failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSavingBatch(false);
    }
  };

  const handleDispense = async (e) => {
    e.preventDefault();
    if (isDispensing) return;
    const errs = {};
    if (!dispenseForm.patientId) errs.patientId = "Select a patient.";
    if (!dispenseForm.inventoryId) errs.inventoryId = "Select a medicine batch.";
    if (!Number(dispenseForm.quantity) || Number(dispenseForm.quantity) < 1) errs.quantity = "Quantity must be >= 1.";
    setDispenseErrors(errs);
    if (Object.keys(errs).length) return;
    setError("");
    setIsDispensing(true);
    try {
      await clinicalOpsApi.dispenseMedicines({
        facilityId,
        patientId: dispenseForm.patientId,
        paymentStatus: dispenseForm.paymentStatus,
        items: [{ inventoryId: dispenseForm.inventoryId, quantity: Number(dispenseForm.quantity) }],
      });
      toast.success("Medicines dispensed and inventory updated");
      setDispenseForm((p) => ({ ...p, patientId: "", quantity: 10 }));
      setDispenseErrors({});
      await load(facilityId);
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Dispense failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsDispensing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">Clinical Pharmacy</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950">Batch Inventory & Atomic Dispensing</h1>
        </div>
        <div className="flex items-center gap-2">
          {facilities.length > 0 && (
            <select aria-label="Facility selector" value={facilityId} onChange={(e) => { setFacilityId(e.target.value); load(e.target.value); }} className="rounded-control border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900">
              {facilities.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
            </select>
          )}
          <Button variant="secondary" onClick={() => load(facilityId)}><RefreshCw size={15} /> Refresh</Button>
        </div>
      </div>

      {error && <div className="rounded-control border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-black text-slate-950"><Pill size={16} /> Active Batches ({inventory.length})</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {inventory.map((item) => {
                const lowStock = item.quantityAvailable <= item.reorderLevel;
                return (
                  <div key={item._id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <p className="font-bold text-slate-900">
                        {item.genericName} <span className="text-xs text-slate-600">({item.sku} · Batch {item.batchNumber})</span>
                      </p>
                      <p className="text-xs text-slate-600">
                        Exp: {new Date(item.expiryDate).toLocaleDateString()} · ₹{item.unitPriceInr}/unit
                      </p>
                    </div>
                    <span className={`rounded px-2 py-0.5 text-xs font-bold ${lowStock ? "bg-amber-100 text-amber-900" : "bg-emerald-50 text-emerald-800"}`}>
                      {item.quantityAvailable} in stock
                    </span>
                  </div>
                );
              })}
              {inventory.length === 0 && <p className="py-6 text-sm text-slate-600">No medicine batches stocked yet.</p>}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-black text-slate-950"><PackageCheck size={16} /> Recent Dispenses</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {dispenses.slice(0, 10).map((d) => (
                <div key={d._id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{d.dispenseNumber} · {d.patientId?.name || "Patient"}</p>
                    <p className="text-slate-600">{(d.items || []).map((i) => `${i.medicineName} x${i.quantity}`).join(", ")}</p>
                  </div>
                  <span className="font-black text-slate-950">₹{d.totalAmountInr}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="text-sm font-black text-slate-950">Dispense Medicine</h3>
            <form onSubmit={handleDispense} className="mt-3 space-y-2.5" noValidate>
              <div>
                <select value={dispenseForm.patientId} onChange={(e) => setDispenseForm((d) => ({ ...d, patientId: e.target.value }))} className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                  <option value="">Select patient...</option>
                  {patients.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.email})</option>)}
                </select>
                {dispenseErrors.patientId && <p className="mt-1 text-xs font-semibold text-rose-700">{dispenseErrors.patientId}</p>}
              </div>
              <div>
                <select value={dispenseForm.inventoryId} onChange={(e) => setDispenseForm((d) => ({ ...d, inventoryId: e.target.value }))} className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                  <option value="">Select medicine batch...</option>
                  {inventory.filter((i) => i.quantityAvailable > 0).map((i) => (
                    <option key={i._id} value={i._id}>{i.genericName} ({i.batchNumber} · qty {i.quantityAvailable})</option>
                  ))}
                </select>
                {dispenseErrors.inventoryId && <p className="mt-1 text-xs font-semibold text-rose-700">{dispenseErrors.inventoryId}</p>}
              </div>
              <div>
                <input type="number" min="1" value={dispenseForm.quantity} onChange={(e) => setDispenseForm((d) => ({ ...d, quantity: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                {dispenseErrors.quantity && <p className="mt-1 text-xs font-semibold text-rose-700">{dispenseErrors.quantity}</p>}
              </div>
              <Button type="submit" className="w-full" isLoading={isDispensing} disabled={!facilityId || isDispensing}>Dispense & Deduct Stock</Button>
            </form>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-black text-slate-950">Stock Batch</h3>
            <form onSubmit={handleBatchSave} className="mt-3 space-y-2.5" noValidate>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input placeholder="SKU" value={batchForm.sku} onChange={(e) => setBatchForm((b) => ({ ...b, sku: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                  {batchErrors.sku && <p className="mt-1 text-xs font-semibold text-rose-700">{batchErrors.sku}</p>}
                </div>
                <div>
                  <input placeholder="Batch #" value={batchForm.batchNumber} onChange={(e) => setBatchForm((b) => ({ ...b, batchNumber: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                  {batchErrors.batchNumber && <p className="mt-1 text-xs font-semibold text-rose-700">{batchErrors.batchNumber}</p>}
                </div>
              </div>
              <div>
                <input placeholder="Generic Name" value={batchForm.genericName} onChange={(e) => setBatchForm((b) => ({ ...b, genericName: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                {batchErrors.genericName && <p className="mt-1 text-xs font-semibold text-rose-700">{batchErrors.genericName}</p>}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input aria-label="Expiry date" type="date" value={batchForm.expiryDate} onChange={(e) => setBatchForm((b) => ({ ...b, expiryDate: e.target.value }))} className="rounded-control border border-slate-300 px-2 py-2 text-xs text-slate-900" />
                <input aria-label="Quantity available" type="number" min="0" placeholder="Qty" value={batchForm.quantityAvailable} onChange={(e) => setBatchForm((b) => ({ ...b, quantityAvailable: Number(e.target.value) }))} className="rounded-control border border-slate-300 px-2 py-2 text-sm text-slate-900" />
                <input aria-label="Unit price" type="number" min="0" placeholder="₹/unit" value={batchForm.unitPriceInr} onChange={(e) => setBatchForm((b) => ({ ...b, unitPriceInr: Number(e.target.value) }))} className="rounded-control border border-slate-300 px-2 py-2 text-sm text-slate-900" />
              </div>
              {batchErrors.expiryDate && <p className="text-xs font-semibold text-rose-700">{batchErrors.expiryDate}</p>}
              <Button type="submit" variant="secondary" className="w-full" isLoading={isSavingBatch} disabled={!facilityId || isSavingBatch}>Save Stock Batch</Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
