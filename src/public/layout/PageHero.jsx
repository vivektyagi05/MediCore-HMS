import { Suspense, lazy } from "react";

const LazyCareCoreBadge = lazy(() => import("../three/CareMiniCore"));

export default function PageHero({
  kicker,
  title,
  subtitle,
  stage = "hero",
  actions,
  meta,
  compactCore = true,
}) {
  return (
    <section className="public-shell pt-8 pb-6 sm:pt-12 sm:pb-8">
      <div className="mc-glass-surface relative overflow-hidden rounded-[1.75rem] p-6 sm:p-9 lg:p-11">
        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_220px]">
          <div className="min-w-0">
            {kicker && (
              <p className="inline-flex items-center gap-2 rounded-full border border-[rgba(58,91,160,0.2)] bg-[#e8f0fb] px-3 py-1 text-xs font-extrabold text-[#263e70]">
                {kicker}
              </p>
            )}
            <h1 className="mc-type-h2 mt-3 text-[#0a1220]">{title}</h1>
            {subtitle && (
              <p className="mc-type-body-lg mt-3 max-w-2xl text-slate-700">{subtitle}</p>
            )}
            {actions && <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>}
            {meta && <div className="mt-5 flex flex-wrap items-center gap-3">{meta}</div>}
          </div>

          {compactCore && (
            <div className="hidden lg:flex lg:items-center lg:justify-center" aria-hidden="true">
              <Suspense
                fallback={
                  <div className="flex h-40 w-40 items-center justify-center rounded-full border border-[rgba(58,91,160,0.16)] bg-[#e8f0fb]/70">
                    <div className="h-14 w-14 rounded-2xl border border-[#35c4c0]/40 bg-white/80" />
                  </div>
                }
              >
                <LazyCareCoreBadge stage={stage} />
              </Suspense>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
