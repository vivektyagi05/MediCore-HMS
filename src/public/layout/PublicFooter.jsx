import { Activity } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "../../i18n/I18nContext";

export default function PublicFooter() {
  const { t } = useI18n();

  return (
    <footer className="mt-16 border-t border-[rgba(58,91,160,0.16)] bg-[#0a1220] text-[#cbd5e1]">
      <div className="public-shell grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_0.9fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16273f] text-[#35c4c0]">
              <Activity size={18} aria-hidden="true" />
            </span>
            <span className="text-base font-extrabold text-white">{t("meta.appName")}</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-7 text-[#cbd5e1]">{t("footer.tagline")}</p>
        </div>

        <div>
          <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.18em] text-[#35c4c0]">
            {t("p11.main_layout.auto3")}
          </p>
          <div className="space-y-2.5 text-sm">
            <Link className="block transition hover:text-white" to="/doctors">{t("nav.findDoctors")}</Link>
            <Link className="block transition hover:text-white" to="/specialties">{t("pub.nav.specialties")}</Link>
            <Link className="block transition hover:text-white" to="/services">{t("nav.services")}</Link>
            <Link className="block transition hover:text-white" to="/explore">{t("pub.nav.explore3D")}</Link>
          </div>
        </div>

        <div>
          <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.18em] text-[#35c4c0]">
            {t("p11.main_layout.auto7")}
          </p>
          <div className="space-y-2.5 text-sm">
            <Link className="block transition hover:text-white" to="/how-it-works">{t("pub.nav.howItWorks")}</Link>
            <Link className="block transition hover:text-white" to="/articles">{t("nav.articles")}</Link>
            <Link className="block transition hover:text-white" to="/about">{t("nav.about")}</Link>
            <Link className="block transition hover:text-white" to="/register">{t("nav.createAccount")}</Link>
          </div>
        </div>

        <div>
          <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.18em] text-[#35c4c0]">
            {t("p11.main_layout.auto11")}
          </p>
          <div className="space-y-2.5 text-sm">
            <Link className="block transition hover:text-white" to="/contact">{t("nav.contactUs")}</Link>
            <Link className="block transition hover:text-white" to="/privacy-policy">{t("p16.nav.privacy")}</Link>
            <Link className="block transition hover:text-white" to="/terms">{t("p16.nav.terms")}</Link>
            <Link className="block transition hover:text-white" to="/medical-disclaimer">{t("p16.nav.medical")}</Link>
            <Link className="block transition hover:text-white" to="/cookie-policy">{t("p16.nav.cookies")}</Link>
            <Link className="block transition hover:text-white" to="/privacy-preferences">{t("p16.nav.preferences")}</Link>
            <Link className="block transition hover:text-white" to="/data-rights">{t("p16.nav.rights")}</Link>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="public-shell flex flex-col gap-2 py-5 text-xs text-[#cbd5e1] sm:flex-row sm:items-center sm:justify-between">
          <span>{t("footer.copyright", { year: new Date().getFullYear() })}</span>
          <span>{t("p11.main_layout.auto14")}</span>
        </div>
      </div>
    </footer>
  );
}
