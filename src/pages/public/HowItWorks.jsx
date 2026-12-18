import { useState } from "react";
import { ArrowRight, CalendarCheck2, ChevronDown, ChevronUp, Compass, FileText, HeartHandshake, Search } from "lucide-react";
import { Link } from "react-router-dom";
import SEOMeta from "../../components/shared/SEOMeta";
import { useI18n } from "../../i18n/I18nContext";
import PageHero from "../../public/layout/PageHero";
import GlassPanel from "../../public/ui/GlassPanel";
import DeepBand from "../../public/ui/DeepBand";

export default function HowItWorks() {
  const { t } = useI18n();
  const [openFaq, setOpenFaq] = useState(0);

  const steps = [
    { icon: Search, title: t("pub.home.step1Title"), body: t("pub.home.step1Body") },
    { icon: CalendarCheck2, title: t("pub.home.step2Title"), body: t("pub.home.step2Body") },
    { icon: FileText, title: t("pub.home.step3Title"), body: t("pub.home.step3Body") },
    { icon: HeartHandshake, title: t("pub.home.step4Title"), body: t("pub.home.step4Body") },
  ];

  const faqs = [
    { q: t("pub.howItWorksPage.faqBookingQ"), a: t("pub.howItWorksPage.faqBookingA") },
    { q: t("pub.howItWorksPage.faqCancelQ"), a: t("pub.howItWorksPage.faqCancelA") },
    { q: t("pub.howItWorksPage.faqRecordsQ"), a: t("pub.howItWorksPage.faqRecordsA") },
  ];

  return (
    <div>
      <SEOMeta
        title={t("pub.howItWorksPage.seoTitle")}
        description={t("pub.howItWorksPage.seoDescription")}
        canonical="/how-it-works"
      />

      <PageHero
        kicker={t("pub.nav.howItWorks")}
        title={t("pub.howItWorksPage.heading")}
        subtitle={t("pub.howItWorksPage.subtitle")}
        stage="booking"
        actions={
          <>
            <Link to="/doctors" className="mc-btn-pulse inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold">
              {t("pub.howItWorksPage.ctaFindDoctor")} <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 rounded-xl border border-[rgba(58,91,160,0.24)] bg-white px-4 py-2.5 text-xs font-extrabold text-[#0a1220] hover:bg-[#e8f0fb]"
            >
              <Compass size={14} className="text-[#0c7875]" aria-hidden="true" /> {t("pub.howItWorksPage.ctaExploreFacility")}
            </Link>
          </>
        }
      />

      <section className="public-shell pb-10">
        <div className="grid gap-5 md:grid-cols-2">
          {steps.map(({ icon: Icon, title, body }) => (
            <GlassPanel key={title} strong className="p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e8f0fb] text-[#263e70]">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h2 className="mc-type-h3 mt-4 text-[#0a1220]">{title}</h2>
              <p className="mc-type-body mt-2 text-slate-700">{body}</p>
            </GlassPanel>
          ))}
        </div>
      </section>

      <DeepBand>
        <h2 className="mc-type-h2 text-white">{t("pub.howItWorksPage.faqTitle")}</h2>
        <div className="mt-6 divide-y divide-white/12">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-4">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left text-base font-extrabold text-white"
                >
                  <span>{item.q}</span>
                  {isOpen ? <ChevronUp size={17} className="shrink-0 text-[#35c4c0]" /> : <ChevronDown size={17} className="shrink-0 text-[#cbd5e1]" />}
                </button>
                {isOpen && <p className="mt-3 max-w-3xl text-sm leading-7 text-[#cbd5e1]">{item.a}</p>}
              </div>
            );
          })}
        </div>
      </DeepBand>
    </div>
  );
}
