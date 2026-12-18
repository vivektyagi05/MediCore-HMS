import "../theme/tokens.css";
import "../theme/typography.css";
import { useState } from "react";
import { Activity, BadgeCheck } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import AuthScene from "./AuthScene";
import ThemeChip from "./themeEngine/ThemeChip";
import { useAuthTheme } from "./themeEngine/useAuthTheme";
import { AUTH_CARD_SWAP, usePrefersReducedMotion } from "../motion/presets";
import { useI18n } from "../../i18n/I18nContext";

export default function AuthShell({ children, mode = "login", bookingIntent = false }) {
  const { t } = useI18n();
  const theme = useAuthTheme();
  const reducedMotion = usePrefersReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const heading =
    mode === "register"
      ? t("pub.auth.registerTitle")
      : mode === "recovery"
        ? t("pub.auth.recoveryTitle")
        : t("pub.auth.loginTitle");

  const subtext =
    mode === "register"
      ? t("pub.auth.registerSubtitle")
      : mode === "recovery"
        ? t("pub.auth.recoverySubtitle")
        : t("pub.auth.loginSubtitle");

  const festGreeting = theme.festival ? t(`${theme.festival.i18nKey}.greeting`) : "";

  const handleCardMove = (event) => {
    if (reducedMotion || typeof window === "undefined" || window.innerWidth < 1024) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 3.5, ry: nx * 3.5 });
  };

  const resetCardTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <section
      className="auth-shell-root relative min-h-[calc(100vh-76px)] px-4 py-6 transition-colors duration-500 sm:px-6 sm:py-10 lg:px-8 lg:py-12"
      style={{ backgroundColor: theme.tokens.pageBg }}
    >
      <div className="public-shell mx-auto max-w-6xl">
        {/* Compact mobile-only logo + brand strip above the form */}
        <div className="mb-4 flex items-center justify-between sm:hidden">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0a1220] text-[#35c4c0]">
              <Activity size={18} aria-hidden="true" />
            </span>
            <span className="text-base font-extrabold text-[#0a1220]">{t("meta.appName")}</span>
          </Link>
          <ThemeChip theme={theme} />
        </div>

        <div className="grid items-stretch gap-5 sm:gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-0">
          {/* Illustrated Theme Scene Container: BELOW form on Mobile (order-2), TOP/LEFT on Tablet & Desktop (sm:order-1) */}
          <div
            className="order-2 flex flex-col justify-between rounded-[2rem] border border-[rgba(58,91,160,0.18)] p-5 shadow-lg transition-colors duration-500 sm:order-1 sm:p-7 lg:min-h-[600px] lg:p-10 lg:pr-16"
            style={{
              backgroundColor: theme.tokens.sceneBg,
              color: theme.tokens.headlineColor,
            }}
          >
            <div className="hidden sm:flex sm:items-center sm:justify-between">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0a1220] text-[#35c4c0] shadow-sm">
                  <Activity size={20} aria-hidden="true" />
                </span>
                <div>
                  <span className="block text-base font-extrabold leading-none">{t("meta.appName")}</span>
                  <span className="mt-1 block text-[11px] font-bold uppercase tracking-wider opacity-85">
                    {t("pub.auth.brandSub")}
                  </span>
                </div>
              </Link>
            </div>

            <div className="my-4 hidden sm:block">
              <h1 className="mc-type-h2" style={{ color: theme.tokens.headlineColor }}>
                {heading}
              </h1>
              <p className="mc-type-body mt-2.5 max-w-md" style={{ color: theme.tokens.subtextColor }}>
                {subtext}
              </p>
              {festGreeting && (
                <p
                  className="mt-3 inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-extrabold shadow-sm"
                  style={{
                    backgroundColor: theme.tokens.sceneBadgeBg,
                    color: theme.tokens.sceneBadgeText,
                  }}
                >
                  {festGreeting}
                </p>
              )}
            </div>

            <AuthScene theme={theme} reducedMotion={reducedMotion} />

            <div className="mt-4 hidden items-center justify-between gap-3 pt-2 sm:flex">
              <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: theme.tokens.subtextColor }}>
                <BadgeCheck size={16} className="shrink-0 text-[#35c4c0]" aria-hidden="true" />
                <span>{bookingIntent ? t("pub.auth.bookingHint") : t("pub.auth.generalHint")}</span>
              </div>
              <ThemeChip theme={theme} />
            </div>
          </div>

          {/* Floating Frosted Form Card: FIRST on Mobile (order-1), Overlapping Seam on Desktop (lg:-ml-10) */}
          <div
            data-testid="auth-form-container"
            onMouseMove={handleCardMove}
            onMouseLeave={resetCardTilt}
            style={{
              transform: reducedMotion
                ? undefined
                : `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
            className="order-1 relative z-10 transition-transform duration-200 ease-out sm:order-2 lg:-ml-10"
          >
            <div
              className="rounded-[1.75rem] border border-[rgba(58,91,160,0.2)] p-5 shadow-[0_28px_68px_-28px_rgba(10,18,32,0.34)] backdrop-blur-xl sm:p-7 lg:p-8"
              style={{
                backgroundColor: theme.tokens.cardBg,
                color: theme.tokens.cardText,
              }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  variants={reducedMotion ? undefined : AUTH_CARD_SWAP}
                  initial={reducedMotion ? false : "initial"}
                  animate={reducedMotion ? false : "animate"}
                  exit={reducedMotion ? undefined : "exit"}
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
