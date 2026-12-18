import { useEffect, useState } from "react";
import { ArrowRight, IndianRupee, Search, ShieldCheck, Stethoscope } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { publicApi } from "../../api/publicApi";
import { useI18n } from "../../i18n/I18nContext";
import SEOMeta, { buildBreadcrumbJsonLd } from "../../components/shared/SEOMeta";
import HospitalVisual from "../../components/public/HospitalVisual";
import PageHero from "../../public/layout/PageHero";
import GlassPanel from "../../public/ui/GlassPanel";
import { EmptyState, ErrorState, SkeletonGrid } from "../../public/ui/StateBlocks";

export default function Services() {
  const { t, locale } = useI18n();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState({ services: [], pagination: null });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadSeq, setReloadSeq] = useState(0);

  const search = params.get("search") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "";
  const page = Number(params.get("page") || 1);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");

    Promise.all([
      publicApi.getServices(
        { search: search || undefined, category: category || undefined, sort: sort || undefined, page, locale, limit: 12 },
        { signal: controller.signal },
      ),
      publicApi.getServiceCategories(),
    ])
      .then(([s, c]) => {
        if (!active) return;
        setData(s.data || { services: [], pagination: null });
        setCategories(c.data?.categories || []);
      })
      .catch((err) => {
        if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") return;
        if (active) setError(t("p11.shared.servicesLoadError"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [search, category, sort, page, locale, t, reloadSeq]);

  const update = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    if (k !== "page") next.delete("page");
    setParams(next);
  };

  return (
    <div>
      <SEOMeta
        title={t("p11.services.auto17")}
        description={t("p11.services.auto19")}
        canonical="/services"
        locale={locale}
        robots={params.toString() ? "noindex,follow" : "index,follow"}
        jsonLd={buildBreadcrumbJsonLd([{ name: t("nav.home"), url: "/" }, { name: t("nav.services"), url: "/services" }])}
      />

      <PageHero
        kicker={t("p11.services.auto1")}
        title={`${t("p11.services.auto2")} ${t("p11.services.auto3")}`}
        subtitle={t("p11.services.auto4")}
        stage="booking"
        meta={
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(58,91,160,0.2)] bg-white px-3.5 py-2 text-xs font-bold text-[#0a1220]">
            <ShieldCheck size={14} className="text-[#0c7875]" aria-hidden="true" />
            {t("p11.services.auto5")}
          </span>
        }
      />

      <section className="public-shell space-y-6 pb-12">
        <GlassPanel strong className="p-3.5">
          <div className="grid gap-3 md:grid-cols-[1fr_0.5fr_0.4fr]">
            <label className="relative block">
              <span className="sr-only">{t("p11.services.auto18")}</span>
              <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#263e70]" aria-hidden="true" />
              <input
                aria-label={t("p11.services.auto18")}
                value={search}
                onChange={(e) => update("search", e.target.value)}
                placeholder={t("p11.services.auto18")}
                className="w-full rounded-xl border border-[rgba(58,91,160,0.2)] bg-white py-3 pl-10 pr-3 text-sm font-semibold text-[#0a1220] outline-none placeholder:font-normal placeholder:text-slate-600 focus:border-[#3a5ba0]"
              />
            </label>

            <select
              aria-label={t("p11.services.auto6")}
              value={category}
              onChange={(e) => update("category", e.target.value)}
              className="rounded-xl border border-[rgba(58,91,160,0.2)] bg-white px-3 py-3 text-sm font-semibold text-[#0a1220] outline-none"
            >
              <option value="">{t("p19.services.allCategories")}</option>
              {categories.map((c) => (
                <option key={c.name} value={c.name}>{c.name} · {c.count}</option>
              ))}
            </select>

            <select
              aria-label={t("p19.services.sort")}
              value={sort}
              onChange={(e) => update("sort", e.target.value)}
              className="rounded-xl border border-[rgba(58,91,160,0.2)] bg-white px-3 py-3 text-sm font-semibold text-[#0a1220] outline-none"
            >
              <option value="">{t("p19.services.sort")}</option>
              <option value="featured">{t("p19.services.featuredSort")}</option>
              <option value="price_asc">{t("p19.services.lowToHigh")}</option>
              <option value="price_desc">{t("p19.services.highToLow")}</option>
            </select>
          </div>
        </GlassPanel>

        {loading ? (
          <SkeletonGrid count={6} cardClass="h-80" />
        ) : error ? (
          <ErrorState
            title={t("pub.filters.loadFailedTitle")}
            message={error}
            retryLabel={t("p19.common.retry")}
            onRetry={() => setReloadSeq((n) => n + 1)}
          />
        ) : !data.services.length ? (
          <EmptyState
            icon={Stethoscope}
            title={t("p13.services.noServices")}
            actionLabel={t("pub.filters.clearAll")}
            onAction={() => setParams(new URLSearchParams())}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {data.services.map((s) => (
              <Link key={s.id} to={`/services/${s.slug}`} className="block">
                <GlassPanel strong interactive className="flex h-full flex-col overflow-hidden p-0">
                  {s.image ? (
                    <img src={s.image} alt={s.title} loading="lazy" className="h-44 w-full object-cover" />
                  ) : (
                    <HospitalVisual name="medicore-care-interior" alt={s.title} className="h-44 w-full" />
                  )}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#0c7875]">{s.category}</p>
                      <h2 className="mt-2 text-lg font-extrabold text-[#0a1220]">{s.title}</h2>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-700">{s.shortDescription || s.description}</p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-[rgba(58,91,160,0.12)] pt-4 text-xs">
                      <span className="flex items-center text-sm font-extrabold text-[#0a1220]">
                        <IndianRupee size={14} aria-hidden="true" />{s.price}
                      </span>
                      <span className="inline-flex items-center gap-1 font-extrabold text-[#263e70]">
                        {t("p13.services.explore")} <ArrowRight size={13} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </GlassPanel>
              </Link>
            ))}
          </div>
        )}

        {!error && data.pagination?.pages > 1 && (
          <div className="flex justify-center gap-2 pt-2">
            <button
              type="button"
              disabled={data.pagination.page <= 1}
              onClick={() => update("page", String(Math.max(1, data.pagination.page - 1)))}
              className="rounded-xl border border-[rgba(58,91,160,0.2)] bg-white px-4 py-2 text-xs font-extrabold text-[#0a1220] disabled:opacity-45"
            >
              {t("p11.doctor_search.auto26")}
            </button>
            <span className="rounded-xl bg-[#e8f0fb] px-4 py-2 text-xs font-extrabold text-[#0a1220]">
              {data.pagination.page} / {data.pagination.pages}
            </span>
            <button
              type="button"
              disabled={data.pagination.page >= data.pagination.pages}
              onClick={() => update("page", String(data.pagination.page + 1))}
              className="rounded-xl bg-[#0a1220] px-4 py-2 text-xs font-extrabold text-white disabled:opacity-45"
            >
              {t("p11.doctor_search.auto27")}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
