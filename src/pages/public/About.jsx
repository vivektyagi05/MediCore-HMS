import { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, Building2, HeartPulse, ShieldCheck, Sparkles, Users, Workflow } from "lucide-react";
import { Link } from "react-router-dom";
import SEOMeta from "../../components/shared/SEOMeta";
import { publicApi } from "../../api/publicApi";
import { useI18n } from "../../i18n/I18nContext";
import HospitalVisual from "../../components/public/HospitalVisual";
import PageHero from "../../public/layout/PageHero";
import GlassPanel from "../../public/ui/GlassPanel";
import DeepBand from "../../public/ui/DeepBand";

const stages = [
  ["01", "discover", "discoverText"],
  ["02", "trust", "trustText"],
  ["03", "coordinate", "coordinateText"],
  ["04", "care", "careText"],
  ["05", "continuity", "continuityText"],
];

export default function About() {
  const { t } = useI18n();
  const [stats, setStats] = useState(null);
  const [hospital, setHospital] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.allSettled([publicApi.getHomeStats(), publicApi.getHospitalInfo()]).then(([s, h]) => {
      if (!active) return;
      if (s.status === "fulfilled") setStats(s.value.data);
      if (h.status === "fulfilled") setHospital(h.value.data);
    });
    return () => { active = false; };
  }, []);

  return (
    <div>
      <SEOMeta title={t("p11.about.auto14")} description={t("p11.about.auto18")} canonical="/about" />

      <PageHero
        kicker={t("p11.about.auto1")}
        title={`${t("p11.about.auto2")}${t("p11.about.auto3")}`}
        subtitle={t("p11.about.auto4")}
        stage="trust"
      />

      <section className="public-shell pb-10">
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <GlassPanel strong className="overflow-hidden p-0">
            <HospitalVisual
              name="medicore-campus-hero"
              priority
              alt="MediCore Hospital Campus exterior"
              className="h-56 w-full"
              sizes="(max-width: 1024px) 100vw, 55vw"
            />
            <div className="p-6">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#263e70]">{t("p11.about.auto5")}</p>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {[
                  [stats?.verifiedDoctors ?? "—", t("p13.home.verifiedDoctors")],
                  [stats?.totalConsultations ?? "—", t("p13.home.completedConsultations")],
                  [stats?.totalSpecializations ?? "—", t("p13.home.specializations")],
                ].map(([v, l]) => (
                  <div key={l} className="rounded-xl border border-[rgba(58,91,160,0.14)] bg-[#f6f9fe] p-4">
                    <p className="text-2xl font-extrabold text-[#0a1220]">{typeof v === "number" ? v.toLocaleString() : v}</p>
                    <p className="mt-1 text-xs font-bold text-slate-700">{l}</p>
                  </div>
                ))}
              </div>
            </div>
          </GlassPanel>

          <GlassPanel strong className="flex flex-col justify-between p-6">
            <div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0a1220] text-[#35c4c0]">
                <Building2 size={18} aria-hidden="true" />
              </span>
              <h2 className="mc-type-h3 mt-4 text-[#0a1220]">
                {hospital?.hospitalName || t("meta.appName")}
              </h2>
              <p className="mc-type-body mt-2 text-slate-700">{t("p11.about.auto18")}</p>
            </div>
            {hospital && (
              <div className="mt-5 space-y-2 border-t border-[rgba(58,91,160,0.12)] pt-4 text-xs text-slate-700">
                {hospital.timezone && <p><strong>Timezone:</strong> {hospital.timezone}</p>}
                {hospital.bookingWindowDays && <p><strong>Booking window:</strong> {hospital.bookingWindowDays} days</p>}
              </div>
            )}
          </GlassPanel>
        </div>
      </section>

      <section className="public-shell py-8">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [ShieldCheck, t("p13.about.trustTitle"), t("p13.about.trustText")],
            [Workflow, t("p13.about.sourceTitle"), t("p13.about.sourceText")],
            [HeartPulse, t("p13.about.continuityTitle"), t("p13.about.continuityText")],
          ].map(([Icon, title, desc]) => (
            <GlassPanel key={title} strong className="p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e8f0fb] text-[#263e70]">
                <Icon size={19} aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-extrabold text-[#0a1220]">{title}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-700">{desc}</p>
            </GlassPanel>
          ))}
        </div>
      </section>

      <section className="public-shell py-8">
        <GlassPanel strong className="p-6 sm:p-8">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0c7875]">{t("p11.about.auto20")}</p>
          <h2 className="mc-type-h3 mt-1 text-[#0a1220]">{t("p11.about.auto16")}</h2>
          <div className="mt-6 grid gap-3 md:grid-cols-5">
            {stages.map(([num, titleKey, descKey]) => (
              <div key={num} className="rounded-xl border border-[rgba(58,91,160,0.16)] bg-[#f6f9fe] p-4">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0a1220] text-xs font-extrabold text-[#35c4c0]">
                  {num}
                </span>
                <p className="mt-3 text-xs font-extrabold text-[#0a1220]">{t(`p13.about.${titleKey}`)}</p>
                <p className="mt-1 text-xs leading-5 text-slate-700">{t(`p13.about.${descKey}`)}</p>
              </div>
            ))}
          </div>
        </GlassPanel>
      </section>

      <section className="public-shell py-8">
        <div className="grid gap-5 lg:grid-cols-2">
          <GlassPanel strong className="p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f0fb] text-[#263e70]">
                <Users size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-[#0a1220]">{t("p11.about.auto6")}</p>
                <p className="text-xs text-slate-700">{t("p11.about.auto7")}</p>
              </div>
            </div>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {Array.from({ length: 6 }, (_, i) => t(`p13.about.patient${i + 1}`)).map((x) => (
                <div key={x} className="flex items-start gap-2 rounded-xl border border-[rgba(58,91,160,0.14)] bg-[#f6f9fe] p-3 text-xs text-[#0a1220]">
                  <BadgeCheck size={14} className="mt-0.5 shrink-0 text-[#0c7875]" aria-hidden="true" />
                  <span>{x}</span>
                </div>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel strong className="p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0a1220] text-[#35c4c0]">
                <Sparkles size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-[#0a1220]">{t("p11.about.auto8")}</p>
                <p className="text-xs text-slate-700">{t("p11.about.auto9")}</p>
              </div>
            </div>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {Array.from({ length: 6 }, (_, i) => t(`p13.about.platform${i + 1}`)).map((x) => (
                <div key={x} className="flex items-start gap-2 rounded-xl border border-[rgba(58,91,160,0.14)] bg-[#f6f9fe] p-3 text-xs text-[#0a1220]">
                  <BadgeCheck size={14} className="mt-0.5 shrink-0 text-[#0c7875]" aria-hidden="true" />
                  <span>{x}</span>
                </div>
              ))}
            </div>
          </GlassPanel>
        </div>
      </section>

      <DeepBand>
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#35c4c0]">{t("p11.about.auto10")}</p>
            <h2 className="mt-2 text-2xl font-extrabold text-white">{t("p11.about.auto11")}</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/doctors" className="mc-btn-pulse inline-flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold">
              {t("p11.about.auto12")} <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/8 px-4 py-3 text-xs font-extrabold text-white hover:bg-white/14"
            >
              {t("p11.about.auto13")}
            </Link>
          </div>
        </div>
      </DeepBand>
    </div>
  );
}
