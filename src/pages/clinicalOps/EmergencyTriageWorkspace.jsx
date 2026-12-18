import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, Siren } from "lucide-react";
import { clinicalOpsApi } from "../../api/clinicalOpsApi";
import { hospitalApi } from "../../api/hospitalApi";
import { getApiErrorMessage } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

const ESI_BADGE = {
  1: "bg-rose-700 text-white",
  2: "bg-rose-100 text-rose-900 border border-rose-300",
  3: "bg-amber-100 text-amber-900 border border-amber-300",
  4: "bg-teal-50 text-teal-800 border border-teal-200",
  5: "bg-slate-100 text-slate-700",
};

export default function EmergencyTriageWorkspace() {
  const toast = useToast();
  const [facilities, setFacilities] = useState([]);
  const [facilityId, setFacilityId] = useState("");
  const [visits, setVisits] = useState([]);
  const [error, setError] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [form, setForm] = useState({
    walkInPatientName: "",
    chiefComplaint: "",
    arrivalMode: "walk_in",
    acuityLevel: 3,
    bpSystolic: "",
    heartRateBpm: "",
    spo2Percent: "",
  });

  const load = async (facId = facilityId) => {
    setError("");
    try {
      const [facRes, erRes] = await Promise.all([
        hospitalApi.getFacilities(),
        clinicalOpsApi.getEmergencyVisits(facId ? { facilityId: facId } : {}),
      ]);
      const facList = facRes.data || [];
      setFacilities(facList);
      if (!facId && facList[0]?._id) setFacilityId(facList[0]._id);
      setVisits(erRes.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err) || "Unable to load emergency board");
    }
  };

  useEffect(() => { load(); }, []);

  const validateForm = () => {
    const errs = {};
    if (!facilityId) errs.facilityId = "Select a facility.";
    if (!form.walkInPatientName.trim() || form.walkInPatientName.trim().length < 2) {
      errs.walkInPatientName = "Patient name or walk-in alias is required (min 2 characters).";
    }
    if (!form.chiefComplaint.trim() || form.chiefComplaint.trim().length < 3) {
      errs.chiefComplaint = "Chief complaint is required (min 3 characters).";
    }
    if (form.spo2Percent !== "" && (Number(form.spo2Percent) < 30 || Number(form.spo2Percent) > 100)) {
      errs.vitals = "SpO2 must be between 30 and 100%.";
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (isSubmitting || !validateForm()) return;
    setError("");
    setIsSubmitting(true);
    try {
      await clinicalOpsApi.registerEmergencyVisit({
        facilityId,
        walkInPatientName: form.walkInPatientName.trim(),
        chiefComplaint: form.chiefComplaint.trim(),
        arrivalMode: form.arrivalMode,
        acuityLevel: Number(form.acuityLevel),
        vitals: {
          ...(form.bpSystolic ? { bpSystolic: Number(form.bpSystolic) } : {}),
          ...(form.heartRateBpm ? { heartRateBpm: Number(form.heartRateBpm) } : {}),
          ...(form.spo2Percent ? { spo2Percent: Number(form.spo2Percent) } : {}),
        },
      });
      toast.success("Emergency arrival registered");
      setForm({ walkInPatientName: "", chiefComplaint: "", arrivalMode: "walk_in", acuityLevel: 3, bpSystolic: "", heartRateBpm: "", spo2Percent: "" });
      setFormErrors({});
      await load(facilityId);
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Emergency registration failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTriage = async (visit) => {
    if (busyId) return;
    setBusyId(visit._id);
    setError("");
    try {
      await clinicalOpsApi.triageEmergencyVisit(visit._id, { acuityLevel: visit.acuityLevel });
      toast.success(`Triage completed for ${visit.visitCode}`);
      await load(facilityId);
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Triage update failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyId("");
    }
  };

  const handleStatus = async (visitId, status) => {
    if (busyId) return;
    setBusyId(visitId);
    setError("");
    try {
      await clinicalOpsApi.updateEmergencyStatus(visitId, status);
      toast.success(`Emergency status updated to ${status.replace("_", " ")}`);
      await load(facilityId);
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Transition rejected";
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-700">Emergency & Trauma Care</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950">Emergency Triage Board (ESI 1–5)</h1>
        </div>
        <Button variant="secondary" onClick={() => load(facilityId)}><RefreshCw size={15} /> Refresh</Button>
      </div>

      {error && <div className="rounded-control border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <Card className="divide-y divide-slate-100">
          {visits.map((v) => (
            <div key={v._id} className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`rounded px-2 py-0.5 text-xs font-black ${ESI_BADGE[v.acuityLevel] || "bg-slate-100 text-slate-800"}`}>
                    ESI-{v.acuityLevel}
                  </span>
                  <span className="text-xs font-bold text-slate-600">{v.visitCode}</span>
                  <span className="text-sm font-bold text-slate-950">{v.patientId?.name || v.walkInPatientName || "Unidentified Arrival"}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700">{v.chiefComplaint}</p>
                <p className="mt-1 text-xs text-slate-600">
                  Status: <strong className="uppercase">{v.status}</strong> · Arrival: {v.arrivalMode?.replace("_", " ")}
                  {v.vitals?.spo2Percent ? ` · SpO2 ${v.vitals.spo2Percent}%` : ""}
                  {v.vitals?.bpSystolic ? ` · SBP ${v.vitals.bpSystolic}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {v.status === "registered" && <Button size="sm" disabled={busyId === v._id} onClick={() => handleTriage(v)}>Complete Triage</Button>}
                {v.status === "triaged" && <Button size="sm" disabled={busyId === v._id} onClick={() => handleStatus(v._id, "under_treatment")}>Start Treatment</Button>}
                {["triaged", "under_treatment"].includes(v.status) && <Button size="sm" variant="secondary" disabled={busyId === v._id} onClick={() => handleStatus(v._id, "discharged")}>Discharge ER</Button>}
              </div>
            </div>
          ))}
          {visits.length === 0 && <p className="p-8 text-center text-sm text-slate-600">No emergency visits currently registered.</p>}
        </Card>

        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-black text-slate-950"><Siren size={16} className="text-rose-700" /> Register Emergency Arrival</h3>
          <form onSubmit={handleRegister} className="mt-4 space-y-3" noValidate>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Facility</label>
              <select value={facilityId} onChange={(e) => setFacilityId(e.target.value)} className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                {facilities.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Patient / Walk-in Alias <span className="text-rose-700">*</span></label>
              <input placeholder="Patient Name or Walk-in Alias" value={form.walkInPatientName} onChange={(e) => setForm((f) => ({ ...f, walkInPatientName: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
              {formErrors.walkInPatientName && <p className="mt-1 text-xs font-semibold text-rose-700">{formErrors.walkInPatientName}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Chief Complaint <span className="text-rose-700">*</span></label>
              <textarea rows={2} placeholder="Chief Complaint" value={form.chiefComplaint} onChange={(e) => setForm((f) => ({ ...f, chiefComplaint: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
              {formErrors.chiefComplaint && <p className="mt-1 text-xs font-semibold text-rose-700">{formErrors.chiefComplaint}</p>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select aria-label="Arrival mode" value={form.arrivalMode} onChange={(e) => setForm((f) => ({ ...f, arrivalMode: e.target.value }))} className="rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                <option value="walk_in">Walk In</option>
                <option value="ambulance">Ambulance</option>
                <option value="referral">Referral</option>
                <option value="police">Police</option>
              </select>
              <select aria-label="Acuity level" value={form.acuityLevel} onChange={(e) => setForm((f) => ({ ...f, acuityLevel: e.target.value }))} className="rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                <option value={1}>ESI-1 Critical</option>
                <option value={2}>ESI-2 Emergent</option>
                <option value={3}>ESI-3 Urgent</option>
                <option value={4}>ESI-4 Less Urgent</option>
                <option value={5}>ESI-5 Non-Urgent</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" min="40" max="300" placeholder="SBP" value={form.bpSystolic} onChange={(e) => setForm((f) => ({ ...f, bpSystolic: e.target.value }))} className="rounded-control border border-slate-300 px-2.5 py-2 text-sm text-slate-900" />
              <input type="number" min="20" max="260" placeholder="HR bpm" value={form.heartRateBpm} onChange={(e) => setForm((f) => ({ ...f, heartRateBpm: e.target.value }))} className="rounded-control border border-slate-300 px-2.5 py-2 text-sm text-slate-900" />
              <input type="number" min="30" max="100" placeholder="SpO2 %" value={form.spo2Percent} onChange={(e) => setForm((f) => ({ ...f, spo2Percent: e.target.value }))} className="rounded-control border border-slate-300 px-2.5 py-2 text-sm text-slate-900" />
            </div>
            {formErrors.vitals && <p className="text-xs font-semibold text-rose-700">{formErrors.vitals}</p>}
            <Button type="submit" className="w-full" isLoading={isSubmitting} disabled={!facilityId || isSubmitting}><AlertTriangle size={15} /> Register Arrival</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
