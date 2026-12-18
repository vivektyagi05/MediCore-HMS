import { NavLink, Link } from "react-router-dom";
import LanguageSwitcher from "../../components/shared/LanguageSwitcher";

export default function MobileNav({ open, links, user, dashPath, onClose, t }) {
  if (!open) return null;

  return (
    <div
      id="public-mobile-menu"
      className="border-t border-[rgba(58,91,160,0.16)] bg-white/95 px-4 pb-5 pt-3 shadow-lg backdrop-blur-md lg:hidden"
    >
      <nav aria-label="Mobile navigation" className="public-shell flex flex-col gap-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === "/"}
            onClick={onClose}
            className={({ isActive }) =>
              `rounded-xl px-4 py-3 text-sm font-bold transition ${
                isActive
                  ? "bg-[#e8f0fb] text-[#0a1220]"
                  : "text-slate-700 hover:bg-slate-100 hover:text-[#0a1220]"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}

        <div className="mt-3 grid gap-2.5 border-t border-[rgba(58,91,160,0.14)] pt-4">
          <div className="flex items-center justify-between">
            <LanguageSwitcher />
          </div>
          {user ? (
            <Link
              to={dashPath}
              onClick={onClose}
              className="rounded-xl bg-[#0a1220] px-4 py-3 text-center text-sm font-extrabold text-white transition hover:bg-[#1f3552]"
            >
              {t("nav.goToDashboard")}
            </Link>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/login"
                onClick={onClose}
                className="rounded-xl border border-[rgba(58,91,160,0.28)] bg-white px-4 py-3 text-center text-sm font-bold text-[#0a1220] hover:bg-[#e8f0fb]"
              >
                {t("nav.login")}
              </Link>
              <Link
                to="/register"
                onClick={onClose}
                className="mc-btn-pulse rounded-xl px-4 py-3 text-center text-sm font-extrabold"
              >
                {t("nav.getStarted")}
              </Link>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}
