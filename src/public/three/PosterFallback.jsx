export default function PosterFallback({ stage = "hero", compact = false, className = "" }) {
  const sizeClass = compact ? "h-40 w-40" : "h-[360px] w-[360px] sm:h-[460px] sm:w-[460px]";

  return (
    <div
      aria-hidden="true"
      data-testid="care-core-poster"
      data-stage={stage}
      className={`pointer-events-none flex items-center justify-center select-none ${sizeClass} ${className}`}
    >
      <svg viewBox="0 0 320 320" className="h-full w-full overflow-visible">
        <defs>
          <radialGradient id="mcCoreGlow" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#35c4c0" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#3a5ba0" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#e8f0fb" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="mcGlassArms" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="52%" stopColor="#dbe9fb" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#3a5ba0" stopOpacity="0.45" />
          </linearGradient>
        </defs>

        <circle cx="160" cy="160" r="144" fill="url(#mcCoreGlow)" />
        <circle cx="160" cy="160" r="110" fill="none" stroke="#3a5ba0" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="6 6" />
        <circle cx="160" cy="160" r="82" fill="rgba(255,255,255,0.52)" stroke="rgba(58,91,160,0.28)" strokeWidth="1.5" />

        {/* Medical glass cross silhouette */}
        <rect x="136" y="72" width="48" height="176" rx="18" fill="url(#mcGlassArms)" stroke="#3a5ba0" strokeOpacity="0.35" strokeWidth="1.5" />
        <rect x="72" y="136" width="176" height="48" rx="18" fill="url(#mcGlassArms)" stroke="#3a5ba0" strokeOpacity="0.35" strokeWidth="1.5" />

        {/* Pulse heartbeat line across the cross */}
        <path
          d="M 88 160 L 128 160 L 140 132 L 156 188 L 172 142 L 184 160 L 232 160"
          fill="none"
          stroke="#0c7875"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Orbiting node dots */}
        <circle cx="238" cy="84" r="9" fill="#35c4c0" fillOpacity="0.85" />
        <circle cx="78" cy="232" r="7" fill="#3a5ba0" fillOpacity="0.65" />
        <circle cx="230" cy="234" r="6" fill="#cba135" fillOpacity="0.8" />
      </svg>
    </div>
  );
}
