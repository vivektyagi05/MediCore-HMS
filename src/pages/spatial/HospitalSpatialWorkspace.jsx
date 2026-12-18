import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Building2, Compass, Layers, MapPin, RotateCcw, Box, SplitSquareVertical } from "lucide-react";
import { publicApi } from "../../api/publicApi";
import { hospitalApi } from "../../api/hospitalApi";
import { useAuth } from "../../context/AuthContext";
import { useRealtime } from "../../context/RealtimeContext";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import SEOMeta from "../../components/shared/SEOMeta";
import OccupancyGauge from "../../components/ui/OccupancyGauge";
import Floorplan2DFallback from "../../components/spatial/Floorplan2DFallback";
import AnatomyEducationalViewer from "../../components/spatial/AnatomyEducationalViewer";
import { buildWayfindingRoute, SAMPLE_DEMO_BLUEPRINT } from "../../components/spatial/spatialDataAdapter";

const HospitalCanvasScene = lazy(() => import("../../components/spatial/HospitalCanvasScene"));

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")));
  } catch {
    return false;
  }
}

export default function HospitalSpatialWorkspace({ mode = "public" }) {
  const { user } = useAuth();
  const { dashboardSyncTick } = useRealtime();
  const isTwinMode = mode === "digital_twin" || user?.role === "super_admin" || user?.role === "staff";
  const [facilities, setFacilities] = useState([]);
  const [facilityId, setFacilityId] = useState("");
  const [blueprint, setBlueprint] = useState(SAMPLE_DEMO_BLUEPRINT);
  const [activeFloor, setActiveFloor] = useState("all");
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [originRoomId, setOriginRoomId] = useState("");
  const [viewMode, setViewMode] = useState(() => (supportsWebGL() ? "3d" : "2d"));
  const [showWayfinding, setShowWayfinding] = useState(true);
  const [explodedView, setExplodedView] = useState(false);
  const [showAnatomyAid, setShowAnatomyAid] = useState(false);

  const reducedMotion = useMemo(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
    [],
  );

  useEffect(() => {
    const loadDir = async () => {
      try {
        const res = await publicApi.getFacilities();
        const list = res.data?.facilities || [];
        setFacilities(list);
        if (list[0]?._id) {
          setFacilityId(list[0]._id);
        }
      } catch {
        // Unseeded or offline public mode falls back to explicitly labeled Sample Demo
      }
    };
    loadDir();
  }, []);

  const loadBlueprint = useCallback(async (keepSelection = false) => {
    if (!facilityId) {
      setBlueprint(SAMPLE_DEMO_BLUEPRINT);
      return;
    }
    try {
      const res = isTwinMode
        ? await hospitalApi.getFacilityBlueprint(facilityId)
        : await publicApi.getFacilityBlueprint(facilityId);
      if (res.data?.facility) {
        setBlueprint({ ...res.data, isDemoSample: false });
        if (!keepSelection) {
          setSelectedRoom(null);
          setActiveFloor("all");
        }
      }
    } catch {
      setBlueprint(SAMPLE_DEMO_BLUEPRINT);
    }
  }, [facilityId, isTwinMode]);

  useEffect(() => {
    loadBlueprint(false);
  }, [facilityId, isTwinMode]);

  // Live Digital Twin Socket.IO sync refresh
  useEffect(() => {
    if (isTwinMode && facilityId && dashboardSyncTick > 0) {
      loadBlueprint(true);
    }
  }, [dashboardSyncTick, isTwinMode, facilityId, loadBlueprint]);

  const floorsCount = Number(blueprint?.facility?.floorsCount || 3);
  const floorList = Array.from({ length: floorsCount }, (_, i) => i + 1);
  const selectedRoomBeds = (blueprint?.beds || []).filter((b) => String(b.roomId) === String(selectedRoom?._id));
  const rooms = blueprint?.rooms;
  const originRoom = useMemo(
    () => (rooms || []).find((r) => String(r._id) === String(originRoomId)) || null,
    [rooms, originRoomId],
  );
  const route = selectedRoom
    ? buildWayfindingRoute(
        selectedRoom,
        Number(blueprint?.facility?.spatialLayout?.floorHeight || 4.4),
        blueprint?.facility || {},
        originRoom,
      )
    : null;

  const occupancy = blueprint?.occupancySummary || { totalBeds: 0, available: 0, occupied: 0, cleaning: 0 };
  const selectedDepartment = (blueprint?.departments || []).find(
    (d) => String(d._id) === String(selectedRoom?.departmentId),
  );
  const departmentDoctors = (blueprint?.doctors || []).filter(
    (doc) => selectedDepartment && String(doc.departmentId) === String(selectedDepartment._id),
  );

  return (
    <div className={mode === "public" ? "public-page" : ""}>
      {mode === "public" && (
        <SEOMeta
          title="3D Hospital Explorer & Interactive Wayfinding"
          description="Explore MediCore multi-floor departments, consultation suites, and wayfinding routes."
          canonical="/explore"
        />
      )}
      <div className={mode === "public" ? "public-shell mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6" : "space-y-6"}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className={`text-xs font-bold uppercase tracking-[0.2em] ${mode === "public" ? "text-[color:var(--mc-pulse-deep)]" : "text-teal-700"}`}>
            {isTwinMode ? "Admin Digital Twin & Facility Telemetry" : "Interactive Architectural Wayfinding"}
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
            MediCore 3D Hospital Spatial Explorer
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Inspect multi-floor departments, locate consultation suites, and compute corridor-graph clinical wayfinding routes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {facilities.length > 0 && (
            <select
              aria-label="Select hospital facility"
              value={facilityId}
              onChange={(e) => setFacilityId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
            >
              {facilities.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
            </select>
          )}
          <button
            type="button"
            onClick={() => setViewMode((v) => (v === "3d" ? "2d" : "3d"))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            {viewMode === "3d" ? <><Layers size={14} /> Switch to 2D Blueprint</> : <><Box size={14} /> Switch to 3D Pavilion</>}
          </button>
          <Button variant="secondary" onClick={() => { setSelectedRoom(null); setOriginRoomId(""); setActiveFloor("all"); setExplodedView(false); }}>
            <RotateCcw size={14} /> Reset Camera
          </Button>
        </div>
      </div>

      {blueprint.isDemoSample && (
        <div className={mode === "public" ? "rounded-2xl border border-[#3a5ba0]/25 bg-[#e8f0fb] px-4 py-2.5 text-xs font-bold text-[#0a1220]" : "rounded-control border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900"}>
          {blueprint.demoLabel}
        </div>
      )}

      {/* Multi-floor switcher + Exploded View */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveFloor("all")}
          className={`rounded-control px-3 py-1.5 text-xs font-bold ${activeFloor === "all" ? "bg-navy-950 text-white" : "border border-slate-300 bg-white text-slate-700"}`}
        >
          All Floors ({floorsCount})
        </button>
        {floorList.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setActiveFloor(f)}
            className={`rounded-control px-3 py-1.5 text-xs font-bold ${Number(activeFloor) === f ? "bg-teal-700 text-white" : "border border-slate-300 bg-white text-slate-700"}`}
          >
            Floor {f}
          </button>
        ))}
        {viewMode === "3d" && activeFloor === "all" && (
          <button
            type="button"
            onClick={() => setExplodedView((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-control px-3 py-1.5 text-xs font-bold ${
              explodedView ? "bg-teal-700 text-white" : "border border-slate-300 bg-white text-slate-700"
            }`}
          >
            <SplitSquareVertical size={13} /> {explodedView ? "Exploded: On" : "Exploded Stack"}
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowWayfinding((v) => !v)}
          className="ml-auto rounded-control border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          {showWayfinding ? "Wayfinding Path: On" : "Wayfinding Path: Off"}
        </button>
        <button
          type="button"
          onClick={() => setShowAnatomyAid((v) => !v)}
          className="rounded-control border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          {showAnatomyAid ? "Hide Cardiac Anatomy Aid" : "Show Cardiac Anatomy Aid"}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-4">
          {viewMode === "3d" ? (
            <Suspense fallback={<div className="flex h-[520px] items-center justify-center rounded-card border border-slate-200 bg-navy-950 text-sm font-bold text-white">Loading 3D Hospital Scene...</div>}>
              <HospitalCanvasScene
                blueprint={blueprint}
                activeFloor={activeFloor}
                selectedRoom={selectedRoom}
                originRoom={originRoom}
                onSelectRoom={(room) => { setSelectedRoom(room); setActiveFloor(room.floorNumber); }}
                showWayfinding={showWayfinding}
                showDigitalTwin={isTwinMode}
                explodedView={explodedView}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          ) : (
            <Floorplan2DFallback
              blueprint={blueprint}
              activeFloor={activeFloor === "all" ? 1 : activeFloor}
              selectedRoomId={selectedRoom?._id}
              onSelectRoom={(room) => setSelectedRoom(room)}
              showDigitalTwinOverlay={isTwinMode}
              wayfindingRoute={showWayfinding ? route : null}
            />
          )}

          {showAnatomyAid && <AnatomyEducationalViewer />}
        </div>

        <div className="space-y-4">
          {isTwinMode && (
            <OccupancyGauge
              label="Facility Digital Twin Occupancy"
              occupied={occupancy.occupied}
              available={occupancy.available}
              cleaning={occupancy.cleaning}
              total={occupancy.totalBeds}
            />
          )}

          {isTwinMode && blueprint.liveQueue && (
            <Card className="grid grid-cols-2 gap-3 p-4 text-xs">
              <div className="rounded bg-slate-50 p-2.5">
                <p className="font-bold uppercase text-slate-600">Active OPD Queue</p>
                <p className="mt-1 text-xl font-black text-slate-950">{blueprint.liveQueue.opdActive}</p>
              </div>
              <div className="rounded bg-rose-50 p-2.5">
                <p className="font-bold uppercase text-rose-800">Active ER Cases</p>
                <p className="mt-1 text-xl font-black text-rose-900">{blueprint.liveQueue.emergencyActive}</p>
              </div>
            </Card>
          )}

          <Card className="p-5">
            <div className="mb-3">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Wayfinding Origin
              </label>
              <select
                aria-label="Wayfinding starting location"
                value={originRoomId}
                onChange={(e) => setOriginRoomId(e.target.value)}
                className="w-full rounded-control border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900"
              >
                <option value="">Main Atrium Reception (Floor 1)</option>
                {(blueprint?.rooms || []).map((r) => (
                  <option key={r._id} value={r._id}>F{r.floorNumber} · {r.roomNumber} — {r.name}</option>
                ))}
              </select>
            </div>

            <h2 className="flex items-center gap-2 text-sm font-black text-slate-950">
              <MapPin size={16} className="text-teal-700" />
              {selectedRoom ? `Room ${selectedRoom.roomNumber} — ${selectedRoom.name}` : "Directory & Wayfinding"}
            </h2>
            {selectedRoom ? (
              <div className="mt-3 space-y-3 text-xs">
                <p className="text-slate-600">
                  Floor {selectedRoom.floorNumber} · {selectedDepartment?.name || "General"} · <strong className="capitalize">{selectedRoom.roomType?.replace("_", " ")}</strong> · Cap: {selectedRoom.capacity}
                </p>
                {departmentDoctors.length > 0 && (
                  <p className="font-semibold text-teal-800">
                    Doctors on unit: {departmentDoctors.slice(0, 3).map((d) => `Dr. ${d.name}`).join(", ")}
                  </p>
                )}
                {selectedRoomBeds.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="font-bold uppercase tracking-wider text-slate-600">Configured Beds</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {selectedRoomBeds.map((b) => (
                        <div key={b._id} className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold">
                          {b.bedNumber}: <span className="uppercase text-teal-800">{b.occupancyStatus}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {showWayfinding && route?.steps?.length > 0 && (
                  <div className="rounded-control border border-teal-700/20 bg-teal-50 p-3">
                    <p className="flex items-center justify-between font-black text-teal-900">
                      <span className="flex items-center gap-1.5"><Compass size={14} /> Turn-by-Turn Wayfinding</span>
                      <span>~{route.distanceMeters}m</span>
                    </p>
                    <ol className="mt-2 list-decimal space-y-1 pl-4 text-slate-700">
                      {route.steps.map((s, i) => <li key={i}>{s}</li>)}
                    </ol>
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-600">Select any room from the 3D scene or list below to visualize your corridor path.</p>
            )}

            <div className="mt-4 max-h-60 space-y-1.5 overflow-y-auto border-t border-slate-100 pt-3">
              {(blueprint?.rooms || []).map((room) => (
                <button
                  key={room._id}
                  type="button"
                  onClick={() => { setSelectedRoom(room); setActiveFloor(room.floorNumber); }}
                  className={`flex w-full items-center justify-between rounded-control px-3 py-2 text-left text-xs transition ${
                    String(selectedRoom?._id) === String(room._id)
                      ? "bg-navy-950 font-bold text-white"
                      : "border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span><Building2 size={12} className="mr-1.5 inline" /> {room.roomNumber} · {room.name}</span>
                  <span>F{room.floorNumber}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
      </div>
    </div>
  );
}
