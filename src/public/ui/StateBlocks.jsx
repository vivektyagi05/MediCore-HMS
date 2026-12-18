import { AlertCircle, RefreshCw, Search } from "lucide-react";
import { Link } from "react-router-dom";

export function SkeletonCard({ className = "h-64" }) {
  return (
    <div
      className={`animate-pulse rounded-[1.25rem] border border-[rgba(58,91,160,0.14)] bg-white/75 p-5 ${className}`}
      aria-hidden="true"
    >
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-xl bg-[#dce6f7]" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 rounded bg-[#dce6f7]" />
          <div className="h-3 w-1/2 rounded bg-[#e8f0fb]" />
        </div>
      </div>
      <div className="mt-5 space-y-2.5">
        <div className="h-3 w-full rounded bg-[#e8f0fb]" />
        <div className="h-3 w-5/6 rounded bg-[#e8f0fb]" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 6, className = "grid gap-5 md:grid-cols-2 lg:grid-cols-3", cardClass = "h-64" }) {
  return (
    <div className={className} role="status" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonCard key={idx} className={cardClass} />
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Search, title, message, actionLabel, onAction, actionTo }) {
  return (
    <div className="rounded-[1.25rem] border border-dashed border-[rgba(58,91,160,0.28)] bg-white/80 p-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e8f0fb] text-[#263e70]">
        <Icon size={22} aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-extrabold text-[#0a1220]">{title}</h3>
      {message && <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-700">{message}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0a1220] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#1f3552]"
        >
          {actionLabel}
        </button>
      )}
      {actionLabel && actionTo && !onAction && (
        <Link
          to={actionTo}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0a1220] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#1f3552]"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export function ErrorState({ title, message, retryLabel = "Retry", onRetry }) {
  return (
    <div
      role="alert"
      aria-live="polite"
      className="rounded-[1.25rem] border border-[rgba(58,91,160,0.28)] bg-[#e8f0fb] p-6 text-[#0a1220]"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0a1220] text-[#35c4c0]">
            <AlertCircle size={18} aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-[#0a1220]">{title}</h3>
            {message && <p className="mt-1 text-sm text-slate-700">{message}</p>}
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0a1220] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#1f3552]"
          >
            <RefreshCw size={14} aria-hidden="true" /> {retryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
