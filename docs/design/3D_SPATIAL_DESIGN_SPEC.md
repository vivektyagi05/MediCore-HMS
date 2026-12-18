# MediCore HMS — 3D Spatial Experience & Digital Twin Specification

## 1. Architectural Overview
The MediCore Spatial Experience renders an interactive multi-floor hospital digital twin of MediCore's own configured facility hierarchy using **Three.js**, **@react-three/fiber**, and **@react-three/drei**. Floor slabs, rooms, exterior curtain-wall mullions, corridor circulation networks, signage, clinical beds, and live operational telemetry are generated procedurally from MongoDB Phase 04 spatial records.

## 2. Real Data-Driven Schema & APIs (Zero Fabrication)
Spatial data lives directly in the Mongoose hierarchy models:
- **Facility (`backend/models/Facility.js`):**
  - `floorsCount`, `spatialLayout.footprintWidth`, `footprintDepth`, `floorHeight`, `architecturalStyle`
  - `spatialLayout.exteriorSignage`: dynamic hospital signage string rendered onto the building portal via a local `HTMLCanvasElement` `CanvasTexture`
  - `spatialLayout.corridorNodes`: `{ id, floorNumber, label, x, z, kind }` (`"corridor" | "lift" | "atrium" | "stair"`)
  - `spatialLayout.corridorEdges`: `{ from, to }[]`
  - `spatialLayout.floorLabels`: `{ floorNumber, label, summary }[]`
- **Department (`backend/models/Department.js`):** `floorNumber`, `wing`, `spatialZone { x, z, width, depth, colorHex }`
- **Room (`backend/models/Room.js`):** `floorNumber`, `roomNumber`, `name`, `roomType`, `capacity`, `spatialPosition { x, y, z, width, depth, rotationDeg, doorSide ("north"|"south"|"east"|"west"), doorOffset }`
- **Bed (`backend/models/Bed.js`):** `roomId`, `bedNumber`, `bedType`, `occupancyStatus`, `hasOxygenSupply`, `spatialOffset`

Endpoints:
- `GET /api/public/facilities/:facilityId/blueprint`: public/patient wayfinding blueprint (rooms, departments, facility corridor graph, and department headcount summaries — no PHI).
- `GET /api/hospitals/facilities/:facilityId/blueprint`: authenticated staff/admin digital twin blueprint including individual beds, real-time `occupancySummary`, doctors on unit, and active `liveQueue` waiting counts.
- `PATCH /api/hospitals/rooms/:id`: admin endpoint used by `FacilityLayoutEditor` to persist room coordinates (`x`, `z`, `width`, `depth`, `floorNumber`, `doorSide`, `doorOffset`) directly to MongoDB.

Fallback rule: Only when zero facilities exist in an unseeded database does `spatialDataAdapter.js` load `SAMPLE_DEMO_BLUEPRINT`, displaying an explicit non-operational demo banner.

## 3. Spatial Engine & Implemented Capabilities
- **Authorable Layout Editor (`src/components/hospital/FacilityLayoutEditor.jsx`):** Admin workspace tab inside `/admin/facilities` (`Floor Layout Editor`) allowing selection of rooms per floor, visual interactive placement preview, numeric coordinate/dimension & doorway orientation editing (`north`/`south`/`east`/`west` + `doorOffset`), and persistence via `PATCH /api/hospitals/rooms/:id`.
- **Procedural 4-Wall Architecture & Exterior (`src/components/spatial/HospitalCanvasScene.jsx`):**
  - Instanced exterior curtain-wall mullions (`InstancedFacadeMullions` via `THREE.InstancedMesh` to minimize draw calls).
  - Rooftop helipad pad, ambulance canopy bay, and local canvas-textured facade signage (`SignageBanner`).
  - Individual 4-wall room geometry (`RoomWallsWithDoor`) that leaves a true doorway opening along the configured `doorSide`, interior wall coloring, bed meshes colored by live occupancy (`#16a34a` available, `#dc2626` occupied, `#d97706` cleaning, `#64748b` maintenance/reserved), and floor corridor circulation strips (`CorridorFloorStrips`).
- **Corridor-Graph Dijkstra Wayfinding (`src/components/spatial/spatialDataAdapter.js`):**
  - `buildWayfindingRoute()` calculates shortest paths across same-floor and inter-floor lift edges (`dijkstraPath`) between any selectable Origin (`Main Atrium Reception` or any room's `getRoomDoorWorld`) and target room doorway + interior center, reporting distance in meters and turn-by-turn floor directions.
- **Exploded Multi-Floor Stack & Live Telemetry:**
  - `Exploded Stack` toggle spreads vertical floor spacing (`+3.5m` per floor) when viewing all floors simultaneously.
  - Digital Twin mode (`/admin/digital-twin`) subscribes to Socket.IO `dashboardSyncTick` events to refresh occupancy and active queue badges without page reload.
  - Measured `FrameRateTracker` renders a live FPS HUD indicator alongside capped `dpr={[1, 1.5]}` and hardware/motion guards (`prefers-reduced-motion`).
- **Accessible 2D SVG Architectural Fallback (`src/components/spatial/Floorplan2DFallback.jsx`):**
  - Interactive keyboard-navigable SVG blueprint per floor rendering department zones, lift core, corridor circulation edges, doorway orientation ticks, room bed occupancy labels, and the active `wayfindingRoute` polyline overlay.
- **Educational Consultation Aid (`AnatomyEducationalViewer.jsx`):** Toggleable consultation reference card alongside the spatial explorer.
