import { useCallback, useEffect, useMemo, useState } from "react";
import { FESTIVALS, resolveActiveFestival } from "./festivals";
import { TIME_THEMES, resolveTimePeriod, WEATHER_OVERLAYS } from "./timeThemes";
import { weatherApi } from "../../../api/weatherApi";

const MANUAL_STORAGE_KEY = "medicore_auth_theme_override";

function readManualOverride() {
  try {
    return localStorage.getItem(MANUAL_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function resolveThemeResolution({
  now = new Date(),
  manualTheme = "",
  weatherKind = null,
  queryOverrides = {},
}) {
  const targetDate = queryOverrides.date ? new Date(`${queryOverrides.date}T12:00:00`) : now;
  const safeDate = Number.isNaN(targetDate.getTime()) ? now : targetDate;

  const periodId = queryOverrides.time && TIME_THEMES[queryOverrides.time]
    ? queryOverrides.time
    : resolveTimePeriod(safeDate);

  const detectedFestival = resolveActiveFestival(safeDate);
  const effectiveWeather = queryOverrides.weather && WEATHER_OVERLAYS[queryOverrides.weather]
    ? queryOverrides.weather
    : weatherKind;

  // Priority: 1) Manual / Dev override -> 2) Active festival -> 3) Weather -> 4) Time of day
  const overrideId = queryOverrides.theme || manualTheme || "";

  let activeFestival = detectedFestival;
  let activePeriod = periodId;
  let activeWeather = effectiveWeather || "clear";
  let source = "time";

  if (overrideId && overrideId !== "auto") {
    if (TIME_THEMES[overrideId]) {
      activePeriod = overrideId;
      activeFestival = null;
      source = "manual";
    } else if (WEATHER_OVERLAYS[overrideId]) {
      activeWeather = overrideId;
      activeFestival = null;
      source = "manual";
    } else {
      const matchedFest = FESTIVALS.find((f) => f.id === overrideId);
      if (matchedFest) {
        activeFestival = matchedFest;
        source = "manual";
      }
    }
  } else if (activeFestival) {
    source = "festival";
  } else if (effectiveWeather && effectiveWeather !== "clear") {
    source = "weather";
  }

  const baseTokens = TIME_THEMES[activePeriod] || TIME_THEMES.morning;
  const useDarkBackdrop = activeWeather === "storm" && !baseTokens.isNight;

  const tokens = useDarkBackdrop
    ? {
        ...baseTokens,
        sceneBg: "#1b2c47",
        skyTop: "#0a1220",
        skyBottom: "#2a4568",
        headlineColor: "#ffffff",
        subtextColor: "#e2e8f0",
        sceneBadgeBg: "rgba(10,18,32,0.88)",
        sceneBadgeText: "#ffffff",
        lampGlow: 0.9,
        isNight: true,
      }
    : baseTokens;

  return {
    themeId: overrideId && overrideId !== "auto" ? overrideId : activeFestival?.id || (source === "weather" ? activeWeather : activePeriod),
    source,
    periodId: activePeriod,
    weatherKind: activeWeather,
    festival: activeFestival,
    tokens,
    scene: {
      periodId: activePeriod,
      weatherKind: activeWeather,
      festival: activeFestival,
    },
  };
}

function readDevQueryOverrides() {
  if (!import.meta.env.DEV || typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  return {
    theme: params.get("theme") || "",
    time: params.get("time") || "",
    weather: params.get("weather") || "",
    date: params.get("date") || "",
  };
}

export function useAuthTheme() {
  const [now, setNow] = useState(() => new Date());
  const [manualTheme, setManualThemeState] = useState(readManualOverride);
  const [weatherState, setWeatherState] = useState(() => weatherApi.getCachedWeather());
  const [locatingWeather, setLocatingWeather] = useState(false);

  const queryOverrides = useMemo(() => readDevQueryOverrides(), []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 3 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  const setManualTheme = useCallback((nextId) => {
    const val = nextId === "auto" ? "" : nextId;
    setManualThemeState(val);
    try {
      if (val) localStorage.setItem(MANUAL_STORAGE_KEY, val);
      else localStorage.removeItem(MANUAL_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  }, []);

  const requestLocationWeather = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setLocatingWeather(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const result = await weatherApi.fetchCurrentWeather(pos.coords.latitude, pos.coords.longitude);
        if (result) setWeatherState(result);
        setLocatingWeather(false);
      },
      () => {
        setLocatingWeather(false);
      },
      { timeout: 5000, maximumAge: 600_000 },
    );
  }, []);

  const resolved = useMemo(
    () =>
      resolveThemeResolution({
        now,
        manualTheme,
        weatherKind: weatherState?.weatherKind || null,
        queryOverrides,
      }),
    [now, manualTheme, weatherState, queryOverrides],
  );

  return {
    ...resolved,
    manualTheme: manualTheme || "auto",
    setManualTheme,
    hasWeather: Boolean(weatherState?.weatherKind),
    locatingWeather,
    requestLocationWeather,
  };
}
