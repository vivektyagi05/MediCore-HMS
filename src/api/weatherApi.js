const WEATHER_CACHE_KEY = "medicore_auth_weather_cache_v1";
const CACHE_TTL_MS = 15 * 60 * 1000;

export function mapWmoToWeatherKind(weatherCode, temperature2m) {
  const code = Number(weatherCode);
  if ([95, 96, 99].includes(code)) return "storm";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "rain";
  if ([45, 48].includes(code)) return "fog";
  if (typeof temperature2m === "number" && temperature2m >= 38) return "hot";
  if ([2, 3].includes(code)) return "cloudy";
  return "clear";
}

function readCachedWeather() {
  try {
    const raw = sessionStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.weatherKind || Date.now() - Number(parsed.fetchedAt || 0) > CACHE_TTL_MS) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedWeather(entry) {
  try {
    sessionStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export const weatherApi = {
  getCachedWeather: readCachedWeather,
  async fetchCurrentWeather(latitude, longitude) {
    if (typeof latitude !== "number" || typeof longitude !== "number") return null;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude.toFixed(2))}&longitude=${encodeURIComponent(longitude.toFixed(2))}&current=temperature_2m,is_day,weather_code&timezone=auto`;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) return null;
      const payload = await response.json();
      const current = payload?.current;
      if (!current) return null;
      const weatherKind = mapWmoToWeatherKind(current.weather_code, current.temperature_2m);
      const entry = {
        weatherKind,
        temperatureC: current.temperature_2m ?? null,
        isDay: current.is_day ?? 1,
        fetchedAt: Date.now(),
      };
      writeCachedWeather(entry);
      return entry;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  },
};
