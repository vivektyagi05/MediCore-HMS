import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, Menu, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth, roleDashboardPath } from "../../context/AuthContext";
import { useI18n } from "../../i18n/I18nContext";
import LanguageSwitcher from "../../components/shared/LanguageSwitcher";
import MobileNav from "./MobileNav";

export default function PublicHeader() {
  const { t } = useI18n();
  const { user } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashPath = user ? roleDashboardPath(user.role) : null;

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const navLinks = [
    { label: t("nav.home"), to: "/" },
    { label: t("nav.findDoctors"), to: "/doctors" },
    { label: t("pub.nav.specialties"), to: "/specialties" },
    { label: t("nav.services"), to: "/services" },
    { label: t("pub.nav.explore3D"), to: "/explore" },
    { label: t("nav.articles"), to: "/articles" },
    { label: t("pub.nav.howItWorks"), to: "/how-it-works" },
    { label: t("nav.contact"), to: "/contact" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-[rgba(58,91,160,0.14)] bg-white/88 backdrop-blur-md">
      <div className="public-shell flex items-center justify-between gap-3 py-2.5">
        <NavLink to="/" className="flex shrink-0 items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0a1220] text-[#35c4c0] shadow-sm">
            <Activity size={19} aria-hidden="true" />
          </span>
          <span className="leading-none">
            <span className="block text-sm font-extrabold tracking-tight text-[#0a1220]">
              {t("meta.appName")}
            </span>
            <span className="mt-0.5 hidden text-[10px] font-bold uppercase tracking-[0.14em] text-[#0c7875] 2xl:block">
              {t("pub.nav.carePlatform")}
            </span>
          </span>
        </NavLink>

        {/* Full desktop navigation (>= 1024px) */}
        <nav aria-label="Main navigation" className="hidden shrink-0 items-center gap-0.5 lg:flex xl:gap-1">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-bold transition xl:px-2.5 xl:text-xs ${
                  isActive
                    ? "bg-[#e8f0fb] text-[#0a1220]"
                    : "text-slate-700 hover:bg-slate-100 hover:text-[#0a1220]"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop actions + Tablet quick actions (>= 640px) */}
        <div className="flex shrink-0 items-center gap-1.5 xl:gap-2">
          <div className="hidden sm:flex sm:items-center sm:gap-1.5 xl:gap-2">
            <LanguageSwitcher compact />
            {user ? (
              <Link
                to={dashPath}
                className="whitespace-nowrap rounded-xl bg-[#0a1220] px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-[#1f3552] xl:px-3.5 xl:py-2"
              >
                {t("nav.goToDashboard")}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#0a1220] transition hover:bg-[#e8f0fb] xl:px-3 xl:py-2"
                >
                  {t("nav.login")}
                </Link>
                <Link
                  to="/register"
                  className="mc-btn-pulse inline-flex whitespace-nowrap items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold xl:gap-1.5 xl:px-3.5 xl:py-2"
                >
                  {t("nav.getStarted")} <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          {/* Menu drawer button visible across BOTH mobile (<640px) AND tablet (640px-1023px) */}
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="public-mobile-menu"
            aria-label={mobileOpen ? t("pub.nav.menuClose") : t("pub.nav.menuOpen")}
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[rgba(58,91,160,0.22)] bg-white text-[#0a1220] transition hover:bg-[#e8f0fb] lg:hidden"
          >
            {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <MobileNav
        open={mobileOpen}
        links={navLinks}
        user={user}
        dashPath={dashPath}
        onClose={() => setMobileOpen(false)}
        t={t}
      />
    </header>
  );
}
