import { useEffect, useState } from "react";
import { Download, FileJson, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { interopApi } from "../../api/interopApi";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function PatientInteropAndConsent() {
  const { user } = useAuth();
  const [consents, setConsents] = useState([]);
  const [abdmStatus, setAbdmStatus] = useState(null);
  const [bundlePreview, setBundlePreview] = useState(null);
  const [abhaInput, setAbhaInput] = useState(user?.patientProfile?.abhaAddress || "");
  const [abhaResult, setAbhaResult] = useState(null);
  const [consentForm, setConsentForm] = useState({ grantedToOrgName: "", purposeOfUse: "treatment", validDays: 30 });
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [cRes, aRes] = await Promise.all([
        interopApi.getConsents(),
        interopApi.getAbdmCapabilities(),
      ]);
      setConsents(cRes.data || []);
      setAbdmStatus(aRes.data || null);
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to load interoperability workspace");
    }
  };

  useEffect(() => { load(); }, []);

  const handleGrantConsent = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await interopApi.grantConsent(consentForm);
      setConsentForm({ grantedToOrgName: "", purposeOfUse: "treatment", validDays: 30 });
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || "Could not record consent");
    }
  };

  const handleExportFhir = async () => {
    if (!user?._id && !user?.id) return;
    setError("");
    try {
      const res = await interopApi.getPatientBundle(user._id || user.id);
      setBundlePreview(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || "FHIR export failed");
    }
  };

  const handleDownloadJson = () => {
    if (!bundlePreview?.bundle) return;
    const blob = new Blob([JSON.stringify(bundlePreview.bundle, null, 2)], { type: "application/fhir+json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medicore-fhir-r4-bundle-${bundlePreview.bundle.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCheckAbha = async (e) => {
    e.preventDefault();
    try {
      const res = await interopApi.validateAbha(abhaInput);
      setAbhaResult(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || "ABHA validation failed");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">HL7 FHIR R4 & Consent Exchange</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950">Health Record Interoperability & Consents</h1>
      </div>

      {error && <div className="rounded-control border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-black text-slate-950"><FileJson size={17} /> Your HL7 FHIR R4 `$everything` Bundle</h2>
                <p className="mt-1 text-xs text-slate-500">Exports Patient, Appointments, Encounters, Vital Observations & DiagnosticReports.</p>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleExportFhir}>Generate FHIR Bundle</Button>
                {bundlePreview?.bundle && (
                  <Button variant="secondary" onClick={handleDownloadJson}><Download size={14} /> JSON</Button>
                )}
              </div>
            </div>
            {bundlePreview && (
              <div className="mt-4 rounded-control border border-slate-200 bg-slate-50 p-4 text-xs">
                <p className="font-bold text-slate-900">
                  Resources packaged: {bundlePreview.bundle?.total || 0} · Structural Validation:{" "}
                  <span className={bundlePreview.validation?.valid ? "text-emerald-700" : "text-rose-700"}>
                    {bundlePreview.validation?.valid ? "VALID FHIR R4" : "ERRORS FOUND"}
                  </span>
                </p>
                <pre className="mt-3 max-h-64 overflow-auto rounded bg-navy-950 p-3 text-[11px] text-slate-200">
                  {JSON.stringify(bundlePreview.bundle, null, 2)}
                </pre>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-base font-black text-slate-950"><ShieldCheck size={17} /> Sharing Consents ({consents.length})</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {consents.map((c) => (
                <div key={c._id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-bold text-slate-900">{c.grantedToOrgName}</p>
                    <p className="text-xs text-slate-500">{c.purposeOfUse.replace("_", " ")} · Expires {new Date(c.validUntil).toLocaleDateString()} · Status: <strong>{c.status}</strong></p>
                  </div>
                  {c.status === "active" && (
                    <Button size="sm" variant="secondary" onClick={() => interopApi.revokeConsent(c._id).then(load)}>Revoke</Button>
                  )}
                </div>
              ))}
              {consents.length === 0 && <p className="py-5 text-sm text-slate-500">No external interoperability consents active.</p>}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="text-sm font-black text-slate-950">Grant New Sharing Consent</h3>
            <form onSubmit={handleGrantConsent} className="mt-3 space-y-2.5">
              <input required placeholder="Recipient Organization / Hospital" value={consentForm.grantedToOrgName} onChange={(e) => setConsentForm((f) => ({ ...f, grantedToOrgName: e.target.value }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm" />
              <select value={consentForm.purposeOfUse} onChange={(e) => setConsentForm((f) => ({ ...f, purposeOfUse: e.target.value }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm">
                <option value="treatment">Clinical Treatment / Referral</option>
                <option value="diagnostic_referral">Diagnostic Referral</option>
                <option value="insurance_claim">Insurance Claim Verification</option>
                <option value="abdm_hip_share">ABDM Health Information Exchange</option>
              </select>
              <Button type="submit" className="w-full">Grant Consent</Button>
            </form>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-black text-slate-950">ABDM Boundary & ABHA Check</h3>
            <p className="mt-1 text-xs text-slate-600">
              Mode: <strong className="uppercase">{abdmStatus?.mode || "loading..."}</strong>
            </p>
            <p className="mt-1 text-[11px] text-slate-500">{abdmStatus?.note}</p>
            <form onSubmit={handleCheckAbha} className="mt-3 space-y-2">
              <input placeholder="e.g. name@abdm or name@sbx" value={abhaInput} onChange={(e) => setAbhaInput(e.target.value)} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm" />
              <Button type="submit" variant="secondary" className="w-full">Validate ABHA Syntax</Button>
            </form>
            {abhaResult && (
              <p className={`mt-2 text-xs font-bold ${abhaResult.valid ? "text-emerald-700" : "text-rose-700"}`}>
                {abhaResult.valid ? `Valid (${abhaResult.environment})` : "Invalid ABHA handle syntax (must end with @abdm or @sbx)"}
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
