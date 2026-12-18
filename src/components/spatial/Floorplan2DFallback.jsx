import { resolveCorridorGraph } from "./spatialDataAdapter";

function getDoorLineCoords(pos) {
  const x = Number(pos.x || 0);
  const z = Number(pos.z || 0);
  const w = Number(pos.width || 8);
  const d = Number(pos.depth || 6);
  const offset = Number(pos.doorOffset || 0);
  switch (pos.doorSide) {
    case "north":
      return { x1: x + offset - 1.1, y1: z - d / 2, x2: x + offset + 1.1, y2: z - d / 2 };
    case "east":
      return { x1: x + w / 2, y1: z + offset - 1.1, x2: x + w / 2, y2: z + offset + 1.1 };
    case "west":
      return { x1: x - w / 2, y1: z + offset - 1.1, x2: x - w / 2, y2: z + offset + 1.1 };
    case "south":
    default:
      return { x1: x + offset - 1.1, y1: z + d / 2, x2: x + offset + 1.1, y2: z + d / 2 };
  }
}

export default function Floorplan2DFallback({
  blueprint,
  activeFloor,
  selectedRoomId,
  onSelectRoom,
  showDigitalTwinOverlay = false,
  wayfindingRoute = null,
}) {
  const layout = blueprint?.facility?.spatialLayout || { footprintWidth: 72, footprintDepth: 44 };
  const width = Number(layout.footprintWidth || 72);
  const depth = Number(layout.footprintDepth || 44);
  const viewBox = `${-width / 2 - 4} ${-depth / 2 - 4} ${width + 8} ${depth + 8}`;

  const floorRooms = (blueprint?.rooms || []).filter((r) => Number(r.floorNumber) === Number(activeFloor));
  const floorDepts = (blueprint?.departments || []).filter((d) => Number(d.floorNumber) === Number(activeFloor));
  const bedsByRoom = (blueprint?.beds || []).reduce((acc, b) => {
    const key = String(b.roomId);
    acc[key] = acc[key] || [];
    acc[key].push(b);
    return acc;
  }, {});

  const { nodes: corridorNodes, edges: corridorEdges } = resolveCorridorGraph(blueprint?.facility);
  const floorNodeMap = new Map(
    corridorNodes
      .filter((n) => Number(n.floorNumber) === Number(activeFloor))
      .map((n) => [n.id, n]),
  );
  const floorEdges = corridorEdges
    .map((e) => ({ from: floorNodeMap.get(e.from), to: floorNodeMap.get(e.to) }))
    .filter((e) => e.from && e.to);

  const floorStride = Number(layout.floorHeight || 4.4);
  const routeFloorPoints = Array.isArray(wayfindingRoute?.points)
    ? wayfindingRoute.points.filter(
        (pt) => Math.round((Number(pt[1]) - 0.38) / floorStride) + 1 === Number(activeFloor),
      )
    : [];
  const routePolyline = routeFloorPoints.map((pt) => `${pt[0]},${pt[2]}`).join(" ");

  return (
    <div className="rounded-card border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold uppercase tracking-wider text-slate-500">
          Accessible 2D Architectural Blueprint — Floor {activeFloor}
        </span>
        <span className="text-slate-500">Select any room box to inspect clinical details & wayfinding</span>
      </div>

      <svg
        viewBox={viewBox}
        role="img"
        aria-label={`2D architectural floorplan for floor ${activeFloor}`}
        className="h-[420px] w-full rounded-control border border-slate-200 bg-slate-50"
      >
        {/* Outer architectural slab */}
        <rect
          x={-width / 2}
          y={-depth / 2}
          width={width}
          height={depth}
          rx={1.5}
          fill="#ffffff"
          stroke="#0a1220"
          strokeWidth={0.5}
        />

        {/* Central Elevator & Staircase Core */}
        <rect x={-5} y={-3} width={6} height={6} rx={0.6} fill="#e2e8f0" stroke="#475569" strokeWidth={0.3} />
        <text x={-2} y={0.5} textAnchor="middle" fontSize="1.6" fontWeight="700" fill="#0f172a">
          LIFT
        </text>

        {/* Corridor Circulation Network */}
        {floorEdges.map((edge, idx) => (
          <g key={`corridor-${idx}`}>
            <line
              x1={edge.from.x}
              y1={edge.from.z}
              x2={edge.to.x}
              y2={edge.to.z}
              stroke="#e2e8f0"
              strokeWidth={3.2}
              strokeLinecap="round"
            />
            <line
              x1={edge.from.x}
              y1={edge.from.z}
              x2={edge.to.x}
              y2={edge.to.z}
              stroke="#94a3b8"
              strokeWidth={0.22}
              strokeDasharray="0.9 0.7"
            />
          </g>
        ))}

        {/* Department Zoning */}
        {floorDepts.map((dept) => {
          const z = dept.spatialZone || { x: 0, z: 0, width: 18, depth: 12, colorHex: "#0f766e" };
          return (
            <g key={dept._id}>
              <rect
                x={z.x - z.width / 2}
                y={z.z - z.depth / 2}
                width={z.width}
                height={z.depth}
                rx={1}
                fill={z.colorHex || "#0f766e"}
                fillOpacity={0.08}
                stroke={z.colorHex || "#0f766e"}
                strokeWidth={0.25}
                strokeDasharray="1 0.8"
              />
              <text
                x={z.x}
                y={z.z - z.depth / 2 + 2.2}
                textAnchor="middle"
                fontSize="1.5"
                fontWeight="700"
                fill={z.colorHex || "#0f766e"}
              >
                {dept.name}
              </text>
            </g>
          );
        })}

        {/* Rooms */}
        {floorRooms.map((room) => {
          const pos = room.spatialPosition || { x: 0, z: 0, width: 8, depth: 6 };
          const isSelected = String(room._id) === String(selectedRoomId);
          const roomBeds = bedsByRoom[String(room._id)] || [];
          const occupiedBeds = roomBeds.filter((b) => b.occupancyStatus === "occupied").length;

          return (
            <g
              key={room._id}
              onClick={() => onSelectRoom(room)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onSelectRoom(room); }}
              tabIndex={0}
              role="button"
              aria-label={`Room ${room.roomNumber}: ${room.name}`}
              className="cursor-pointer"
            >
              <rect
                x={pos.x - pos.width / 2}
                y={pos.z - pos.depth / 2}
                width={pos.width}
                height={pos.depth}
                rx={0.7}
                fill={isSelected ? "#0f766e" : showDigitalTwinOverlay && occupiedBeds > 0 ? "#0a1220" : "#f8fafc"}
                stroke={isSelected ? "#0a1220" : "#2f4c8a"}
                strokeWidth={isSelected ? 0.55 : 0.3}
              />
              {(() => {
                const door = getDoorLineCoords(pos);
                return (
                  <line
                    x1={door.x1}
                    y1={door.y1}
                    x2={door.x2}
                    y2={door.y2}
                    stroke="#0d9488"
                    strokeWidth={0.65}
                    strokeLinecap="round"
                  />
                );
              })()}
              <text
                x={pos.x}
                y={pos.z - 0.5}
                textAnchor="middle"
                fontSize="1.6"
                fontWeight="800"
                fill={isSelected || (showDigitalTwinOverlay && occupiedBeds > 0) ? "#ffffff" : "#0f172a"}
              >
                {room.roomNumber}
              </text>
              <text
                x={pos.x}
                y={pos.z + 1.4}
                textAnchor="middle"
                fontSize="1.15"
                fill={isSelected || (showDigitalTwinOverlay && occupiedBeds > 0) ? "#cbd5e1" : "#475569"}
              >
                {showDigitalTwinOverlay && roomBeds.length > 0
                  ? `${occupiedBeds}/${roomBeds.length} beds`
                  : room.roomType?.replace("_", " ")}
              </text>
            </g>
          );
        })}

        {/* Active Wayfinding Polyline Overlay */}
        {routeFloorPoints.length >= 2 && (
          <g data-testid="2d-wayfinding-route">
            <polyline
              points={routePolyline}
              fill="none"
              stroke="#0f766e"
              strokeWidth={0.7}
              strokeDasharray="1.2 0.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {routeFloorPoints.map((pt, idx) => (
              <circle
                key={`wp-${idx}`}
                cx={pt[0]}
                cy={pt[2]}
                r={idx === 0 || idx === routeFloorPoints.length - 1 ? 0.65 : 0.38}
                fill={idx === routeFloorPoints.length - 1 ? "#0f766e" : "#2f4c8a"}
                stroke="#ffffff"
                strokeWidth={0.18}
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}
