import { useState } from "react";
import { Building2, Compass, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import DeepBand from "../../ui/DeepBand";
import CoverageMap from "../../../components/public/CoverageMap";

export default function CoverageBandSection({ coverage, facilities = [], t }) {
  const [selectedState, setSelectedState] = useState("");
  const states = coverage?.states || [];
  const cities = coverage?.cities || [];

  return (
    <DeepBand id="journey-coverage">
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <h2 className="mc-type-h2 text-white">{t("p12.coverage.title")}</h2>
          <p className="mc-type-body mt-3 text-[#cbd5e1]">{t("p12.coverage.subtitle")}</p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/12 bg-white/6 p-4">
              <p className="text-xs font-bold text-[#35c4c0]">{t("p12.coverage.statesCovered")}</p>
              <p className="mt-1 text-2xl font-extrabold text-white">{states.length}</p>
            </div>
            <div className="rounded-2xl border border-white/12 bg-white/6 p-4">
              <p className="text-xs font-bold text-[#35c4c0]">{t("home.stats.citiesCovered")}</p>
              <p className="mt-1 text-2xl font-extrabold text-white">{cities.length}</p>
            </div>
          </div>

          {facilities.length > 0 && (
            <div className="mt-5 rounded-2xl border border-white/12 bg-white/6 p-4">
              <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#35c4c0]">
                <Building2 size={14} aria-hidden="true" /> {facilities[0].name}
              </p>
              <p className="mt-1.5 text-sm text-[#e8f0fb]">
                {[facilities[0].address?.city, facilities[0].address?.state].filter(Boolean).join(", ") || "Multi-floor Hospital Campus"}
              </p>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/explore"
              className="mc-btn-pulse inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold"
            >
              <Compass size={14} aria-hidden="true" /> {t("pub.home.exploreAction")}
            </Link>
            <Link
              to="/doctors"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/8 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-white/14"
            >
              <MapPin size={14} aria-hidden="true" /> {t("nav.findDoctors")}
            </Link>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/15 bg-white p-2">
          <CoverageMap
            coverage={coverage || { states: [], districts: [], cities: [] }}
            selectedState={selectedState}
            onSelectState={setSelectedState}
          />
        </div>
      </div>
    </DeepBand>
  );
}
