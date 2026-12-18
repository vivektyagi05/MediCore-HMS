import { ArrowLeft, Compass, Home, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import SEOMeta from "../../components/shared/SEOMeta";
import { useI18n } from "../../i18n/I18nContext";
import GlassPanel from "../../public/ui/GlassPanel";

function NotFound() {
  const { t } = useI18n();
  const navigate = useNavigate();

  return (
    <section className="public-shell py-16 sm:py-24">
      <SEOMeta title={t("pub.notFound.seoTitle")} description={t("pub.notFound.body")} canonical="/404" noIndex />
      <GlassPanel strong className="mx-auto max-w-xl p-8 text-center sm:p-10">
        <p className="inline-flex items-center gap-2 rounded-full bg-[#e8f0fb] px-3.5 py-1 text-xs font-extrabold text-[#263e70]">
          <Compass size={13} aria-hidden="true" /> {t("pub.notFound.code")}
        </p>
        <h1 className="mc-type-h2 mt-5 text-[#0a1220]">{t("pub.notFound.heading")}</h1>
        <p className="mc-type-body mt-3 text-slate-700">{t("pub.notFound.body")}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-xl border border-[rgba(58,91,160,0.24)] bg-white px-4 py-2.5 text-xs font-extrabold text-[#0a1220] hover:bg-[#e8f0fb]"
          >
            <ArrowLeft size={14} aria-hidden="true" /> {t("pub.notFound.goBack")}
          </button>
          <Link to="/" className="mc-btn-pulse inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold">
            <Home size={14} aria-hidden="true" /> {t("pub.notFound.goHome")}
          </Link>
          <Link
            to="/doctors"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0a1220] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#1f3552]"
          >
            <Search size={14} aria-hidden="true" /> {t("pub.notFound.browseDoctors")}
          </Link>
        </div>
      </GlassPanel>
    </section>
  );
}

export default NotFound;
