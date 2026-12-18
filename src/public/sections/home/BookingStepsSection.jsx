import { ArrowRight, CalendarCheck2, FileText, HeartHandshake, Search } from "lucide-react";
import { Link } from "react-router-dom";
import GlassPanel from "../../ui/GlassPanel";

export default function BookingStepsSection({ t }) {
  const steps = [
    { icon: Search, title: t("pub.home.step1Title"), body: t("pub.home.step1Body") },
    { icon: CalendarCheck2, title: t("pub.home.step2Title"), body: t("pub.home.step2Body") },
    { icon: FileText, title: t("pub.home.step3Title"), body: t("pub.home.step3Body") },
    { icon: HeartHandshake, title: t("pub.home.step4Title"), body: t("pub.home.step4Body") },
  ];

  return (
    <section id="journey-booking" className="public-shell py-12 sm:py-16">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="mc-type-h2 text-[#0a1220]">{t("pub.home.howSectionTitle")}</h2>
          <p className="mc-type-body mt-2 max-w-2xl text-slate-700">{t("pub.home.howSectionSubtitle")}</p>
        </div>
        <Link
          to="/how-it-works"
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[rgba(58,91,160,0.24)] bg-white/85 px-4 py-2.5 text-xs font-extrabold text-[#0a1220] transition hover:bg-[#e8f0fb]"
        >
          {t("pub.home.trustActionSecondary")} <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {steps.map(({ icon: Icon, title, body }) => (
          <GlassPanel key={title} strong className="p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f0fb] text-[#263e70]">
              <Icon size={18} aria-hidden="true" />
            </div>
            <h3 className="mc-type-h3 mt-4 text-[#0a1220]">{title}</h3>
            <p className="mc-type-body mt-2 text-slate-700">{body}</p>
          </GlassPanel>
        ))}
      </div>
    </section>
  );
}
