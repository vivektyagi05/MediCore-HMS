import { useEffect, useState } from "react";
import { BedDouble, HeartPulse, RefreshCw } from "lucide-react";
import { clinicalOpsApi } from "../../api/clinicalOpsApi";
import { hospitalApi } from "../../api/hospitalApi";
import { getApiErrorMessage } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function IpdNursingWorkspace() {
  const toast = useToast();
  const [admissions, setAdmissions] = useState([]);
  const [beds, setBeds] = useState([]);
  const [nursing, setNursing] = useState([]);
  const [directory, setDirectory] = useState({ patients: [], doctors: [] });
  const [error, setError] = useState("");
  const [admitErrors, setAdmitErrors] = useState({});
  const [vitalsErrors, setVitalsErrors] = useState({});
  const [isAdmitting, setIsAdmitting] = useState(false);
  const [isLoggingVitals, setIsLoggingVitals] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [admitForm, setAdmitForm] = useState({ patientId: "", attendingDoctorId: "", bedId: "", primaryDiagnosis: "" });
  const [vitalsForm, setVitalsForm] = useState({ admissionId: "", spo2Percent: "98", bpSystolic: "120", heartRateBpm: "74", temperatureC: "36.8", notes: "" });

  const load = async () => {
    setError("");
    try {
      const [admRes, bedRes, nurseRes, dirRes] = await Promise.all([
        clinicalOpsApi.getAdmissions(),
        hospitalApi.getBeds(),
        clinicalOpsApi.getNursingRecords(),
        clinicalOpsApi.getDirectoryLookup(),
      ]);
      setAdmissions(admRes.data || []);
      setBeds(bedRes.data || []);
      setNursing(nurseRes.data || []);
      setDirectory({
        patients: dirRes.data?.patients || [],
        doctors: dirRes.data?.doctors || [],
      });
    } catch (err) {
      setError(getApiErrorMessage(err) || "Unable to load IPD workspace");
    }
  };

  useEffect(() => { load(); }, []);

  const availableBeds = beds.filter((b) => b.occupancyStatus === "available" || b.occupancyStatus === "reserved");

  const validateAdmit = () => {
    const errs = {};
    if (!admitForm.patientId) errs.patientId = "Select a patient.";
    if (!admitForm.attendingDoctorId) errs.attendingDoctorId = "Select an attending doctor.";
    if (!admitForm.bedId) errs.bedId = "Select an available bed.";
    if (!admitForm.primaryDiagnosis.trim()) errs.primaryDiagnosis = "Primary diagnosis is required.";
    setAdmitErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleAdmit = async (e) => {
    e.preventDefault();
    if (isAdmitting || !validateAdmit()) return;
    setError("");
    setIsAdmitting(true);
    try {
      await clinicalOpsApi.admitPatient({
        ...admitForm,
        primaryDiagnosis: admitForm.primaryDiagnosis.trim(),
      });
      toast.success("Patient admitted and bed allocated");
      setAdmitForm({ patientId: "", attendingDoctorId: "", bedId: "", primaryDiagnosis: "" });
      setAdmitErrors({});
      await load();
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Admission failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsAdmitting(false);
    }
  };

  const handleDischarge = async (admission) => {
    if (busyId) return;
    setBusyId(admission._id);
    setError("");
    try {
      await clinicalOpsApi.dischargePatient(admission._id, { dischargeDisposition: "home" });
      toast.success(`Discharged ${admission.admissionNumber}`);
      await load();
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Discharge failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyId("");
    }
  };

  const handleRecordVitals = async (e) => {
    e.preventDefault();
    if (isLoggingVitals) return;
    const errs = {};
    if (!vitalsForm.admissionId) errs.admissionId = "Select an active admission.";
    setVitalsErrors(errs);
    if (Object.keys(errs).length) return;
    setError("");
    setIsLoggingVitals(true);
    try {
      await clinicalOpsApi.createNursingRecord({
        admissionId: vitalsForm.admissionId,
        entryType: "vitals",
        vitals: {
          spo2Percent: Number(vitalsForm.spo2Percent),
          bpSystolic: Number(vitalsForm.bpSystolic),
          heartRateBpm: Number(vitalsForm.heartRateBpm),
          temperatureC: Number(vitalsForm.temperatureC),
        },
        notes: vitalsForm.notes,
      });
      toast.success("Nursing vitals recorded");
      setVitalsForm((prev) => ({ ...prev, notes: "" }));
      setVitalsErrors({});
      await load();
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Failed to log nursing entry";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoggingVitals(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">Inpatient & Bed Operations</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950">IPD Admissions, Bed Allocation & Nursing</h1>
        </div>
        <Button variant="secondary" onClick={load}><RefreshCw size={15} /> Refresh</Button>
      </div>

      {error && <div className="rounded-control border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-black text-slate-950"><BedDouble size={16} /> Active & Recent Admissions ({admissions.length})</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {admissions.map((adm) => (
                <div key={adm._id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
                  <div>
                    <p className="font-bold text-slate-950">
                      {adm.admissionNumber} · {adm.patientId?.name || "Patient"}
                    </p>
                    <p className="text-xs text-slate-600">
                      {adm.primaryDiagnosis} · Ward {adm.wardId?.name || "—"} · Bed {adm.bedId?.bedNumber || "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold uppercase text-slate-700">{adm.status}</span>
                    {adm.status !== "discharged" && (
                      <Button size="sm" variant="secondary" disabled={busyId === adm._id} onClick={() => handleDischarge(adm)}>
                        Discharge
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {admissions.length === 0 && <p className="py-6 text-sm text-slate-600">No inpatient admissions yet.</p>}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-black text-slate-950"><HeartPulse size={16} /> Nursing Vitals Flowsheet</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {nursing.slice(0, 10).map((nr) => (
                <div key={nr._id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">
                      {nr.patientId?.name || "Patient"} · {nr.entryType.replace("_", " ")}
                      {nr.flaggedAbnormal && <span className="ml-2 rounded bg-rose-100 px-1.5 py-0.5 font-black text-rose-800">ABNORMAL</span>}
                    </p>
                    <p className="text-slate-600">
                      SpO2 {nr.vitals?.spo2Percent ?? "—"}% · SBP {nr.vitals?.bpSystolic ?? "—"} · HR {nr.vitals?.heartRateBpm ?? "—"} · Temp {nr.vitals?.temperatureC ?? "—"}°C
                    </p>
                  </div>
                  <span className="text-slate-600">{new Date(nr.recordedAt).toLocaleTimeString()}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="text-sm font-black text-slate-950">Admit Patient & Claim Bed</h3>
            <form onSubmit={handleAdmit} className="mt-3 space-y-2.5" noValidate>
              <div>
                <select value={admitForm.patientId} onChange={(e) => setAdmitForm((f) => ({ ...f, patientId: e.target.value }))} className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                  <option value="">Select patient...</option>
                  {directory.patients.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.email})</option>)}
                </select>
                {admitErrors.patientId && <p className="mt-1 text-xs font-semibold text-rose-700">{admitErrors.patientId}</p>}
              </div>
              <div>
                <select value={admitForm.attendingDoctorId} onChange={(e) => setAdmitForm((f) => ({ ...f, attendingDoctorId: e.target.value }))} className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                  <option value="">Select attending doctor...</option>
                  {directory.doctors.map((d) => <option key={d._id} value={d._id}>Dr. {d.userId?.name || "Clinician"} ({d.specialization})</option>)}
                </select>
                {admitErrors.attendingDoctorId && <p className="mt-1 text-xs font-semibold text-rose-700">{admitErrors.attendingDoctorId}</p>}
              </div>
              <div>
                <select value={admitForm.bedId} onChange={(e) => setAdmitForm((f) => ({ ...f, bedId: e.target.value }))} className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                  <option value="">Select available bed...</option>
                  {availableBeds.map((b) => <option key={b._id} value={b._id}>Bed {b.bedNumber} ({b.bedType})</option>)}
                </select>
                {admitErrors.bedId && <p className="mt-1 text-xs font-semibold text-rose-700">{admitErrors.bedId}</p>}
              </div>
              <div>
                <textarea rows={2} placeholder="Primary Diagnosis *" value={admitForm.primaryDiagnosis} onChange={(e) => setAdmitForm((f) => ({ ...f, primaryDiagnosis: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                {admitErrors.primaryDiagnosis && <p className="mt-1 text-xs font-semibold text-rose-700">{admitErrors.primaryDiagnosis}</p>}
              </div>
              <Button type="submit" className="w-full" isLoading={isAdmitting} disabled={isAdmitting}>Admit & Lock Bed</Button>
            </form>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-black text-slate-950">Log Nursing Vitals</h3>
            <form onSubmit={handleRecordVitals} className="mt-3 space-y-2.5" noValidate>
              <div>
                <select value={vitalsForm.admissionId} onChange={(e) => setVitalsForm((v) => ({ ...v, admissionId: e.target.value }))} className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                  <option value="">Select active admission...</option>
                  {admissions.filter((a) => a.status !== "discharged").map((a) => <option key={a._id} value={a._id}>{a.admissionNumber} — {a.patientId?.name}</option>)}
                </select>
                {vitalsErrors.admissionId && <p className="mt-1 text-xs font-semibold text-rose-700">{vitalsErrors.admissionId}</p>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" placeholder="SpO2 %" value={vitalsForm.spo2Percent} onChange={(e) => setVitalsForm((v) => ({ ...v, spo2Percent: e.target.value }))} className="rounded-control border border-slate-300 px-2.5 py-2 text-sm text-slate-900" />
                <input type="number" placeholder="SBP mmHg" value={vitalsForm.bpSystolic} onChange={(e) => setVitalsForm((v) => ({ ...v, bpSystolic: e.target.value }))} className="rounded-control border border-slate-300 px-2.5 py-2 text-sm text-slate-900" />
                <input type="number" placeholder="HR bpm" value={vitalsForm.heartRateBpm} onChange={(e) => setVitalsForm((v) => ({ ...v, heartRateBpm: e.target.value }))} className="rounded-control border border-slate-300 px-2.5 py-2 text-sm text-slate-900" />
                <input type="number" step="0.1" placeholder="Temp C" value={vitalsForm.temperatureC} onChange={(e) => setVitalsForm((v) => ({ ...v, temperatureC: e.target.value }))} className="rounded-control border border-slate-300 px-2.5 py-2 text-sm text-slate-900" />
              </div>
              <Button type="submit" className="w-full" variant="secondary" isLoading={isLoggingVitals} disabled={isLoggingVitals}>Record Nursing Entry</Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
