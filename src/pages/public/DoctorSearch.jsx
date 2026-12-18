import { useEffect, useRef, useState } from "react";
import { ArrowRight, Calendar, Filter, History, MapPin, Search, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import SEOMeta, { buildDoctorListJsonLd } from "../../components/shared/SEOMeta";
import BookingAuthGate from "../../components/public/BookingAuthGate";
import CoverageMap from "../../components/public/CoverageMap";
import { useAuth } from "../../context/AuthContext";
import { useI18n } from "../../i18n/I18nContext";
import { getRecentlyViewed } from "../../utils/recentlyViewed";
import PageHero from "../../public/layout/PageHero";
import GlassPanel from "../../public/ui/GlassPanel";
import { EmptyState, ErrorState, SkeletonGrid } from "../../public/ui/StateBlocks";
import { useDoctorSearch } from "../../public/hooks/useDoctorSearch";
import PublicDoctorCard from "../../public/sections/doctors/PublicDoctorCard";

const SORTS = [
  ["rating", "p13.search.highestRated"],
  ["experience", "p13.search.mostExperienced"],
  ["fees_asc", "p13.search.lowestFees"],
  ["fees_desc", "p13.search.highestFees"],
  ["reviews", "p13.search.mostReviewed"],
  ["newest", "p13.search.recentlyVerified"],
];

export default function DoctorSearch() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const {
    doctors,
    meta,
    master,
    coverage,
    pagination,
    loading,
    error,
    metaError,
    savedIds,
    availability,
    filters,
    name,
    sort,
    page,
    activeCount,
    updateFilter,
    updateLocation,
    resetFilters,
    toggleSave,
    retry,
  } = useDoctorSearch({ params, setParams, user, t });

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [compare, setCompare] = useState([]);
  const [showMap, setShowMap] = useState(false);
  const [authGate, setAuthGate] = useState({ open: false, doctor: null });
  const [recent] = useState(() => getRecentlyViewed());
  const [searchValue, setSearchValue] = useState(name);
  const debounceRef = useRef(null);

  useEffect(() => { setSearchValue(name); }, [name]);

  const updateName = (value) => {
    clearTimeout(debounceRef.current);
    setSearchValue(value);
    debounceRef.current = setTimeout(() => updateFilter("name", value.trim()), 350);
  };

  const toggleCompare = (id) =>
    setCompare((curr) => (curr.includes(id) ? curr.filter((x) => x !== id) : curr.length < 4 ? [...curr, id] : curr));

  const book = (doctor) => {
    if (user?.role === "patient") {
      window.location.href = `/patient/appointments/book?doctorId=${doctor.id}`;
    } else {
      setAuthGate({ open: true, doctor });
    }
  };

  const subtitle = error
    ? t("pub.filters.resultsUnavailable")
    : loading
      ? t("p12.search.searching")
      : t("p12.search.resultSummary", { count: pagination.total });

  return (
    <div>
      <SEOMeta
        title={t("p11.doctor_search.auto36")}
        description={t("p11.doctor_search.auto38")}
        canonical={params.toString() ? `/doctors?${params.toString()}` : "/doctors"}
        robots={params.toString() ? "noindex,follow" : "index,follow"}
        jsonLd={!params.toString() && doctors.length ? buildDoctorListJsonLd(doctors) : undefined}
      />

      <PageHero
        kicker={t("p11.doctor_search.auto10")}
        title={`${t("p11.doctor_search.auto8")}${t("p11.doctor_search.auto9")}`}
        subtitle={subtitle}
        stage="doctors"
        actions={
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-[rgba(58,91,160,0.24)] bg-white px-4 py-2.5 text-xs font-extrabold text-[#0a1220] lg:hidden"
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            {t("p14.public.filters")} {activeCount ? `(${activeCount})` : ""}
          </button>
        }
      />

      <section className="public-shell pb-10">
        <div className="grid gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
          <aside className={`${filtersOpen ? "block" : "hidden"} lg:block`}>
            <GlassPanel strong className="sticky top-24 p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#0a1220]">
                  <Filter size={14} className="text-[#0c7875]" aria-hidden="true" />
                  <span>{t("p11.doctor_search.auto11")}</span>
                </div>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-extrabold text-[#263e70] hover:text-[#0c7875]"
                >
                  {t("p11.doctor_search.auto12")}
                </button>
              </div>

              <div className="mt-5 space-y-4">
                {[
                  ["specialization", t("p12.search.specialization"), master.specializations.map((i) => i.name)],
                  ["state", t("p12.search.state"), master.states.map((i) => i.name)],
                  ["district", t("p12.search.district"), master.districts.map((i) => i.name)],
                  ["city", t("p12.search.city"), master.cities.map((i) => i.name)],
                  ["language", t("p12.search.language"), meta.languages],
                ].map(([key, label, options]) => (
                  <label key={key} className="block">
                    <span className="mb-1.5 block text-xs font-extrabold text-[#0a1220]">{label}</span>
                    <select
                      value={filters[key]}
                      disabled={(key === "district" && !filters.state) || (key === "city" && !filters.district)}
                      onChange={(e) =>
                        key === "state" || key === "district"
                          ? updateLocation(key, e.target.value)
                          : updateFilter(key, e.target.value)
                      }
                      className="w-full rounded-xl border border-[rgba(58,91,160,0.22)] bg-white px-3 py-2.5 text-xs font-semibold text-[#0a1220] outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600"
                    >
                      <option value="">{t(`pub.filters.all_${key}`)}</option>
                      {(options || []).map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </label>
                ))}

                <label className="block">
                  <span className="mb-1.5 block text-xs font-extrabold text-[#0a1220]">{t("p11.doctor_search.auto13")}</span>
                  <select
                    value={filters.mode}
                    onChange={(e) => updateFilter("mode", e.target.value)}
                    className="w-full rounded-xl border border-[rgba(58,91,160,0.22)] bg-white px-3 py-2.5 text-xs font-semibold text-[#0a1220] outline-none"
                  >
                    <option value="">{t("p11.doctor_search.auto14")}</option>
                    <option value="online">{t("p11.doctor_search.auto15")}</option>
                    <option value="offline">{t("p11.doctor_search.auto16")}</option>
                    <option value="home_visit">{t("p11.doctor_search.auto17")}</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-extrabold text-[#0a1220]">{t("p11.doctor_search.auto18")}</span>
                  <select
                    value={filters.minExp}
                    onChange={(e) => updateFilter("minExp", e.target.value)}
                    className="w-full rounded-xl border border-[rgba(58,91,160,0.22)] bg-white px-3 py-2.5 text-xs font-semibold text-[#0a1220] outline-none"
                  >
                    <option value="">{t("p11.doctor_search.auto19")}</option>
                    {[5, 10, 15, 20].map((x) => <option key={x} value={x}>{x}+ {t("p12.search.years")}</option>)}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-extrabold text-[#0a1220]">{t("p11.doctor_search.auto20")}</span>
                  <select
                    value={filters.maxFees}
                    onChange={(e) => updateFilter("maxFees", e.target.value)}
                    className="w-full rounded-xl border border-[rgba(58,91,160,0.22)] bg-white px-3 py-2.5 text-xs font-semibold text-[#0a1220] outline-none"
                  >
                    <option value="">{t("p11.doctor_search.auto21")}</option>
                    {[500, 1000, 1500, 2500, 5000].map((x) => (
                      <option key={x} value={x}>{t("p12.search.upTo")} ₹{x}</option>
                    ))}
                  </select>
                </label>

                <div>
                  <span className="mb-1.5 block text-xs font-extrabold text-[#0a1220]">{t("p11.doctor_search.auto22")}</span>
                  <div className="grid grid-cols-4 gap-1">
                    {[3, 3.5, 4, 4.5].map((x) => (
                      <button
                        type="button"
                        key={x}
                        onClick={() => updateFilter("minRating", filters.minRating === String(x) ? "" : String(x))}
                        className={`rounded-lg py-2 text-xs font-extrabold ${
                          filters.minRating === String(x)
                            ? "bg-[#0a1220] text-[#35c4c0]"
                            : "border border-[rgba(58,91,160,0.16)] bg-white text-[#0a1220]"
                        }`}
                      >
                        {x}+
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-t border-[rgba(58,91,160,0.12)] pt-4">
                  {[
                    ["availableToday", t("p12.search.availableToday")],
                    ["availableTomorrow", t("p12.search.availableTomorrow")],
                    ["weekend", t("p12.search.weekend")],
                    ["emergency", t("p12.search.emergency")],
                  ].map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-xs font-semibold text-[#0a1220]">
                      <input
                        type="checkbox"
                        checked={filters[key] === "true"}
                        onChange={() => updateFilter(key, filters[key] === "true" ? "" : "true")}
                        className="accent-[#0c7875]"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </GlassPanel>
          </aside>

          <div className="min-w-0 space-y-5">
            {metaError && <ErrorState title={t("pub.filters.loadFailedTitle")} message={metaError} />}

            <GlassPanel strong className="p-3">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <label className="relative flex-1">
                  <span className="sr-only">{t("p11.doctor_search.auto37")}</span>
                  <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#263e70]" aria-hidden="true" />
                  <input
                    value={searchValue}
                    onChange={(e) => updateName(e.target.value)}
                    placeholder={t("p11.doctor_search.auto37")}
                    className="w-full rounded-xl border border-[rgba(58,91,160,0.2)] bg-white py-3 pl-10 pr-9 text-sm font-semibold text-[#0a1220] outline-none placeholder:font-normal placeholder:text-slate-600 focus:border-[#3a5ba0]"
                  />
                  {searchValue && (
                    <button
                      type="button"
                      aria-label={t("pub.filters.clearAll")}
                      onClick={() => updateName("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-700 hover:text-[#0a1220]"
                    >
                      <X size={14} />
                    </button>
                  )}
                </label>

                <select
                  aria-label="Sort doctors"
                  value={sort}
                  onChange={(e) => updateFilter("sort", e.target.value)}
                  className="rounded-xl border border-[rgba(58,91,160,0.2)] bg-white px-3 py-3 text-xs font-extrabold text-[#0a1220] outline-none sm:w-52"
                >
                  {SORTS.map(([value, labelKey]) => (
                    <option key={value} value={value}>{t(labelKey)}</option>
                  ))}
                </select>
              </div>

              {recent.length > 0 && (
                <div className="mt-3 flex items-center gap-2 overflow-x-auto border-t border-[rgba(58,91,160,0.12)] pt-3">
                  <History size={13} className="shrink-0 text-slate-700" aria-hidden="true" />
                  {recent.slice(0, 4).map((d) => (
                    <Link
                      key={d.id}
                      to={`/doctors/${d.id}`}
                      className="shrink-0 rounded-lg bg-[#e8f0fb] px-2.5 py-1 text-xs font-bold text-[#263e70] hover:bg-[#35c4c0] hover:text-[#0a1220]"
                    >
                      {d.name}
                    </Link>
                  ))}
                </div>
              )}
            </GlassPanel>

            {loading ? (
              <SkeletonGrid count={6} className="grid gap-5 xl:grid-cols-2" cardClass="h-72" />
            ) : error ? (
              <ErrorState
                title={t("pub.filters.loadFailedTitle")}
                message={error}
                retryLabel={t("pub.filters.retry")}
                onRetry={retry}
              />
            ) : !doctors.length ? (
              <EmptyState
                icon={Search}
                title={t("p11.doctor_search.auto23")}
                message={t("p11.doctor_search.auto24")}
                actionLabel={t("p11.doctor_search.auto25")}
                onAction={resetFilters}
              />
            ) : (
              <div className="grid gap-5 xl:grid-cols-2">
                {doctors.map((doctor) => (
                  <PublicDoctorCard
                    key={doctor.id}
                    doctor={doctor}
                    selected={compare.includes(doctor.id)}
                    saved={savedIds.includes(String(doctor.id))}
                    availability={availability[String(doctor.id)]}
                    onSave={user?.role === "patient" ? toggleSave : null}
                    onCompare={toggleCompare}
                    onBook={book}
                    t={t}
                    locale={locale}
                  />
                ))}
              </div>
            )}

            {!error && pagination.pages > 1 && (
              <GlassPanel strong className="flex items-center justify-between p-3.5">
                <p className="text-xs font-bold text-slate-700">
                  {t("p13.search.pageOf", { page: pagination.page, pages: pagination.pages })}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => updateFilter("page", String(page - 1))}
                    className="rounded-xl border border-[rgba(58,91,160,0.2)] bg-white px-3.5 py-2 text-xs font-extrabold text-[#0a1220] disabled:opacity-45"
                  >
                    {t("p11.doctor_search.auto26")}
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.pages}
                    onClick={() => updateFilter("page", String(page + 1))}
                    className="rounded-xl bg-[#0a1220] px-3.5 py-2 text-xs font-extrabold text-white disabled:opacity-45"
                  >
                    {t("p11.doctor_search.auto27")}
                  </button>
                </div>
              </GlassPanel>
            )}
          </div>
        </div>
      </section>

      <section className="public-shell pt-2 pb-10">
        <button
          type="button"
          onClick={() => setShowMap((value) => !value)}
          aria-expanded={showMap}
          aria-controls="doctor-discovery-map"
          className="mb-3 rounded-xl border border-[rgba(58,91,160,0.24)] bg-white px-4 py-2 text-xs font-extrabold text-[#0a1220] lg:hidden"
        >
          {showMap ? t("p12.coverage.hideMap") : t("p12.coverage.showMap")}
        </button>
        <div id="doctor-discovery-map" className={showMap ? "block" : "hidden lg:block"}>
          <CoverageMap
            coverage={coverage}
            selectedState={filters.state}
            selectedDistrict={filters.district}
            onSelectState={(value) => updateLocation("state", value)}
            onSelectDistrict={(value) => updateLocation("district", value)}
          />
        </div>
      </section>

      <section className="public-shell pb-10">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            [ShieldCheck, t("p11.doctor_search.auto30"), t("p11.doctor_search.auto31")],
            [Calendar, t("p11.doctor_search.auto32"), t("p11.doctor_search.auto33")],
            [MapPin, t("p11.doctor_search.auto34"), t("p11.doctor_search.auto35")],
          ].map(([Icon, title, desc]) => (
            <GlassPanel key={title} strong className="p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e8f0fb] text-[#263e70]">
                <Icon size={17} aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-xs font-extrabold text-[#0a1220]">{title}</h2>
              <p className="mt-1 text-xs leading-5 text-slate-700">{desc}</p>
            </GlassPanel>
          ))}
        </div>
      </section>

      {compare.length >= 2 && (
        <div className="fixed inset-x-0 bottom-4 z-40 px-4">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 rounded-2xl border border-[#35c4c0] bg-[#0a1220] px-5 py-3.5 text-white shadow-2xl">
            <div>
              <p className="text-xs font-extrabold">{t("p12.search.compareReady", { count: compare.length })}</p>
              <p className="mt-0.5 text-xs text-[#cbd5e1]">{t("p11.doctor_search.auto28")}</p>
            </div>
            <Link
              to={`/doctors/compare?ids=${compare.join(",")}`}
              className="mc-btn-pulse inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
            >
              {t("p11.doctor_search.auto29")} <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      <BookingAuthGate
        isOpen={authGate.open}
        onClose={() => setAuthGate({ open: false, doctor: null })}
        doctorId={authGate.doctor?.id}
        doctorName={authGate.doctor?.name}
        specialization={authGate.doctor?.specialization}
      />
    </div>
  );
}
