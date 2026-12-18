import { ArrowRight, BadgeCheck, MapPin, Star, Users } from "lucide-react";
import { Link } from "react-router-dom";
import GlassPanel from "../../ui/GlassPanel";
import { EmptyState, ErrorState, SkeletonGrid } from "../../ui/StateBlocks";

export default function FeaturedDoctorsSection({ featured, loading, error, onRetry, t }) {
  const doctors = featured?.doctors || [];

  return (
    <section id="journey-doctors" className="public-shell py-12 sm:py-16">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="mc-type-h2 text-[#0a1220]">{t("home.topRated.heading")}</h2>
          <p className="mc-type-body mt-2 max-w-xl text-slate-700">
            {t("meta.description")}
          </p>
        </div>
        <Link
          to="/doctors"
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#0a1220] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#1f3552]"
        >
          {t("home.topRated.viewAll")} <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <SkeletonGrid count={4} className="grid gap-5 md:grid-cols-2" cardClass="h-44" />
      ) : error && !doctors.length ? (
        <ErrorState
          title={t("pub.filters.loadFailedTitle")}
          message={t("pub.filters.resultsUnavailable")}
          retryLabel={t("pub.filters.retry")}
          onRetry={onRetry}
        />
      ) : !doctors.length ? (
        <EmptyState
          icon={Users}
          title={t("home.topRated.empty")}
          message={t("p11.doctor_search.auto24")}
          actionLabel={t("nav.findDoctors")}
          actionTo="/doctors"
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {doctors.slice(0, 6).map((doctor, index) => {
            const initials = (doctor.name || "Dr")
              .split(" ")
              .map((p) => p[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            return (
              <Link key={doctor.id} to={`/doctors/${doctor.id}`} className="block">
                <GlassPanel
                  strong
                  interactive
                  className={`flex h-full flex-col justify-between p-5 ${index === 0 ? "md:row-span-1 border-[rgba(53,196,192,0.42)]" : ""}`}
                >
                  <div className="flex items-start gap-4">
                    {doctor.profilePhoto ? (
                      <img
                        src={doctor.profilePhoto}
                        alt={doctor.name}
                        className="h-16 w-16 shrink-0 rounded-2xl object-cover border border-[rgba(58,91,160,0.18)]"
                      />
                    ) : (
                      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#0a1220] text-sm font-extrabold text-[#35c4c0]">
                        {initials}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="truncate text-base font-extrabold text-[#0a1220]">{doctor.name}</h3>
                        {doctor.isVerified && (
                          <BadgeCheck size={15} className="shrink-0 text-[#0c7875]" aria-label="Verified doctor" />
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs font-bold text-[#263e70]">{doctor.specialization}</p>
                      <p className="mt-1 truncate text-xs text-slate-700">
                        {doctor.qualification || t("p13.home.yearsExperience", { count: doctor.experience || 0 })}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {(doctor.consultationMode || []).slice(0, 2).map((mode) => (
                          <span
                            key={mode}
                            className="rounded-lg bg-[#e8f0fb] px-2 py-0.5 text-[11px] font-bold text-[#263e70]"
                          >
                            {mode === "home_visit"
                              ? t("home.search.homeVisit")
                              : mode === "online"
                                ? t("home.search.online")
                                : t("home.search.inClinic")}
                          </span>
                        ))}
                        {doctor.city && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            <MapPin size={10} aria-hidden="true" /> {doctor.city}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[rgba(58,91,160,0.12)] pt-3 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-[#0a1220]">
                      <Star size={13} className="fill-[#cba135] text-[#cba135]" aria-hidden="true" />
                      <span>{Number(doctor.rating || 0).toFixed(1)}</span>
                      <span className="font-normal text-slate-700">
                        ({doctor.totalReviews || 0})
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-[#0a1220]">₹{doctor.fees}</span>
                  </div>
                </GlassPanel>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
