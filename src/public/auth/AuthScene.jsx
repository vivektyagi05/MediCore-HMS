import { Suspense, lazy } from "react";

const LazyFestivalDecor = lazy(() => import("./themeEngine/FestivalDecor"));

export default function AuthScene({
  theme,
  reducedMotion = false,
  compact = false,
  className = "",
}) {
  const tokens = theme?.tokens || {};
  const weatherKind = theme?.weatherKind || "clear";
  const festival = theme?.festival || null;

  return (
    <div
      aria-hidden="true"
      data-testid="auth-scene"
      data-theme-id={theme?.themeId}
      className={`pointer-events-none relative overflow-hidden select-none ${compact ? "h-32" : "h-56 sm:h-64 lg:h-72"} ${className}`}
    >
      <svg
        viewBox="0 0 360 280"
        className="h-full w-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="mcAuthSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={tokens.skyTop || "#3a5ba0"} />
            <stop offset="100%" stopColor={tokens.skyBottom || "#e8f0fb"} />
          </linearGradient>
          <radialGradient id="mcLampLight" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#35c4c0" stopOpacity={tokens.lampGlow ?? 0.35} />
            <stop offset="100%" stopColor="#35c4c0" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Layer 1: Soft consultation sky & horizon */}
        <g id="layer-sky">
          <rect x="0" y="0" width="360" height="280" rx="22" fill="url(#mcAuthSky)" fillOpacity="0.34" />
        </g>

        {/* Layer 2: Clinic Window View */}
        <g id="layer-window">
          <rect x="194" y="28" width="128" height="118" rx="18" fill={tokens.windowColor || "#eff6ff"} stroke="rgba(58,91,160,0.32)" strokeWidth="3" />
          <circle cx="234" cy="68" r="16" fill={tokens.sunColor || "#fae5a5"} />
          {tokens.isNight && (
            <>
              <circle cx="286" cy="54" r="2" fill="#ffffff" fillOpacity="0.85" />
              <circle cx="302" cy="78" r="1.6" fill="#ffffff" fillOpacity="0.7" />
            </>
          )}
          <line x1="258" y1="28" x2="258" y2="146" stroke="rgba(58,91,160,0.22)" strokeWidth="2.5" />
          <line x1="194" y1="88" x2="322" y2="88" stroke="rgba(58,91,160,0.22)" strokeWidth="2.5" />
        </g>

        {/* Layer 3: Weather overlays (rain, snow, fog, calm clouds — never flashing) */}
        <g id="layer-weather">
          {(weatherKind === "rain" || weatherKind === "storm") && (
            <g stroke="#3a5ba0" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round">
              <line x1="214" y1="44" x2="206" y2="66" />
              <line x1="242" y1="52" x2="234" y2="74" />
              <line x1="280" y1="40" x2="272" y2="64" />
              <line x1="302" y1="96" x2="294" y2="118" />
            </g>
          )}
          {weatherKind === "snow" && (
            <g fill="#ffffff" fillOpacity="0.9">
              <circle cx="218" cy="54" r="3" />
              <circle cx="246" cy="108" r="2.5" />
              <circle cx="286" cy="64" r="3" />
              <circle cx="306" cy="118" r="2.5" />
            </g>
          )}
          {weatherKind === "fog" && (
            <rect x="196" y="96" width="124" height="44" rx="12" fill="#e8f0fb" fillOpacity="0.58" />
          )}
        </g>

        {/* Layer 4: Ambient consultation light */}
        <g id="layer-light">
          <circle cx="116" cy="128" r="78" fill="url(#mcLampLight)" />
        </g>

        {/* Layer 5: Original Claymorphism Clinic Desk, Care Core Emblem & Plant Props */}
        <g id="layer-props">
          {/* Consultation desk */}
          <rect x="34" y="216" width="292" height="24" rx="12" fill="#ffffff" fillOpacity="0.92" stroke="rgba(58,91,160,0.22)" strokeWidth="2" />
          <rect x="64" y="240" width="232" height="16" rx="8" fill="#dbe8fb" fillOpacity="0.7" />

          {/* Clinic planter pot & foliage */}
          <path d="M52 190 L82 190 L77 216 L57 216 Z" fill="#3a5ba0" />
          <ellipse cx="60" cy="176" rx="10" ry="18" transform="rotate(-18 60 176)" fill="#0c7875" />
          <ellipse cx="74" cy="174" rx="10" ry="18" transform="rotate(16 74 174)" fill="#35c4c0" />

          {/* Friendly stylized clinician / care avatar silhouette */}
          <circle cx="136" cy="150" r="22" fill="#f1d3bd" />
          <path d="M104 216 C104 182 168 182 168 216 Z" fill="#ffffff" stroke="rgba(58,91,160,0.22)" strokeWidth="2" />
          <path d="M124 186 L136 206 L148 186" fill="none" stroke="#35c4c0" strokeWidth="3.5" strokeLinecap="round" />

          {/* Floating glass medical cross core badge */}
          <g className={reducedMotion ? "" : "transition-transform duration-700"}>
            <rect x="92" y="72" width="44" height="44" rx="14" fill="rgba(255,255,255,0.88)" stroke="rgba(53,196,192,0.55)" strokeWidth="2" />
            <rect x="110" y="82" width="8" height="24" rx="4" fill="#0c7875" />
            <rect x="102" y="90" width="24" height="8" rx="4" fill="#0c7875" />
          </g>

          {/* Desk lamp */}
          <rect x="188" y="198" width="28" height="18" rx="6" fill="#0a1220" />
          <path d="M202 198 L202 168 L222 158" fill="none" stroke="#263e70" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="224" cy="160" rx="14" ry="8" fill="#35c4c0" />
        </g>

        {/* Layer 6: Lazy festival accents */}
        {festival && (
          <Suspense fallback={null}>
            <LazyFestivalDecor festival={festival} accent={festival.accent} glow={festival.glow} />
          </Suspense>
        )}

        {/* Layer 7: Subtle calm floating motes */}
        {!reducedMotion && (
          <g id="layer-particles" fill="#35c4c0" fillOpacity="0.45">
            <circle cx="152" cy="86" r="3" />
            <circle cx="172" cy="122" r="2.2" />
          </g>
        )}
      </svg>
    </div>
  );
}
