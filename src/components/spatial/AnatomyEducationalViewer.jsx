import { useState } from "react";
import { HeartPulse } from "lucide-react";
import Card from "../ui/Card";

const ANATOMY_REGIONS = [
  {
    id: "sa_node",
    label: "Sinoatrial (SA) Pacemaker Node",
    summary: "Natural electrical impulse generator initiating normal sinus rhythm (60–100 bpm).",
    x: 92,
    y: 78,
  },
  {
    id: "left_ventricle",
    label: "Left Ventricular Myocardium",
    summary: "Primary systemic pumping chamber delivering oxygenated blood via the aortic arch.",
    x: 162,
    y: 162,
  },
  {
    id: "aortic_arch",
    label: "Aortic Arch & Coronary Ostia",
    summary: "Distributes systemic arterial flow and feeds left/right coronary arteries.",
    x: 132,
    y: 48,
  },
  {
    id: "pulmonary_trunk",
    label: "Pulmonary Trunk",
    summary: "Carries deoxygenated venous return from right ventricle toward bilateral lungs.",
    x: 150,
    y: 94,
  },
];

export default function AnatomyEducationalViewer() {
  const [activeRegion, setActiveRegion] = useState(ANATOMY_REGIONS[1]);

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Patient Consultation Aid</p>
          <h3 className="mt-1 flex items-center gap-2 text-base font-black text-slate-950">
            <HeartPulse size={17} className="text-teal-700" /> Interactive Cardiac Reference Diagram
          </h3>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[260px_1fr]">
        <svg viewBox="0 0 240 240" role="img" aria-label="Educational cardiac anatomy diagram" className="h-56 w-full rounded-control border border-slate-200 bg-slate-50">
          <path
            d="M120 205 C65 170 48 118 68 74 C82 44 114 48 124 72 C136 42 174 44 184 82 C196 128 164 176 120 205 Z"
            fill="#ffe4e6"
            stroke="#9f1239"
            strokeWidth="2.5"
          />
          <path d="M114 68 C114 34 150 28 156 58" fill="none" stroke="#be123c" strokeWidth="7" strokeLinecap="round" />
          <path d="M128 104 C145 78 166 84 172 102" fill="none" stroke="#1d4ed8" strokeWidth="6" strokeLinecap="round" />

          {ANATOMY_REGIONS.map((region) => {
            const selected = activeRegion.id === region.id;
            return (
              <g
                key={region.id}
                onClick={() => setActiveRegion(region)}
                tabIndex={0}
                role="button"
                aria-label={region.label}
                className="cursor-pointer"
              >
                <circle
                  cx={region.x}
                  cy={region.y}
                  r={selected ? 11 : 8}
                  fill={selected ? "#0f766e" : "#0a1220"}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {ANATOMY_REGIONS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveRegion(r)}
                className={`rounded-control px-2.5 py-1.5 text-xs font-bold transition ${
                  activeRegion.id === r.id ? "bg-navy-950 text-white" : "border border-slate-200 bg-white text-slate-700"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="rounded-control border border-teal-700/20 bg-teal-50/70 p-4">
            <p className="text-sm font-black text-navy-950">{activeRegion.label}</p>
            <p className="mt-1.5 text-xs leading-5 text-slate-700">{activeRegion.summary}</p>
          </div>
        </div>
      </div>
    </Card>
  );
}
