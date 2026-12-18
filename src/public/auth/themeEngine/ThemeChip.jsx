import { useState } from "react";
import { CloudSun, MapPin, Palette, Sparkles } from "lucide-react";
import { FESTIVALS } from "./festivals";
import { TIME_THEMES, WEATHER_OVERLAYS } from "./timeThemes";
import { useI18n } from "../../../i18n/I18nContext";

export default function ThemeChip({
  theme,
  className = "",
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  const periodLabel = t(`pub.auth.periods.${theme.periodId}`);
  const weatherLabel = theme.weatherKind && theme.weatherKind !== "clear"
    ? t(`pub.auth.weather.${theme.weatherKind}`)
    : "";
  const festLabel = theme.festival ? t(`${theme.festival.i18nKey}.name`) : "";

  const chipText = [festLabel, periodLabel, weatherLabel].filter(Boolean).join(" · ");

  return (
    <div className={`relative inline-block text-left ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        style={{
          backgroundColor: theme.tokens.sceneBadgeBg,
          color: theme.tokens.sceneBadgeText,
        }}
        className="inline-flex whitespace-nowrap items-center gap-2 rounded-full border border-[rgba(58,91,160,0.25)] px-3 py-1.5 text-xs font-extrabold shadow-sm backdrop-blur-md transition hover:opacity-95"
      >
        <Palette size={13} aria-hidden="true" />
        <span>{chipText}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Scene appearance settings"
          className="absolute right-0 top-full z-40 mt-2 w-72 rounded-2xl border border-[rgba(58,91,160,0.2)] bg-white p-3.5 text-[#0a1220] shadow-xl sm:bottom-full sm:left-0 sm:right-auto sm:top-auto sm:mb-2 sm:mt-0"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-extrabold text-[#0a1220]">{t("pub.auth.themeAuto")}</span>
            <button
              type="button"
              onClick={() => { theme.setManualTheme("auto"); setOpen(false); }}
              className={`rounded-lg px-2 py-1 text-[11px] font-extrabold ${
                theme.manualTheme === "auto" ? "bg-[#0a1220] text-[#35c4c0]" : "bg-slate-100 text-[#0a1220]"
              }`}
            >
              Auto
            </button>
          </div>

          <button
            type="button"
            disabled={theme.locatingWeather}
            onClick={theme.requestLocationWeather}
            className="mt-2.5 flex w-full items-center gap-2 rounded-xl border border-[rgba(58,91,160,0.18)] bg-[#e8f0fb] px-3 py-2 text-left text-xs font-bold text-[#263e70] hover:bg-[#dce8fb] disabled:opacity-60"
          >
            <MapPin size={13} aria-hidden="true" />
            <span>{theme.hasWeather ? t("pub.auth.locationApplied") : t("pub.auth.useLocationBtn")}</span>
          </button>

          <p className="mt-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
            <CloudSun size={11} className="mr-1 inline" /> {t("pub.auth.themeOverrideNote")}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {Object.keys(TIME_THEMES).map((pKey) => (
              <button
                key={pKey}
                type="button"
                onClick={() => { theme.setManualTheme(pKey); setOpen(false); }}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                  theme.manualTheme === pKey ? "bg-[#0a1220] text-[#35c4c0]" : "bg-slate-100 text-[#0a1220] hover:bg-[#e8f0fb]"
                }`}
              >
                {t(`pub.auth.periods.${pKey}`)}
              </button>
            ))}
            {["rain", "snow", "fog", "storm"].map((wKey) => (
              <button
                key={wKey}
                type="button"
                onClick={() => { theme.setManualTheme(wKey); setOpen(false); }}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                  theme.manualTheme === wKey ? "bg-[#0a1220] text-[#35c4c0]" : "bg-slate-100 text-[#0a1220] hover:bg-[#e8f0fb]"
                }`}
              >
                {t(`pub.auth.weather.${wKey}`)}
              </button>
            ))}
          </div>

          <p className="mt-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
            <Sparkles size={11} className="mr-1 inline" /> {t("pub.auth.themeOverrideNote")} · Festivals
          </p>
          <div className="mt-1.5 flex max-h-24 flex-wrap gap-1 overflow-y-auto">
            {FESTIVALS.slice(0, 6).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => { theme.setManualTheme(f.id); setOpen(false); }}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                  theme.manualTheme === f.id ? "bg-[#0a1220] text-[#35c4c0]" : "bg-slate-100 text-[#0a1220] hover:bg-[#e8f0fb]"
                }`}
              >
                {t(`${f.i18nKey}.name`)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
