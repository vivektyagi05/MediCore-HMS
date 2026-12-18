// Normalizes real Phase 04 Facility Blueprint payloads for both 3D Scene & 2D SVG Fallback.
// Provides an explicitly labeled Demo Sample Facility ONLY when zero configured facilities exist.

export const SAMPLE_DEMO_BLUEPRINT = Object.freeze({
  isDemoSample: true,
  demoLabel: "Sample Pavilion Architecture (Demo Data — No Configured Facility Selected)",
  hospital: { name: "MediCore Sample Clinical Pavilion", code: "DEMO-MC", hospitalType: "multispecialty" },
  facility: {
    _id: "demo-pavilion",
    name: "Sample Surgical & Diagnostic Pavilion",
    code: "DEMO-FAC",
    floorsCount: 3,
    spatialLayout: {
      footprintWidth: 68,
      footprintDepth: 42,
      floorHeight: 4.4,
      architecturalStyle: "pavilion_glass",
      exteriorSignage: "MEDICORE SURGICAL PAVILION",
      corridorNodes: [
        { id: "f1-atrium", floorNumber: 1, label: "Main Atrium Reception", x: 2, z: 12, kind: "atrium" },
        { id: "f1-lift", floorNumber: 1, label: "Floor 1 Central Lift", x: -2, z: 0, kind: "lift" },
        { id: "f1-west", floorNumber: 1, label: "Floor 1 ER Concourse", x: -18, z: 0, kind: "corridor" },
        { id: "f1-east", floorNumber: 1, label: "Floor 1 Pharmacy Wing", x: 20, z: 0, kind: "corridor" },
        { id: "f2-lift", floorNumber: 2, label: "Floor 2 Central Lift", x: -2, z: 0, kind: "lift" },
        { id: "f2-west", floorNumber: 2, label: "Floor 2 Lab Corridor", x: -16, z: 0, kind: "corridor" },
        { id: "f2-east", floorNumber: 2, label: "Floor 2 Cardiology Hall", x: 15, z: 0, kind: "corridor" },
        { id: "f3-lift", floorNumber: 3, label: "Floor 3 Central Lift", x: -2, z: 0, kind: "lift" },
        { id: "f3-west", floorNumber: 3, label: "Floor 3 Ward Corridor", x: -12, z: 0, kind: "corridor" },
        { id: "f3-east", floorNumber: 3, label: "Floor 3 ICU Wing", x: 14, z: 0, kind: "corridor" },
      ],
      corridorEdges: [
        { from: "f1-atrium", to: "f1-lift" },
        { from: "f1-west", to: "f1-lift" },
        { from: "f1-lift", to: "f1-east" },
        { from: "f1-lift", to: "f2-lift" },
        { from: "f2-west", to: "f2-lift" },
        { from: "f2-lift", to: "f2-east" },
        { from: "f2-lift", to: "f3-lift" },
        { from: "f3-west", to: "f3-lift" },
        { from: "f3-lift", to: "f3-east" },
      ],
      floorLabels: [
        { floorNumber: 1, label: "Floor 1 — Emergency, Atrium Reception & Pharmacy", summary: "Emergency Trauma Bay, Outpatient Registration & Pharmacy" },
        { floorNumber: 2, label: "Floor 2 — Cardiology, Imaging & Pathology Lab", summary: "Diagnostic Lab, Cardiac Cath Consults & Telemetry" },
        { floorNumber: 3, label: "Floor 3 — Inpatient Recovery & ICU Suites", summary: "General Ward 3A, ICU Suites & Nursing Station" },
      ],
    },
  },
  departments: [
    { _id: "dept-er", name: "Emergency & Trauma", code: "EMER", departmentType: "emergency", floorNumber: 1, wing: "North Bay", spatialZone: { x: -19, z: -8, width: 20, depth: 16, colorHex: "#dc2626" } },
    { _id: "dept-opd", name: "Atrium Reception & OPD", code: "OPD", departmentType: "outpatient", floorNumber: 1, wing: "Central Atrium", spatialZone: { x: 2, z: 6, width: 22, depth: 16, colorHex: "#0f766e" } },
    { _id: "dept-pharm", name: "Clinical Pharmacy", code: "PHARM", departmentType: "pharmacy", floorNumber: 1, wing: "South Concourse", spatialZone: { x: 20, z: -6, width: 16, depth: 14, colorHex: "#0284c7" } },
    { _id: "dept-lab", name: "Pathology & Diagnostics", code: "LAB", departmentType: "laboratory", floorNumber: 2, wing: "Diagnostic Wing", spatialZone: { x: -16, z: 0, width: 22, depth: 18, colorHex: "#4f46e5" } },
    { _id: "dept-card", name: "Cardiology Institute", code: "CARD", departmentType: "cardiology", floorNumber: 2, wing: "East Pavilion", spatialZone: { x: 14, z: 0, width: 22, depth: 18, colorHex: "#0d9488" } },
    { _id: "dept-ipd", name: "Inpatient Wards & ICU", code: "IPD", departmentType: "general_medicine", floorNumber: 3, wing: "Recovery Tower", spatialZone: { x: 0, z: 0, width: 52, depth: 24, colorHex: "#2f4c8a" } },
  ],
  rooms: [
    { _id: "rm-101", roomNumber: "101", name: "Main Atrium Concierge", roomType: "reception", floorNumber: 1, departmentId: "dept-opd", capacity: 0, spatialPosition: { x: 2, y: 0, z: 10, width: 10, depth: 6, doorSide: "north", doorOffset: 0 } },
    { _id: "rm-102", roomNumber: "102", name: "Triage & Resuscitation Bay", roomType: "emergency_bay", floorNumber: 1, departmentId: "dept-er", capacity: 4, spatialPosition: { x: -19, y: 0, z: -8, width: 12, depth: 8, doorSide: "south", doorOffset: 0 } },
    { _id: "rm-103", roomNumber: "103", name: "Dispensary & Counseling", roomType: "pharmacy", floorNumber: 1, departmentId: "dept-pharm", capacity: 0, spatialPosition: { x: 20, y: 0, z: -6, width: 10, depth: 7, doorSide: "south", doorOffset: 0 } },
    { _id: "rm-201", roomNumber: "201", name: "Hematology & Core Lab", roomType: "laboratory", floorNumber: 2, departmentId: "dept-lab", capacity: 0, spatialPosition: { x: -16, y: 0, z: 4, width: 13, depth: 9, doorSide: "north", doorOffset: 0 } },
    { _id: "rm-202", roomNumber: "202", name: "Cardiology Consult Suite", roomType: "consultation", floorNumber: 2, departmentId: "dept-card", capacity: 1, spatialPosition: { x: 15, y: 0, z: 4, width: 11, depth: 8, doorSide: "north", doorOffset: 0 } },
    { _id: "rm-301", roomNumber: "301", name: "Surgical Recovery Ward 301", roomType: "inpatient_ward", floorNumber: 3, departmentId: "dept-ipd", capacity: 4, spatialPosition: { x: -12, y: 0, z: -5, width: 14, depth: 10, doorSide: "south", doorOffset: 0 } },
    { _id: "rm-302", roomNumber: "302", name: "Intensive Care Suite 302", roomType: "icu_suite", floorNumber: 3, departmentId: "dept-ipd", capacity: 2, spatialPosition: { x: 14, y: 0, z: -5, width: 12, depth: 10, doorSide: "south", doorOffset: 0 } },
  ],
  beds: [
    { _id: "b1", roomId: "rm-301", bedNumber: "301-A", bedType: "electric_fowler", occupancyStatus: "occupied", hasOxygenSupply: true },
    { _id: "b2", roomId: "rm-301", bedNumber: "301-B", bedType: "electric_fowler", occupancyStatus: "available", hasOxygenSupply: true },
    { _id: "b3", roomId: "rm-301", bedNumber: "301-C", bedType: "standard", occupancyStatus: "cleaning", hasOxygenSupply: false },
    { _id: "b4", roomId: "rm-302", bedNumber: "ICU-01", bedType: "icu_ventilator", occupancyStatus: "occupied", hasOxygenSupply: true },
    { _id: "b5", roomId: "rm-302", bedNumber: "ICU-02", bedType: "icu_ventilator", occupancyStatus: "available", hasOxygenSupply: true },
  ],
  doctors: [],
  occupancySummary: { totalBeds: 5, available: 2, occupied: 2, reserved: 0, cleaning: 1, maintenance: 0 },
});

export function getRoomDoorWorld(room) {
  const sp = room?.spatialPosition || { x: 0, z: 0, width: 8, depth: 6, doorSide: "south" };
  const x = Number(sp.x || 0);
  const z = Number(sp.z || 0);
  const w = Number(sp.width || 8);
  const d = Number(sp.depth || 6);
  const offset = Number(sp.doorOffset || 0);
  switch (sp.doorSide) {
    case "north": return { x: x + offset, z: z - d / 2 - 0.6 };
    case "east": return { x: x + w / 2 + 0.6, z: z + offset };
    case "west": return { x: x - w / 2 - 0.6, z: z + offset };
    case "south":
    default: return { x: x + offset, z: z + d / 2 + 0.6 };
  }
}

export function resolveCorridorGraph(facility = {}) {
  const layout = facility?.spatialLayout || {};
  if (Array.isArray(layout.corridorNodes) && layout.corridorNodes.length > 0) {
    return { nodes: layout.corridorNodes, edges: layout.corridorEdges || [] };
  }
  const floors = Number(facility?.floorsCount || 3);
  const nodes = [];
  const edges = [];
  for (let f = 1; f <= floors; f += 1) {
    nodes.push(
      { id: `f${f}-lift`, floorNumber: f, label: `Floor ${f} Lift Core`, x: -2, z: 0, kind: "lift" },
      { id: `f${f}-west`, floorNumber: f, label: `Floor ${f} West Wing`, x: -16, z: 0, kind: "corridor" },
      { id: `f${f}-east`, floorNumber: f, label: `Floor ${f} East Wing`, x: 16, z: 0, kind: "corridor" },
    );
    edges.push({ from: `f${f}-west`, to: `f${f}-lift` }, { from: `f${f}-lift`, to: `f${f}-east` });
    if (f === 1) {
      nodes.push({ id: "f1-atrium", floorNumber: 1, label: "Main Atrium Reception", x: 2, z: 12, kind: "atrium" });
      edges.push({ from: "f1-atrium", to: "f1-lift" });
    } else {
      edges.push({ from: `f${f - 1}-lift`, to: `f${f}-lift` });
    }
  }
  return { nodes, edges };
}

function nearestNodeOnFloor(nodes, floorNumber, x, z) {
  const candidates = nodes.filter((n) => Number(n.floorNumber) === Number(floorNumber));
  const pool = candidates.length ? candidates : nodes;
  let best = pool[0] || null;
  let bestDist = Infinity;
  for (const node of pool) {
    const d = Math.hypot(node.x - x, node.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

function dijkstraPath(nodes, edges, startId, endId, floorHeight) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const adj = new Map(nodes.map((n) => [n.id, []]));
  for (const e of edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue;
    const cost = Math.hypot(
      a.x - b.x,
      (Number(a.floorNumber) - Number(b.floorNumber)) * floorHeight * 1.8,
      a.z - b.z,
    );
    adj.get(a.id).push({ to: b.id, cost });
    adj.get(b.id).push({ to: a.id, cost });
  }
  const dist = new Map(nodes.map((n) => [n.id, Infinity]));
  const prev = new Map();
  const visited = new Set();
  dist.set(startId, 0);

  while (visited.size < nodes.length) {
    let u = null;
    let best = Infinity;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < best) {
        best = d;
        u = id;
      }
    }
    if (!u || u === endId) break;
    visited.add(u);
    for (const edge of adj.get(u) || []) {
      const alt = best + edge.cost;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, u);
      }
    }
  }

  const path = [];
  let curr = endId;
  while (curr) {
    const node = byId.get(curr);
    if (node) path.unshift(node);
    curr = prev.get(curr);
  }
  return path;
}

export function buildWayfindingRoute(room, floorHeight = 4.4, facility = {}, originRoom = null, explodedGap = 0) {
  if (!room) return { points: [], steps: [], distanceMeters: 0 };
  const effectiveFloorH = floorHeight + explodedGap;
  const { nodes, edges } = resolveCorridorGraph(facility);
  const targetFloor = Number(room.floorNumber || 1);
  const targetDoor = getRoomDoorWorld(room);
  const targetPos = room.spatialPosition || { x: 0, z: 0 };

  const originFloor = originRoom ? Number(originRoom.floorNumber || 1) : 1;
  const originPoint = originRoom
    ? getRoomDoorWorld(originRoom)
    : (() => {
        const atrium = nodes.find((n) => n.kind === "atrium") || { x: 2, z: 12 };
        return { x: atrium.x, z: atrium.z };
      })();

  const startNode = nearestNodeOnFloor(nodes, originFloor, originPoint.x, originPoint.z);
  const endNode = nearestNodeOnFloor(nodes, targetFloor, targetDoor.x, targetDoor.z);
  const corridorNodes =
    startNode && endNode ? dijkstraPath(nodes, edges, startNode.id, endNode.id, effectiveFloorH) : [];

  const yAt = (f) => (Number(f) - 1) * effectiveFloorH + 0.38;
  const rawPoints = [
    [originPoint.x, yAt(originFloor), originPoint.z],
    ...corridorNodes.map((n) => [n.x, yAt(n.floorNumber), n.z]),
    [targetDoor.x, yAt(targetFloor), targetDoor.z],
    [Number(targetPos.x || 0), yAt(targetFloor), Number(targetPos.z || 0)],
  ];

  // Collapse identical consecutive points
  const points = rawPoints.filter((pt, idx) => {
    if (idx === 0) return true;
    const prev = rawPoints[idx - 1];
    return Math.hypot(pt[0] - prev[0], pt[1] - prev[1], pt[2] - prev[2]) > 0.15;
  });

  let distanceMeters = 0;
  for (let i = 1; i < points.length; i += 1) {
    distanceMeters += Math.hypot(
      points[i][0] - points[i - 1][0],
      points[i][1] - points[i - 1][1],
      points[i][2] - points[i - 1][2],
    );
  }

  const originLabel = originRoom ? `Room ${originRoom.roomNumber} (${originRoom.name})` : "Main Atrium Reception (Floor 1)";
  const steps = [
    `Start at ${originLabel}.`,
    ...corridorNodes
      .filter((n, idx) => idx === 0 || n.label !== corridorNodes[idx - 1].label)
      .map((n) => (n.kind === "lift" ? `Use ${n.label} (Floor ${n.floorNumber}).` : `Follow signage along ${n.label}.`)),
    `Arrive at ${room.roomNumber} — ${room.name} (${room.spatialPosition?.doorSide || "south"} entrance).`,
  ];

  return { points, steps, distanceMeters: Math.round(distanceMeters) };
}
