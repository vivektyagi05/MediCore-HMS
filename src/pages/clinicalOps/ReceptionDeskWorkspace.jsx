import { useEffect, useState } from "react";
import { ClipboardList, RefreshCw, UserCheck } from "lucide-react";
import { clinicalOpsApi } from "../../api/clinicalOpsApi";
import { hospitalApi } from "../../api/hospitalApi";
import { getApiErrorMessage } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

export default function ReceptionDeskWorkspace() {
  const toast = useToast();
  const [facilities, setFacilities] = useState([]);
  const [facilityId, setFacilityId] = useState("");
  const [queue, setQueue] = useState([]);
  const [directory, setDirectory] = useState({ patients: [], appointments: [] });
  const [error, setError] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [checkInForm, setCheckInForm] = useState({
    patientId: "",
    appointmentId: "",
    priorityLevel: "routine",
    deskNote: "",
  });

  const loadData = async (facId = facilityId) => {
    setError("");
    try {
      const [facRes, qRes, dirRes] = await Promise.all([
        hospitalApi.getFacilities(),
        clinicalOpsApi.getQueue(facId ? { facilityId: facId } : {}),
        clinicalOpsApi.getDirectoryLookup(),
      ]);
      const facList = facRes.data || [];
      setFacilities(facList);
      if (!facId && facList[0]?._id) setFacilityId(facList[0]._id);
      setQueue(qRes.data || []);
      setDirectory({
        patients: dirRes.data?.patients || [],
        appointments: dirRes.data?.appointments || [],
      });
    } catch (err) {
      setError(getApiErrorMessage(err) || "Unable to load reception queue");
    }
  };

  useEffect(() => { loadData(); }, []);

  const validateForm = () => {
    const errs = {};
    if (!facilityId) errs.facilityId = "Select a facility first.";
    if (!checkInForm.appointmentId.trim() && !checkInForm.patientId.trim()) {
      errs.patientId = "Select or enter either an Appointment or a Patient.";
    }
    if (checkInForm.appointmentId.trim() && !OBJECT_ID_RE.test(checkInForm.appointmentId.trim())) {
      errs.appointmentId = "Invalid Appointment ID format.";
    }
    if (checkInForm.patientId.trim() && !OBJECT_ID_RE.test(checkInForm.patientId.trim())) {
      errs.patientId = "Invalid Patient ID format.";
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCheckIn = async (e) => {
    e.preventDefault();
    if (isSubmitting || !validateForm()) return;
    setError("");
    setIsSubmitting(true);
    try {
      await clinicalOpsApi.checkIn({
        facilityId,
        patientId: checkInForm.patientId.trim() || undefined,
        appointmentId: checkInForm.appointmentId.trim() || undefined,
        priorityLevel: checkInForm.priorityLevel,
        deskNote: checkInForm.deskNote.trim(),
      });
      toast.success("Patient checked into OPD queue");
      setCheckInForm({ patientId: "", appointmentId: "", priorityLevel: "routine", deskNote: "" });
      setFormErrors({});
      await loadData(facilityId);
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Check-in failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdvance = async (id, nextStatus) => {
    if (busyId) return;
    setBusyId(id);
    setError("");
    try {
      await clinicalOpsApi.updateQueueStatus(id, nextStatus);
      toast.success(`Queue status updated to ${nextStatus.replace("_", " ")}`);
      await loadData(facilityId);
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Status update failed";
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
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">Front-Desk Concierge</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950">Outpatient Reception Queue</h1>
        </div>
        <div className="flex items-center gap-2">
          <select aria-label="Facility filter" value={facilityId} onChange={(e) => { setFacilityId(e.target.value); loadData(e.target.value); }} className="rounded-control border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900">
            {facilities.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
          </select>
          <Button variant="secondary" onClick={() => loadData(facilityId)}><RefreshCw size={15} /> Refresh</Button>
        </div>
      </div>

      {error && <div className="rounded-control border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-black text-slate-950"><ClipboardList size={16} /> Today’s Active Queue ({queue.length})</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {queue.map((entry) => (
              <div key={entry._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-900 px-2 py-0.5 text-xs font-black text-white">{entry.tokenCode}</span>
                    <span className="text-sm font-bold text-slate-900">{entry.patientId?.name || "Patient"}</span>
                    <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-bold uppercase text-slate-700">{entry.priorityLevel}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Status: <strong className="uppercase">{entry.status}</strong>
                    {entry.doctorId?.userId?.name ? ` · Dr. ${entry.doctorId.userId.name}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {entry.status === "waiting" && (
                    <Button size="sm" disabled={busyId === entry._id} onClick={() => handleAdvance(entry._id, "called")}>Call Patient</Button>
                  )}
                  {["waiting", "called"].includes(entry.status) && (
                    <Button size="sm" variant="secondary" disabled={busyId === entry._id} onClick={() => handleAdvance(entry._id, "in_triage")}>To Triage</Button>
                  )}
                  {["waiting", "called", "in_triage"].includes(entry.status) && (
                    <Button size="sm" variant="secondary" disabled={busyId === entry._id} onClick={() => handleAdvance(entry._id, "with_doctor")}>With Doctor</Button>
                  )}
                  {entry.status === "with_doctor" && (
                    <Button size="sm" disabled={busyId === entry._id} onClick={() => handleAdvance(entry._id, "completed")}>Complete</Button>
                  )}
                </div>
              </div>
            ))}
            {queue.length === 0 && <p className="px-5 py-8 text-center text-sm text-slate-600">No patients checked into today’s queue yet.</p>}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-black text-slate-950"><UserCheck size={16} /> Check In Patient</h3>
          <form onSubmit={handleCheckIn} className="mt-4 space-y-3" noValidate>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Select Appointment (recommended)</label>
              <select
                value={checkInForm.appointmentId}
                onChange={(e) => {
                  const apptId = e.target.value;
                  const matched = directory.appointments.find((a) => a._id === apptId);
                  setCheckInForm((c) => ({
                    ...c,
                    appointmentId: apptId,
                    patientId: matched?.patientId?._id || c.patientId,
                  }));
                }}
                className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="">Walk-in / Choose Appointment...</option>
                {directory.appointments.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.patientId?.name || "Patient"} · {new Date(a.date).toLocaleDateString()} {a.timeSlot} ({a.status})
                  </option>
                ))}
              </select>
              {formErrors.appointmentId && <p className="mt-1 text-xs font-semibold text-rose-700">{formErrors.appointmentId}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Patient <span className="text-rose-700">*</span>
              </label>
              <select
                value={checkInForm.patientId}
                onChange={(e) => setCheckInForm((c) => ({ ...c, patientId: e.target.value }))}
                className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="">Select Registered Patient...</option>
                {directory.patients.map((p) => (
                  <option key={p._id} value={p._id}>{p.name} ({p.email})</option>
                ))}
              </select>
              {formErrors.patientId && <p className="mt-1 text-xs font-semibold text-rose-700">{formErrors.patientId}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Priority Level</label>
              <select value={checkInForm.priorityLevel} onChange={(e) => setCheckInForm((c) => ({ ...c, priorityLevel: e.target.value }))} className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                <option value="routine">Routine</option>
                <option value="priority">Priority</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Desk Notes</label>
              <textarea rows={2} placeholder="Desk instructions" value={checkInForm.deskNote} onChange={(e) => setCheckInForm((c) => ({ ...c, deskNote: e.target.value }))} className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900" />
            </div>
            <Button type="submit" className="w-full" isLoading={isSubmitting} disabled={!facilityId || isSubmitting}>Issue OPD Token</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
