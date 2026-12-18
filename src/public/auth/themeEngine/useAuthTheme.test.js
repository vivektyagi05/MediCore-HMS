import { describe, expect, it } from "vitest";
import { FESTIVALS, resolveActiveFestival } from "./festivals";
import { TIME_THEMES, WEATHER_OVERLAYS, resolveTimePeriod } from "./timeThemes";
import { resolveThemeResolution } from "./useAuthTheme";
import { mapWmoToWeatherKind } from "../../../api/weatherApi";

function parseColor(color) {
  if (color.startsWith("#")) {
    const clean = color.slice(1);
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
    const n = parseInt(full, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (match) return [Number(match[1]), Number(match[2]), Number(match[3])];
  return [255, 255, 255];
}

function luminance([r, g, b]) {
  const srgb = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function contrastRatio(fg, bg) {
  const l1 = luminance(parseColor(fg));
  const l2 = luminance(parseColor(bg));
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

describe("Auth Theme Engine & WCAG AA contrast", () => {
  it("resolves time periods accurately across 24 hours", () => {
    expect(resolveTimePeriod(new Date("2026-06-01T05:30:00"))).toBe("dawn");
    expect(resolveTimePeriod(new Date("2026-06-01T09:00:00"))).toBe("morning");
    expect(resolveTimePeriod(new Date("2026-06-01T13:00:00"))).toBe("noon");
    expect(resolveTimePeriod(new Date("2026-06-01T17:00:00"))).toBe("golden_hour");
    expect(resolveTimePeriod(new Date("2026-06-01T19:00:00"))).toBe("evening");
    expect(resolveTimePeriod(new Date("2026-06-01T23:00:00"))).toBe("night");
  });

  it("matches fixed and verified lunar festival dates with -3/+1 day lead window", () => {
    expect(resolveActiveFestival(new Date("2026-03-04T12:00:00"))?.id).toBe("holi");
    expect(resolveActiveFestival(new Date("2026-03-02T12:00:00"))?.id).toBe("holi");
    expect(resolveActiveFestival(new Date("2026-11-08T12:00:00"))?.id).toBe("diwali");
    expect(resolveActiveFestival(new Date("2027-03-10T12:00:00"))?.id).toBe("eid_ul_fitr");
    expect(resolveActiveFestival(new Date("2028-12-25T12:00:00"))?.id).toBe("christmas");
  });

  it("enforces strict priority: manual > festival > weather > time", () => {
    const resFest = resolveThemeResolution({
      now: new Date("2026-11-08T22:00:00"),
      weatherKind: "rain",
    });
    expect(resFest.source).toBe("festival");
    expect(resFest.themeId).toBe("diwali");

    const resManual = resolveThemeResolution({
      now: new Date("2026-11-08T22:00:00"),
      weatherKind: "rain",
      manualTheme: "morning",
    });
    expect(resManual.source).toBe("manual");
    expect(resManual.themeId).toBe("morning");

    const resWeather = resolveThemeResolution({
      now: new Date("2026-06-15T12:00:00"),
      weatherKind: "rain",
    });
    expect(resWeather.source).toBe("weather");
    expect(resWeather.weatherKind).toBe("rain");
  });

  it("maps WMO weather codes deterministically", () => {
    expect(mapWmoToWeatherKind(0, 22)).toBe("clear");
    expect(mapWmoToWeatherKind(63, 18)).toBe("rain");
    expect(mapWmoToWeatherKind(95, 20)).toBe("storm");
    expect(mapWmoToWeatherKind(73, -1)).toBe("snow");
    expect(mapWmoToWeatherKind(45, 14)).toBe("fog");
    expect(mapWmoToWeatherKind(1, 41)).toBe("hot");
  });

  it("passes WCAG AA contrast (>= 4.5:1 text, >= 3:1 large headline) across all time, weather & festival modes", () => {
    for (const periodKey of Object.keys(TIME_THEMES)) {
      for (const weatherKey of Object.keys(WEATHER_OVERLAYS)) {
        const res = resolveThemeResolution({
          now: new Date("2026-06-15T12:00:00"),
          queryOverrides: { time: periodKey, weather: weatherKey },
        });
        const t = res.tokens;
        expect(contrastRatio(t.cardText, t.cardBg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(t.cardMuted, t.cardBg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(t.sceneBadgeText, t.sceneBadgeBg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(t.headlineColor, t.sceneBg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(t.subtextColor, t.sceneBg)).toBeGreaterThanOrEqual(4.5);
      }
    }

    for (const fest of FESTIVALS) {
      const res = resolveThemeResolution({
        now: new Date("2026-06-15T12:00:00"),
        manualTheme: fest.id,
      });
      expect(contrastRatio(res.tokens.cardText, res.tokens.cardBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(res.tokens.headlineColor, res.tokens.sceneBg)).toBeGreaterThanOrEqual(4.5);
    }

    // Pulse CTA button Ink (#0a1220) on Pulse (#35c4c0)
    expect(contrastRatio("#0a1220", "#35c4c0")).toBeGreaterThanOrEqual(7.0);
  });
});
