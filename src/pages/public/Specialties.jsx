import { ArrowUpRight, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import SEOMeta from "../../components/shared/SEOMeta";
import { publicApi } from "../../api/publicApi";
import { useI18n } from "../../i18n/I18nContext";
import PageHero from "../../public/layout/PageHero";
import GlassPanel from "../../public/ui/GlassPanel";
import { EmptyState, ErrorState, SkeletonGrid } from "../../public/ui/StateBlocks";
import { usePublicResource } from "../../public/hooks/usePublicResource";

export default function Specialties() {
  const { t } = useI18n();
  const { data, loading, error, retry } = usePublicResource(
    () => publicApi.getSpecialties(),
    [],
  );

  const specialties = data?.data?.specialties || [];

  return (
    <div>
      <SEOMeta
        title={t("pub.specialtiesPage.seoTitle")}
        description={t("pub.specialtiesPage.seoDescription")}
        canonical="/specialties"
      />

      <PageHero
        kicker={t("home.specialties.badge")}
        title={t("pub.specialtiesPage.heading")}
        subtitle={t("pub.specialtiesPage.subtitle")}
        stage="specialties"
      />

      <section className="public-shell pb-12">
        {loading ? (
          <SkeletonGrid count={6} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" cardClass="h-44" />
        ) : error ? (
          <ErrorState
            title={t("pub.filters.loadFailedTitle")}
            message={error}
            retryLabel={t("pub.filters.retry")}
            onRetry={retry}
          />
        ) : !specialties.length ? (
          <EmptyState
            icon={Stethoscope}
            title={t("pub.specialtiesPage.emptyTitle")}
            message={t("pub.specialtiesPage.emptyHint")}
            actionLabel={t("nav.findDoctors")}
            actionTo="/doctors"
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {specialties.map((spec) => (
              <Link key={spec.name} to={`/doctors?specialization=${encodeURIComponent(spec.name)}`} className="block">
                <GlassPanel strong interactive className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0a1220] text-[#35c4c0]">
                        <Stethoscope size={19} aria-hidden="true" />
                      </span>
                      <span className="rounded-lg bg-[#e8f0fb] px-2.5 py-1 text-xs font-extrabold text-[#263e70]">
                        {t("pub.specialtiesPage.doctorsAvailable", { count: spec.doctorCount || 0 })}
                      </span>
                    </div>
                    <h2 className="mc-type-h3 mt-5 text-[#0a1220]">{spec.name}</h2>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[rgba(58,91,160,0.12)] pt-3 text-xs font-extrabold text-[#263e70]">
                    <span>{t("pub.specialtiesPage.browseDoctors")}</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </div>
                </GlassPanel>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
