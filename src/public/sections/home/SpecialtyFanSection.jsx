import { ArrowUpRight, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import FanCards from "../../ui/FanCards";
import GlassPanel from "../../ui/GlassPanel";
import { EmptyState, ErrorState, SkeletonGrid } from "../../ui/StateBlocks";

export default function SpecialtyFanSection({ specialties = [], loading, error, onRetry, t }) {
  const topSpecs = specialties.slice(0, 6);

  return (
    <section id="journey-specialties" className="public-shell py-12 sm:py-16">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="mc-type-h2 text-[#0a1220]">{t("home.specialties.heading")}</h2>
          <p className="mc-type-body mt-2 max-w-xl text-slate-700">{t("home.specialties.subtext")}</p>
        </div>
        <Link
          to="/specialties"
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[rgba(58,91,160,0.24)] bg-white/85 px-4 py-2.5 text-xs font-extrabold text-[#0a1220] backdrop-blur-sm transition hover:bg-[#e8f0fb]"
        >
          {t("home.specialties.viewAll")} <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <SkeletonGrid count={3} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" cardClass="h-52" />
      ) : error && !topSpecs.length ? (
        <ErrorState
          title={t("pub.filters.loadFailedTitle")}
          message={t("pub.filters.loadFailedHint")}
          retryLabel={t("pub.filters.retry")}
          onRetry={onRetry}
        />
      ) : !topSpecs.length ? (
        <EmptyState
          icon={Stethoscope}
          title={t("home.specialties.empty")}
          message={t("pub.specialtiesPage.emptyHint")}
          actionLabel={t("nav.findDoctors")}
          actionTo="/doctors"
        />
      ) : (
        <FanCards
          items={topSpecs}
          renderCard={(spec, idx, active) => (
            <Link
              to={`/doctors?specialization=${encodeURIComponent(spec.name)}`}
              className="block focus:outline-none"
            >
              <GlassPanel
                strong
                className={`flex h-56 flex-col justify-between p-5 transition duration-200 ${
                  active ? "border-[#35c4c0] bg-white" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0a1220] text-[#35c4c0]">
                    <Stethoscope size={18} aria-hidden="true" />
                  </span>
                  <span className="rounded-lg bg-[#e8f0fb] px-2.5 py-1 text-xs font-extrabold text-[#263e70]">
                    0{idx + 1}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-[#0a1220]">{spec.name}</h3>
                  <p className="mt-1.5 text-xs font-bold text-[#0c7875]">
                    {t("pub.specialtiesPage.doctorsAvailable", { count: spec.doctorCount || 0 })}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[rgba(58,91,160,0.12)] pt-3 text-xs font-bold text-[#263e70]">
                  <span>{t("pub.specialtiesPage.browseDoctors")}</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </div>
              </GlassPanel>
            </Link>
          )}
        />
      )}
    </section>
  );
}
