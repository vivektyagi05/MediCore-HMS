import { useEffect, useMemo, useState } from "react";
import { Compass, Layers, Move, Save } from "lucide-react";
import { hospitalApi } from "../../api/hospitalApi";
import { getApiErrorMessage } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import Card from "../ui/Card";
import Button from "../ui/Button";

const DEFAULT_CORRIDORS = (floorCount = 3) => {
  const nodes = [];
  const edges = [];
  for (let f = 1; f <= floorCount; f += 1) {
    const liftId = `f${f}-lift`;
    const westId = `f${f}-west`;
    const eastId = `f${f}-east`;
    nodes.push(
      { id: liftId, floorNumber: f, label: `Floor ${f} Lift Core`, x: -2, z: 0, kind: "lift" },
      { id: westId, floorNumber: f, label: `Floor ${f} West Corridor`, x: -18, z: 0, kind: "corridor" },
      { id: eastId, floorNumber: f, label: `Floor ${f} East Corridor`, x: 18, z: 0, kind: "corridor" },
    );
    edges.push({ from: westId, to: liftId }, { from: liftId, to: eastId });
    if (f === 1) {
      nodes.push({ id: "f1-atrium", floorNumber: 1, label: "Main Atrium Reception", x: 2, z: 12, kind: "atrium" });
      edges.push({ from: "f1-atrium", to: "f1-lift" });
    } else {
      edges.push({ from: `f${f - 1}-lift`, to: liftId });
    }
  }
  return { corridorNodes: nodes, corridorEdges: edges };
};

export default function FacilityLayoutEditor({ tree, onSaved }) {
  const toast = useToast();
  const facilities = tree?.facilities || [];
  const [facilityId, setFacilityId] = useState(facilities[0]?._id || "");
  const [floorNumber, setFloorNumber] = useState(1);
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const selectedFacility = useMemo(
    () => facilities.find((f) => f._id === facilityId) || facilities[0] || null,
    [facilities, facilityId],
  );

  const [facilityMeta, setFacilityMeta] = useState({
    footprintWidth: 68,
    footprintDepth: 42,
    floorHeight: 4.4,
    exteriorSignage: "MEDICORE HMS",
  });

  const [roomDraft, setRoomDraft] = useState({
    x: 0,
    z: 0,
    width: 8,
    depth: 6,
    floorNumber: 1,
    doorSide: "south",
    doorOffset: 0,
  });

  useEffect(() => {
    if (!facilities.length) return;
    if (!facilityId) setFacilityId(facilities[0]._id);
  }, [facilities, facilityId]);

  useEffect(() => {
    if (!selectedFacility) return;
    const sl = selectedFacility.spatialLayout || {};
    setFacilityMeta({
      footprintWidth: Number(sl.footprintWidth || 68),
      footprintDepth: Number(sl.footprintDepth || 42),
      floorHeight: Number(sl.floorHeight || 4.4),
      exteriorSignage: sl.exteriorSignage || selectedFacility.name || "MEDICORE HMS",
    });
  }, [selectedFacility]);

  const buildDraftFromRoom = (room, fallbackFloor = 1) => {
    const sp = room?.spatialPosition || {};
    return {
      x: Number(sp.x ?? 0),
      z: Number(sp.z ?? 0),
      width: Number(sp.width ?? 8),
      depth: Number(sp.depth ?? 6),
      floorNumber: Number(room?.floorNumber ?? fallbackFloor),
      doorSide: sp.doorSide || "south",
      doorOffset: Number(sp.doorOffset ?? 0),
    };
  };

  const floorRooms = useMemo(
    () =>
      (tree?.rooms || []).filter(
        (r) =>
          (!selectedFacility || String(r.facilityId) === String(selectedFacility._id)) &&
          Number(r.floorNumber) === Number(floorNumber),
      ),
    [tree?.rooms, selectedFacility, floorNumber],
  );

  const selectedRoom = useMemo(
    () => floorRooms.find((r) => r._id === selectedRoomId) || floorRooms[0] || null,
    [floorRooms, selectedRoomId],
  );

  const handleSelectRoom = (room) => {
    if (!room) return;
    setSelectedRoomId(room._id);
    setRoomDraft(buildDraftFromRoom(room, floorNumber));
  };

  const handleSelectFloor = (targetFloor) => {
    setFloorNumber(targetFloor);
    const nextRooms = (tree?.rooms || []).filter(
      (r) =>
        (!selectedFacility || String(r.facilityId) === String(selectedFacility._id)) &&
        Number(r.floorNumber) === Number(targetFloor),
    );
    if (nextRooms[0]) {
      setSelectedRoomId(nextRooms[0]._id);
      setRoomDraft(buildDraftFromRoom(nextRooms[0], targetFloor));
    }
  };

  useEffect(() => {
    if (!selectedRoom) return;
    if (selectedRoom._id !== selectedRoomId) {
      setSelectedRoomId(selectedRoom._id);
    }
    setRoomDraft(buildDraftFromRoom(selectedRoom, floorNumber));
  }, [selectedRoom?._id, selectedRoom?.updatedAt]);

  if (!selectedFacility) {
    return (
      <Card className="p-6 text-sm text-slate-600">
        Create at least one facility pavilion in Hierarchy &amp; Occupancy to edit its 3D/2D spatial layout.
      </Card>
    );
  }

  const width = Number(facilityMeta.footprintWidth || 68);
  const depth = Number(facilityMeta.footprintDepth || 42);
  const floorsCount = Number(selectedFacility.floorsCount || 3);
  const existingNodes = selectedFacility.spatialLayout?.corridorNodes || [];
  const existingEdges = selectedFacility.spatialLayout?.corridorEdges || [];
  const corridors = existingNodes.length
    ? { corridorNodes: existingNodes, corridorEdges: existingEdges }
    : DEFAULT_CORRIDORS(floorsCount);

  const floorNodes = corridors.corridorNodes.filter((n) => Number(n.floorNumber) === Number(floorNumber));
  const floorNodeIds = new Set(floorNodes.map((n) => n.id));
  const floorEdges = corridors.corridorEdges.filter((e) => floorNodeIds.has(e.from) && floorNodeIds.has(e.to));

  const handleSvgClick = (event) => {
    if (!selectedRoom) return;
    const svg = event.currentTarget;
    const rect = svg.getBoundingClientRect();
    const vbX = -width / 2 - 4;
    const vbY = -depth / 2 - 4;
    const vbW = width + 8;
    const vbH = depth + 8;
    const worldX = Math.round(((event.clientX - rect.left) / rect.width) * vbW + vbX);
    const worldZ = Math.round(((event.clientY - rect.top) / rect.height) * vbH + vbY);
    setRoomDraft((prev) => ({
      ...prev,
      x: Math.max(-width / 2 + 4, Math.min(width / 2 - 4, worldX)),
      z: Math.max(-depth / 2 + 4, Math.min(depth / 2 - 4, worldZ)),
    }));
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    if (!selectedRoom || isSaving) return;
    setIsSaving(true);
    try {
      await hospitalApi.updateRoom(selectedRoom._id, {
        floorNumber: Number(roomDraft.floorNumber),
        spatialPosition: {
          x: Number(roomDraft.x),
          y: 0,
          z: Number(roomDraft.z),
          width: Math.max(3, Number(roomDraft.width)),
          depth: Math.max(3, Number(roomDraft.depth)),
          doorSide: roomDraft.doorSide,
          doorOffset: Number(roomDraft.doorOffset || 0),
        },
      });
      toast.success(`Saved spatial coordinates for Room ${selectedRoom.roomNumber}`);
      await onSaved?.();
    } catch (err) {
      toast.error(getApiErrorMessage(err) || "Failed to save room layout");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveFacilityEnvelope = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    try {
      await hospitalApi.updateFacility(selectedFacility._id, {
        spatialLayout: {
          ...(selectedFacility.spatialLayout || {}),
          footprintWidth: Number(facilityMeta.footprintWidth),
          footprintDepth: Number(facilityMeta.footprintDepth),
          floorHeight: Number(facilityMeta.floorHeight),
          exteriorSignage: String(facilityMeta.exteriorSignage || "").trim() || "MEDICORE HMS",
          corridorNodes: corridors.corridorNodes,
          corridorEdges: corridors.corridorEdges,
        },
      });
      toast.success("Facility envelope & corridor network saved");
      await onSaved?.();
    } catch (err) {
      toast.error(getApiErrorMessage(err) || "Failed to save facility layout");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Facility layout selector"
            value={selectedFacility._id}
            onChange={(e) => setFacilityId(e.target.value)}
            className="rounded-control border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
          >
            {facilities.map((f) => <option key={f._id} value={f._id}>{f.name} ({f.code})</option>)}
          </select>
          {Array.from({ length: floorsCount }, (_, i) => i + 1).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => handleSelectFloor(f)}
              className={`rounded-control px-3 py-2 text-xs font-bold ${
                Number(floorNumber) === f
                  ? "bg-teal-700 text-white"
                  : "border border-slate-300 bg-white text-slate-700"
              }`}
            >
              Floor {f}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <Move size={14} /> Select a room and click canvas or edit coordinates below
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <Card className="p-4">
          <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-700">
            <span><Layers size={13} className="mr-1 inline" /> Floor {floorNumber} Interactive Canvas ({width}m x {depth}m)</span>
            <span>{floorRooms.length} room(s) on Floor {floorNumber}</span>
          </div>
          <svg
            viewBox={`${-width / 2 - 4} ${-depth / 2 - 4} ${width + 8} ${depth + 8}`}
            onClick={handleSvgClick}
            className="h-[400px] w-full cursor-crosshair rounded-control border border-slate-200 bg-slate-50"
          >
            <rect x={-width / 2} y={-depth / 2} width={width} height={depth} rx={1.2} fill="#ffffff" stroke="#0f172a" strokeWidth={0.45} />
            {floorEdges.map((edge, idx) => {
              const a = floorNodes.find((n) => n.id === edge.from);
              const b = floorNodes.find((n) => n.id === edge.to);
              if (!a || !b) return null;
              return <line key={idx} x1={a.x} y1={a.z} x2={b.x} y2={b.z} stroke="#94a3b8" strokeWidth={1.6} strokeLinecap="round" />;
            })}
            {floorRooms.map((rm) => {
              const isSel = selectedRoom?._id === rm._id;
              const sp = isSel ? roomDraft : (rm.spatialPosition || { x: 0, z: 0, width: 8, depth: 6, doorSide: "south" });
              return (
                <g
                  key={rm._id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select room ${rm.roomNumber}`}
                  data-testid={`layout-room-${rm.roomNumber}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectRoom(rm);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleSelectRoom(rm);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <rect
                    x={Number(sp.x) - Number(sp.width) / 2}
                    y={Number(sp.z) - Number(sp.depth) / 2}
                    width={Number(sp.width)}
                    height={Number(sp.depth)}
                    rx={0.5}
                    fill={isSel ? "#0f766e" : "#f1f5f9"}
                    stroke={isSel ? "#042f2e" : "#475569"}
                    strokeWidth={isSel ? 0.5 : 0.3}
                  />
                  <text
                    x={Number(sp.x)}
                    y={Number(sp.z) + 0.5}
                    textAnchor="middle"
                    fontSize="1.6"
                    fontWeight="700"
                    fill={isSel ? "#ffffff" : "#0f172a"}
                  >
                    {rm.roomNumber}
                  </text>
                </g>
              );
            })}
            {floorNodes.map((n) => (
              <circle key={n.id} cx={n.x} cy={n.z} r={0.9} fill={n.kind === "lift" ? "#0f766e" : "#334155"} />
            ))}
          </svg>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-black text-slate-950">
              <Compass size={15} className="text-teal-700" />
              {selectedRoom ? `Room ${selectedRoom.roomNumber} — ${selectedRoom.name}` : "No Room Selected"}
            </h3>
            {selectedRoom ? (
              <form onSubmit={handleSaveRoom} className="mt-3 space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="font-bold text-slate-700">Center X (m)</span>
                    <input type="number" step="0.5" value={roomDraft.x} onChange={(e) => setRoomDraft((p) => ({ ...p, x: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm" />
                  </label>
                  <label className="block">
                    <span className="font-bold text-slate-700">Center Z (m)</span>
                    <input type="number" step="0.5" value={roomDraft.z} onChange={(e) => setRoomDraft((p) => ({ ...p, z: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm" />
                  </label>
                  <label className="block">
                    <span className="font-bold text-slate-700">Width (m)</span>
                    <input type="number" min="3" max="40" step="0.5" value={roomDraft.width} onChange={(e) => setRoomDraft((p) => ({ ...p, width: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm" />
                  </label>
                  <label className="block">
                    <span className="font-bold text-slate-700">Depth (m)</span>
                    <input type="number" min="3" max="40" step="0.5" value={roomDraft.depth} onChange={(e) => setRoomDraft((p) => ({ ...p, depth: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm" />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="font-bold text-slate-700">Door Orientation</span>
                    <select value={roomDraft.doorSide} onChange={(e) => setRoomDraft((p) => ({ ...p, doorSide: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm">
                      <option value="south">South Door</option>
                      <option value="north">North Door</option>
                      <option value="east">East Door</option>
                      <option value="west">West Door</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="font-bold text-slate-700">Floor #</span>
                    <input type="number" min="1" max={floorsCount} value={roomDraft.floorNumber} onChange={(e) => setRoomDraft((p) => ({ ...p, floorNumber: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm" />
                  </label>
                </div>
                <Button type="submit" className="w-full" isLoading={isSaving} disabled={isSaving}>
                  <Save size={14} /> Save Room Layout
                </Button>
              </form>
            ) : (
              <p className="mt-2 text-xs text-slate-600">Add rooms on this floor first via Rooms &amp; Bed Matrix.</p>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-black text-slate-950">Building Envelope &amp; Corridors</h3>
            <form onSubmit={handleSaveFacilityEnvelope} className="mt-3 space-y-2.5 text-xs">
              <label className="block">
                <span className="font-bold text-slate-700">Exterior Signage</span>
                <input value={facilityMeta.exteriorSignage} onChange={(e) => setFacilityMeta((m) => ({ ...m, exteriorSignage: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm" />
              </label>
              <div className="grid grid-cols-3 gap-2">
                <label className="block">
                  <span className="font-bold text-slate-700">Width (m)</span>
                  <input type="number" min="24" max="200" value={facilityMeta.footprintWidth} onChange={(e) => setFacilityMeta((m) => ({ ...m, footprintWidth: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm" />
                </label>
                <label className="block">
                  <span className="font-bold text-slate-700">Depth (m)</span>
                  <input type="number" min="20" max="200" value={facilityMeta.footprintDepth} onChange={(e) => setFacilityMeta((m) => ({ ...m, footprintDepth: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm" />
                </label>
                <label className="block">
                  <span className="font-bold text-slate-700">Floor H (m)</span>
                  <input type="number" min="3" max="10" step="0.2" value={facilityMeta.floorHeight} onChange={(e) => setFacilityMeta((m) => ({ ...m, floorHeight: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm" />
                </label>
              </div>
              <Button type="submit" variant="secondary" className="w-full" isLoading={isSaving} disabled={isSaving}>
                <Save size={14} /> Save Envelope &amp; Corridors
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
