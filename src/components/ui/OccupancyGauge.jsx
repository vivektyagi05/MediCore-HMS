export default function OccupancyGauge({ label, occupied = 0, available = 0, cleaning = 0, total = 0, compact = false }) {
  const safeTotal = Math.max(total || occupied + available + cleaning, 1);
  const occPct = Math.round((occupied / safeTotal) * 100);
  const cleanPct = Math.round((cleaning / safeTotal) * 100);

  return (
    <div className={compact ? "space-y-1.5" : "rounded-card border border-slate-200 bg-white p-4"}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</span>
        <span className="text-sm font-black text-slate-950">{occPct}% occupied</span>
      </div>
      <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="bg-navy-900 transition-all duration-300"
          style={{ width: `${occPct}%` }}
          title={`Occupied: ${occupied}`}
        />
        <div
          className="bg-amber-400 transition-all duration-300"
          style={{ width: `${cleanPct}%` }}
          title={`Cleaning / Turnover: ${cleaning}`}
        />
      </div>
      {!compact && (
        <div className="mt-2.5 flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-navy-900" /> Occupied ({occupied})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Turnover ({cleaning})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-200" /> Available ({available})
          </span>
        </div>
      )}
    </div>
  );
}
