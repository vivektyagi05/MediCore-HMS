import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Compass, MapPin, Search, ShieldCheck, Stethoscope } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import GlassPanel from "../../ui/GlassPanel";
import { HERO_SEQUENCE, usePrefersReducedMotion } from "../../motion/presets";

export default function HeroSearchSection({ meta, stats, t }) {
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const [search, setSearch] = useState({ q: "", city: "", mode: "" });

  const cities = Array.isArray(meta?.cities) ? meta.cities : [];
  const quickSpecs = Array.isArray(meta?.specializations) ? meta.specializations.slice(0, 5) : [];

  const handleSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.q.trim()) params.set("name", search.q.trim());
    if (search.city) params.set("city", search.city);
    if (search.mode) params.set("mode", search.mode);
    navigate(`/doctors?${params.toString()}`);
  };

  return (
    <section className="public-shell relative pt-10 pb-14 sm:pt-14 sm:pb-20 lg:pt-20 lg:pb-28">
      <motion.div
        variants={reducedMotion ? undefined : HERO_SEQUENCE.container}
        initial={reducedMotion ? false : "hidden"}
        animate={reducedMotion ? false : "visible"}
        className="max-w-3xl"
      >
        <motion.div
          variants={reducedMotion ? undefined : HERO_SEQUENCE.item}
          className="inline-flex items-center gap-2 rounded-full border border-[rgba(58,91,160,0.2)] bg-white/85 px-3.5 py-1.5 text-xs font-extrabold text-[#263e70] shadow-sm backdrop-blur-sm"
        >
          <ShieldCheck size={14} className="text-[#0c7875]" aria-hidden="true" />
          <span>{t("pub.home.heroKicker")}</span>
        </motion.div>

        <motion.h1
          variants={reducedMotion ? undefined : HERO_SEQUENCE.item}
          className="mc-type-display mt-5 text-[#0a1220]"
        >
          {t("pub.home.heroTitle")}
        </motion.h1>

        <motion.p
          variants={reducedMotion ? undefined : HERO_SEQUENCE.item}
          className="mc-type-body-lg mt-5 max-w-2xl text-slate-700"
        >
          {t("pub.home.heroSubtitle")}
        </motion.p>

        <motion.div variants={reducedMotion ? undefined : HERO_SEQUENCE.item} className="mt-8">
          <GlassPanel strong className="p-3 sm:p-4">
            <form onSubmit={handleSearch} className="grid gap-2.5 sm:grid-cols-[1.4fr_0.9fr_0.85fr_auto]">
              <label className="relative block">
                <span className="sr-only">{t("home.search.placeholder")}</span>
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#263e70]" aria-hidden="true" />
                <input
                  value={search.q}
                  onChange={(e) => setSearch((prev) => ({ ...prev, q: e.target.value }))}
                  placeholder={t("home.search.placeholder")}
                  className="w-full rounded-xl border border-[rgba(58,91,160,0.2)] bg-white py-3 pl-10 pr-3 text-sm font-semibold text-[#0a1220] outline-none placeholder:font-normal placeholder:text-slate-600 focus:border-[#3a5ba0]"
                />
              </label>

              <label className="relative block">
                <span className="sr-only">{t("pub.filters.all_city")}</span>
                <MapPin size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#263e70]" aria-hidden="true" />
                <select
                  aria-label={t("pub.filters.all_city")}
                  value={search.city}
                  onChange={(e) => setSearch((prev) => ({ ...prev, city: e.target.value }))}
                  className="w-full rounded-xl border border-[rgba(58,91,160,0.2)] bg-white py-3 pl-9 pr-3 text-sm font-semibold text-[#0a1220] outline-none focus:border-[#3a5ba0]"
                >
                  <option value="">{t("pub.filters.all_city")}</option>
                  {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>

              <label className="relative block">
                <span className="sr-only">{t("home.search.anyMode")}</span>
                <Stethoscope size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#263e70]" aria-hidden="true" />
                <select
                  aria-label={t("home.search.anyMode")}
                  value={search.mode}
                  onChange={(e) => setSearch((prev) => ({ ...prev, mode: e.target.value }))}
                  className="w-full rounded-xl border border-[rgba(58,91,160,0.2)] bg-white py-3 pl-9 pr-3 text-sm font-semibold text-[#0a1220] outline-none focus:border-[#3a5ba0]"
                >
                  <option value="">{t("home.search.anyMode")}</option>
                  <option value="online">{t("home.search.online")}</option>
                  <option value="offline">{t("home.search.inClinic")}</option>
                  <option value="home_visit">{t("home.search.homeVisit")}</option>
                </select>
              </label>

              <button
                type="submit"
                className="mc-btn-pulse inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold"
              >
                {t("pub.home.searchAction")} <ArrowRight size={15} aria-hidden="true" />
              </button>
            </form>

            {quickSpecs.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[rgba(58,91,160,0.12)] pt-3 text-xs">
                <span className="font-bold text-slate-700">{t("home.search.popular")}</span>
                {quickSpecs.map((spec) => (
                  <Link
                    key={spec}
                    to={`/doctors?specialization=${encodeURIComponent(spec)}`}
                    className="rounded-lg border border-[rgba(58,91,160,0.18)] bg-[#e8f0fb]/70 px-2.5 py-1 font-bold text-[#263e70] transition hover:bg-[#35c4c0] hover:text-[#0a1220]"
                  >
                    {spec}
                  </Link>
                ))}
              </div>
            )}
          </GlassPanel>
        </motion.div>

        <motion.div
          variants={reducedMotion ? undefined : HERO_SEQUENCE.item}
          className="mt-6 flex flex-wrap items-center gap-4 text-xs font-bold text-slate-700"
        >
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 rounded-xl border border-[rgba(10,18,32,0.18)] bg-white/85 px-4 py-2.5 text-[#0a1220] backdrop-blur-sm transition hover:border-[#3a5ba0] hover:bg-[#e8f0fb]"
          >
            <Compass size={15} className="text-[#0c7875]" aria-hidden="true" />
            {t("pub.home.exploreAction")}
          </Link>
          {stats?.verifiedDoctors !== undefined && (
            <span className="rounded-xl bg-white/75 px-3.5 py-2 backdrop-blur-sm">
              <strong className="text-[#0a1220]">{stats.verifiedDoctors}</strong> {t("home.stats.verifiedDoctors")}
            </span>
          )}
          {stats?.totalCities !== undefined && (
            <span className="rounded-xl bg-white/75 px-3.5 py-2 backdrop-blur-sm">
              <strong className="text-[#0a1220]">{stats.totalCities}</strong> {t("home.stats.citiesCovered")}
            </span>
          )}
        </motion.div>
      </motion.div>
    </section>
  );
}
