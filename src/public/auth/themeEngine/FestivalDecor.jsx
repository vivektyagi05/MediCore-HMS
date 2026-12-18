export default function FestivalDecor({ festival, accent = "#3a5ba0", glow = "#cba135" }) {
  if (!festival) return null;

  switch (festival.decor) {
    case "diya":
      return (
        <g data-testid="festival-decor-diya">
          <ellipse cx="268" cy="242" rx="18" ry="6" fill={glow} fillOpacity="0.28" />
          <path d="M254 240 Q268 250 282 240 L278 246 Q268 252 258 246 Z" fill={accent} />
          <path d="M268 228 Q273 235 268 240 Q263 235 268 228 Z" fill={glow} />
          <ellipse cx="298" cy="245" rx="14" ry="5" fill={glow} fillOpacity="0.24" />
          <path d="M287 244 Q298 252 309 244 L306 249 Q298 253 290 249 Z" fill={accent} />
          <path d="M298 234 Q302 240 298 244 Q294 240 298 234 Z" fill={glow} />
        </g>
      );
    case "crescent":
      return (
        <g data-testid="festival-decor-crescent">
          <path d="M262 62 A16 16 0 1 0 278 82 A12 12 0 1 1 262 62 Z" fill={glow} fillOpacity="0.92" />
          <line x1="292" y1="42" x2="292" y2="70" stroke={glow} strokeWidth="1.5" strokeOpacity="0.7" />
          <polygon points="292,70 285,82 292,90 299,82" fill={glow} fillOpacity="0.82" />
        </g>
      );
    case "winter":
      return (
        <g data-testid="festival-decor-winter">
          <path d="M52 46 Q104 62 156 46" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="80" cy="52" r="4" fill={glow} />
          <circle cx="104" cy="55" r="4.5" fill="#35c4c0" />
          <circle cx="130" cy="52" r="4" fill={glow} />
        </g>
      );
    case "tricolor":
      return (
        <g data-testid="festival-decor-ribbon">
          <rect x="38" y="34" width="68" height="4" rx="2" fill="#d99b26" fillOpacity="0.85" />
          <rect x="38" y="40" width="68" height="4" rx="2" fill="#ffffff" fillOpacity="0.95" />
          <rect x="38" y="46" width="68" height="4" rx="2" fill="#0c7875" fillOpacity="0.88" />
        </g>
      );
    default:
      return (
        <g data-testid="festival-decor-garland">
          <circle cx="62" cy="54" r="5" fill={glow} fillOpacity="0.65" />
          <circle cx="84" cy="48" r="4" fill={accent} fillOpacity="0.65" />
          <circle cx="106" cy="56" r="4.5" fill="#35c4c0" fillOpacity="0.7" />
        </g>
      );
  }
}
