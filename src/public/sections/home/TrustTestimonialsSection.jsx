import { ArrowUpRight, FileText, ShieldCheck, Star } from "lucide-react";
import { Link } from "react-router-dom";
import DeepBand from "../../ui/DeepBand";
import GlassPanel from "../../ui/GlassPanel";

export default function TrustTestimonialsSection({ stats, testimonials = [], articles = [], t }) {
  const metricCards = [
    [stats?.verifiedDoctors ?? "—", t("home.stats.verifiedDoctors")],
    [stats?.totalConsultations !== undefined ? Number(stats.totalConsultations).toLocaleString() : "—", t("home.stats.consultationsDone")],
    [stats?.totalSpecializations ?? "—", t("home.stats.specializations")],
    [stats?.totalCities ?? "—", t("home.stats.citiesCovered")],
  ];

  return (
    <div id="journey-trust">
      {/* Verified Clinical Reviews & Published Articles */}
      {(testimonials.length > 0 || articles.length > 0) && (
        <section className="public-shell py-10 sm:py-14">
          <div className="grid gap-8 lg:grid-cols-2">
            {testimonials.length > 0 && (
              <div>
                <h2 className="mc-type-h3 text-[#0a1220]">{t("p13.home.patientReviews")}</h2>
                <div className="mt-4 space-y-3.5">
                  {testimonials.slice(0, 3).map((rev, idx) => (
                    <GlassPanel key={rev.id || idx} strong className="p-5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-extrabold text-[#0a1220]">{rev.patientName || t("nav.patients")}</span>
                        <span className="inline-flex items-center gap-1 font-extrabold text-[#785b12]">
                          <Star size={12} className="fill-[#cba135] text-[#cba135]" aria-hidden="true" />
                          {Number(rev.rating || 0).toFixed(1)}
                        </span>
                      </div>
                      <p className="mt-2.5 text-sm leading-6 text-slate-700">“{rev.comment}”</p>
                    </GlassPanel>
                  ))}
                </div>
              </div>
            )}

            {articles.length > 0 && (
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="mc-type-h3 text-[#0a1220]">{t("nav.articles")}</h2>
                  <Link to="/articles" className="text-xs font-extrabold text-[#263e70] hover:text-[#0c7875]">
                    {t("home.topRated.viewAll")}
                  </Link>
                </div>
                <div className="mt-4 space-y-3.5">
                  {articles.slice(0, 3).map((article) => (
                    <Link key={article.slug || article.id} to={`/articles/${article.slug}`} className="block">
                      <GlassPanel strong interactive className="p-5">
                        <div className="flex items-start gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e8f0fb] text-[#263e70]">
                            <FileText size={16} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-extrabold text-[#0a1220]">{article.title}</h3>
                            <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-700">{article.summary || article.excerpt}</p>
                          </div>
                        </div>
                      </GlassPanel>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Final Trust DeepBand */}
      <DeepBand>
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#35c4c0]/35 bg-white/8 px-3 py-1 text-xs font-extrabold text-[#35c4c0]">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>{t("home.hero.badge")}</span>
            </div>
            <h2 className="mc-type-h2 mt-4 text-white">{t("pub.home.trustTitle")}</h2>
            <p className="mc-type-body mt-3 max-w-xl text-[#cbd5e1]">{t("home.hero.subtext")}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/register"
                className="mc-btn-pulse inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold"
              >
                {t("pub.home.trustActionPrimary")} <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/8 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-white/14"
              >
                {t("pub.home.trustActionSecondary")}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {metricCards.map(([val, label]) => (
              <div key={label} className="rounded-2xl border border-white/12 bg-white/6 p-5">
                <p className="text-2xl font-extrabold text-white sm:text-3xl">{val}</p>
                <p className="mt-1 text-xs font-bold text-[#cbd5e1]">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </DeepBand>
    </div>
  );
}
