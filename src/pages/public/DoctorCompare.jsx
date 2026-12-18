import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BadgeCheck, MapPin, ShieldCheck, Star, X } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import SEOMeta from "../../components/shared/SEOMeta";
import { publicApi } from "../../api/publicApi";
import { useI18n } from "../../i18n/I18nContext";
import GlassPanel from "../../public/ui/GlassPanel";
import { ErrorState, SkeletonGrid } from "../../public/ui/StateBlocks";

const ROW_KEYS = [
  ["specialization", "specialization"],
  ["qualification", "qualification"],
  ["experience", "experience", (d, t) => t("p13.compare.years", { count: d.experience || 0 })],
  [
    "location",
    "practiceLocation",
    (d, t) => [d.city, d.district, d.state].filter(Boolean).join(" · ") || t("p13.compare.notAvailable"),
  ],
  ["hospitalName", "hospitalClinic"],
  ["languages", "languages", (d, t) => (d.languages || []).join(", ") || t("p13.compare.notAvailable")],
  [
    "consultationMode",
    "consultationModes",
    (d, t) =>
      (d.consultationMode || [])
        .map((x) => (x === "home_visit" ? t("p13.home.homeVisit") : x === "online" ? t("p13.home.online") : t("p13.home.offline")))
        .join(", ") || t("p13.compare.notAvailable"),
  ],
  ["fees", "consultationFee", (d) => `₹${d.fees}`],
  ["rating", "rating", (d, t) => t("p13.compare.ratingValue", { value: Number(d.rating || 0).toFixed(1) })],
  ["totalReviews", "reviews"],
  ["totalConsultations", "completedConsultations"],
];

export default function DoctorCompare() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const ids = useMemo(() => (params.get("ids") || "").split(",").filter(Boolean).slice(0, 4), [params]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ids.length < 2) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    publicApi
      .compareDoctors(ids)
      .then((r) => {
        if (active) setDoctors(r.data?.doctors || []);
      })
      .catch(() => {
        if (active) setError(t("p11.shared.compareLoadError"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [ids, t]);

  const remove = (id) => {
    const next = ids.filter((x) => x !== id);
    navigate(next.length >= 2 ? `/doctors/compare?ids=${next.join(",")}` : "/doctors");
  };

  if (ids.length < 2) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <ShieldCheck size={40} className="mx-auto text-[#263e70]" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-extrabold text-[#0a1220]">{t("p11.doctor_compare.auto1")}</h1>
        <p className="mt-2 text-sm text-slate-700">{t("p11.doctor_compare.auto2")}</p>
        <Link to="/doctors" className="mc-btn-pulse mt-6 inline-flex rounded-xl px-5 py-3 text-xs font-extrabold">
          {t("p11.doctor_compare.auto3")}
        </Link>
      </div>
    );
  }

  return (
    <div className="public-shell py-12">
      <SEOMeta title={t("p11.doctor_compare.auto14")} canonical="/doctors/compare" robots="noindex,follow" />
      <Link to="/doctors" className="inline-flex items-center gap-2 text-xs font-extrabold text-[#263e70] hover:text-[#0a1220]">
        <ArrowLeft size={14} aria-hidden="true" /> {t("p11.doctor_compare.auto4")}
      </Link>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0c7875]">{t("p11.doctor_compare.auto5")}</p>
          <h1 className="mc-type-h2 mt-2 text-[#0a1220]">{t("p11.doctor_compare.auto6")}</h1>
          <p className="mt-1 text-sm text-slate-700">{t("p11.doctor_compare.auto7")}</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-[rgba(58,91,160,0.2)] bg-white px-3.5 py-2 text-xs font-extrabold text-[#0a1220]">
          <BadgeCheck size={14} className="text-[#0c7875]" aria-hidden="true" />
          {t("p11.doctor_compare.auto8")}
        </div>
      </div>

      {loading ? (
        <div className="mt-6">
          <SkeletonGrid count={3} className="grid gap-4 md:grid-cols-3" cardClass="h-80" />
        </div>
      ) : error ? (
        <div className="mt-6">
          <ErrorState
            title={t("pub.filters.loadFailedTitle")}
            message={error}
            retryLabel={t("p11.doctor_compare.auto10")}
            onRetry={() => window.location.reload()}
          />
        </div>
      ) : (
        <GlassPanel strong className="mt-6 overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[rgba(58,91,160,0.14)] bg-[#f6f9fe]">
                  <th className="w-44 p-4 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    {t("p11.doctor_compare.auto11")}
                  </th>
                  {doctors.map((d) => (
                    <th key={d.id} className="min-w-[190px] p-4 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link to={`/doctors/${d.id}`} className="text-sm font-extrabold text-[#0a1220] hover:text-[#0c7875]">
                            {d.name}
                          </Link>
                          <p className="mt-1 flex items-center gap-1 text-xs font-bold text-[#263e70]">
                            <Star size={11} className="fill-[#cba135] text-[#cba135]" aria-hidden="true" />
                            {Number(d.rating || 0).toFixed(1)} · {d.specialization}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={t("p19.common.close")}
                          onClick={() => remove(d.id)}
                          className="rounded-lg p-1 text-slate-700 hover:bg-slate-200 hover:text-[#0a1220]"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROW_KEYS.map(([key, labelKey, render]) => (
                  <tr key={key} className="border-b border-[rgba(58,91,160,0.12)] last:border-0">
                    <td className="p-4 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      {t(`p13.compare.${labelKey}`)}
                    </td>
                    {doctors.map((d) => (
                      <td key={d.id} className="p-4 text-xs font-semibold text-[#0a1220]">
                        {render
                          ? render(d, t)
                          : Array.isArray(d[key])
                            ? d[key].join(", ")
                            : d[key] || t("p13.compare.notAvailable")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-[rgba(58,91,160,0.14)] bg-[#f6f9fe]">
                  <td className="p-4 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    {t("p11.doctor_compare.auto12")}
                  </td>
                  {doctors.map((d) => (
                    <td key={d.id} className="p-4">
                      <Link
                        to={`/doctors/${d.id}`}
                        className="mc-btn-pulse inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold"
                      >
                        {t("p11.doctor_compare.auto13")} <MapPin size={11} aria-hidden="true" />
                      </Link>
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </GlassPanel>
      )}
    </div>
  );
}
