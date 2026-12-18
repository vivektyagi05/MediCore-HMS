import { Suspense, lazy } from "react";
import SEOMeta, { buildOrganizationJsonLd, buildWebSiteJsonLd } from "../../components/shared/SEOMeta";
import { useI18n } from "../../i18n/I18nContext";
import { useHomeData } from "../../public/hooks/useHomeData";
import { useScrollProgress } from "../../public/motion/presets";
import { resolveStageFromProgress } from "../../public/three/stages/coreMorphTargets";
import PosterFallback from "../../public/three/PosterFallback";
import HeroSearchSection from "../../public/sections/home/HeroSearchSection";
import SpecialtyFanSection from "../../public/sections/home/SpecialtyFanSection";
import FeaturedDoctorsSection from "../../public/sections/home/FeaturedDoctorsSection";
import CoverageBandSection from "../../public/sections/home/CoverageBandSection";
import BookingStepsSection from "../../public/sections/home/BookingStepsSection";
import TrustTestimonialsSection from "../../public/sections/home/TrustTestimonialsSection";

const LazyCareCanvas = lazy(() => import("../../public/three/CareCanvas"));

export default function Home() {
  const { t } = useI18n();
  const scrollProgress = useScrollProgress();
  const activeStage = resolveStageFromProgress(scrollProgress);
  const { loading, error, stats, featured, meta, seo, specialties, articles, testimonials, coverage, facilities, reload } =
    useHomeData();

  return (
    <div className="relative overflow-x-clip">
      <SEOMeta
        title={seo?.title || t("meta.tagline")}
        description={seo?.description || t("meta.description")}
        canonical={seo?.canonical || "/"}
        jsonLd={[buildOrganizationJsonLd(seo), buildWebSiteJsonLd(seo)]}
      />

      {/* Persistent Single Glass Care Core Backdrop behind Home scroll chapters */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 right-0 z-0 hidden w-[46vw] max-w-[680px] items-center justify-center opacity-85 lg:flex"
      >
        <Suspense fallback={<PosterFallback stage={activeStage} />}>
          <LazyCareCanvas stage={activeStage} progress={scrollProgress} className="h-[520px] w-full" />
        </Suspense>
      </div>

      {/* Live non-intrusive stage indicator pill on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-5 right-5 z-20 hidden rounded-full border border-[rgba(58,91,160,0.2)] bg-white/88 px-3.5 py-1.5 text-xs font-extrabold text-[#263e70] shadow-sm backdrop-blur-md xl:flex xl:items-center xl:gap-2"
      >
        <span className="h-2 w-2 rounded-full bg-[#35c4c0]" />
        <span>{t(`pub.home.stages.${activeStage}`)}</span>
      </div>

      <div className="relative z-10">
        <HeroSearchSection meta={meta} stats={stats} t={t} />
        <SpecialtyFanSection
          specialties={specialties}
          loading={loading}
          error={error}
          onRetry={reload}
          t={t}
        />
        <FeaturedDoctorsSection
          featured={featured}
          loading={loading}
          error={error}
          onRetry={reload}
          t={t}
        />
        <CoverageBandSection coverage={coverage} facilities={facilities} t={t} />
        <BookingStepsSection t={t} />
        <TrustTestimonialsSection
          stats={stats}
          testimonials={testimonials}
          articles={articles}
          t={t}
        />
      </div>
    </div>
  );
}
