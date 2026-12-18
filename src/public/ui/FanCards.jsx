import { useState } from "react";

export default function FanCards({ items = [], renderCard, className = "" }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const count = items.length;

  if (!count) return null;

  return (
    <div className={className}>
      {/* Desktop fanned card deck (spreads cleanly when hovered or focused) */}
      <div className="hidden lg:flex lg:min-h-[268px] lg:items-center lg:justify-center lg:py-4">
        <div className="relative flex w-full max-w-5xl items-center justify-center">
          {items.map((item, idx) => {
            const center = (count - 1) / 2;
            const offset = idx - center;
            const isHovered = hoveredIdx === idx;
            const hasActive = hoveredIdx !== null;
            const spreadBoost = hasActive
              ? idx < hoveredIdx
                ? -18
                : idx > hoveredIdx
                  ? 18
                  : 0
              : 0;
            const rotate = isHovered ? 0 : offset * 3.8;
            const translateX = offset * 12 + spreadBoost;
            const translateY = isHovered ? -14 : Math.abs(offset) * 4;

            return (
              <div
                key={item.id || item.name || idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocusCapture={() => setHoveredIdx(idx)}
                onBlurCapture={() => setHoveredIdx(null)}
                style={{
                  transform: `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rotate}deg)`,
                  zIndex: isHovered ? 30 : 10 + (count - Math.round(Math.abs(offset))),
                }}
                className="w-[235px] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] -ml-6 first:ml-0"
              >
                {renderCard(item, idx, isHovered)}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tablet & Mobile horizontal snap deck */}
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 lg:hidden">
        {items.map((item, idx) => (
          <div key={item.id || item.name || idx} className="w-[260px] shrink-0 snap-start">
            {renderCard(item, idx, false)}
          </div>
        ))}
      </div>
    </div>
  );
}
