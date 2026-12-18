import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, FileText, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { publicApi } from "../../api/publicApi";
import { useI18n } from "../../i18n/I18nContext";
import SEOMeta, { buildBreadcrumbJsonLd } from "../../components/shared/SEOMeta";
import HospitalVisual from "../../components/public/HospitalVisual";
import PageHero from "../../public/layout/PageHero";
import GlassPanel from "../../public/ui/GlassPanel";
import { EmptyState, ErrorState, SkeletonGrid } from "../../public/ui/StateBlocks";

export default function Articles() {
  const { t, locale } = useI18n();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState({ articles: [], pagination: null });
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadSeq, setReloadSeq] = useState(0);

  const search = params.get("search") || "";
  const category = params.get("category") || "";
  const page = Number(params.get("page") || 1);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");

    Promise.all([
      publicApi.getArticles(
        { search: search || undefined, category: category || undefined, page, locale, limit: 12 },
        { signal: controller.signal },
      ),
      publicApi.getArticleCategories(),
    ])
      .then(([a, c]) => {
        if (!active) return;
        setData(a.data || { articles: [], pagination: null });
        setCats(c.data?.categories || []);
      })
      .catch((err) => {
        if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") return;
        if (active) setError(t("p19.articles.loadError"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [search, category, page, locale, t, reloadSeq]);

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
        title={t("p19.articles.title")}
        description={t("p19.articles.subtitle")}
        canonical="/articles"
        locale={locale}
        robots={params.toString() ? "noindex,follow" : "index,follow"}
        jsonLd={buildBreadcrumbJsonLd([{ name: t("nav.home"), url: "/" }, { name: t("nav.articles"), url: "/articles" }])}
      />

      <PageHero
        kicker={t("p13.articles.published")}
        title={t("p19.articles.title")}
        subtitle={t("p19.articles.subtitle")}
        stage="trust"
      />

      <section className="public-shell space-y-6 pb-12">
        <GlassPanel strong className="p-3.5">
          <div className="grid gap-3 md:grid-cols-[1fr_0.5fr]">
            <label className="relative block">
              <span className="sr-only">{t("p19.articles.search")}</span>
              <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#263e70]" aria-hidden="true" />
              <input
                aria-label={t("p19.articles.search")}
                value={search}
                onChange={(e) => update("search", e.target.value)}
                placeholder={t("p19.articles.search")}
                className="w-full rounded-xl border border-[rgba(58,91,160,0.2)] bg-white py-3 pl-10 pr-3 text-sm font-semibold text-[#0a1220] outline-none placeholder:font-normal placeholder:text-slate-600 focus:border-[#3a5ba0]"
              />
            </label>
            <select
              aria-label={t("p19.articles.category")}
              value={category}
              onChange={(e) => update("category", e.target.value)}
              className="rounded-xl border border-[rgba(58,91,160,0.2)] bg-white px-3 py-3 text-sm font-semibold text-[#0a1220] outline-none"
            >
              <option value="">{t("p19.articles.allCategories")}</option>
              {cats.map((c) => (
                <option key={c.name} value={c.name}>{c.name} · {c.count}</option>
              ))}
            </select>
          </div>
        </GlassPanel>

        {loading ? (
          <SkeletonGrid count={6} cardClass="h-84" />
        ) : error ? (
          <ErrorState
            title={t("pub.filters.loadFailedTitle")}
            message={error}
            retryLabel={t("p19.common.retry")}
            onRetry={() => setReloadSeq((n) => n + 1)}
          />
        ) : !data.articles.length ? (
          <EmptyState
            icon={FileText}
            title={t("p19.articles.empty")}
            actionLabel={t("pub.filters.clearAll")}
            onAction={() => setParams(new URLSearchParams())}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {data.articles.map((a) => (
              <Link key={a.slug} to={`/articles/${a.slug}`} className="block">
                <GlassPanel strong interactive className="flex h-full flex-col overflow-hidden p-0">
                  {a.bannerImage ? (
                    <img src={a.bannerImage} alt={a.title} loading="lazy" className="h-48 w-full object-cover" />
                  ) : (
                    <HospitalVisual name="medicore-diagnostics-suite" alt={a.title} className="h-48 w-full" />
                  )}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                        <CalendarDays size={12} aria-hidden="true" />
                        <span>
                          {a.publishedAt
                            ? new Date(a.publishedAt).toLocaleDateString(locale === "hi" ? "hi-IN" : "en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : t("p19.articles.published")}
                        </span>
                      </div>
                      <h2 className="mt-2.5 text-lg font-extrabold leading-6 text-[#0a1220]">{a.title}</h2>
                      {a.excerpt && <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-700">{a.excerpt}</p>}
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1 text-xs font-extrabold text-[#0c7875]">
                      {t("p13.articles.read")} <ArrowRight size={13} aria-hidden="true" />
                    </span>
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
              onClick={() => update("page", String(data.pagination.page - 1))}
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
