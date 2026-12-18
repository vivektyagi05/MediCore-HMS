# MediCore HMS — 3D Asset & Performance Optimization Report

## 1. Bundle & Loading Strategy
- **Route & Component Code-Splitting:** All Three.js / R3F / Drei bundles are strictly `React.lazy()` loaded inside `src/pages/spatial/HospitalSpatialWorkspace.jsx` (`HospitalExplorer3D.jsx`), adding **0 KB** to the public home or dashboard initial bundle when 3D is not opened.
- **Low-Power & Reduced-Motion Fallbacks:** Automatic fallback to `Floorplan2DFallback.jsx` when WebGL context is unavailable or toggled by user; `prefers-reduced-motion` disables continuous camera lerping and rotation inertia.

## 2. Geometry & Material Budget
- **Shared Materials & Instancing:** Concrete slabs, tempered curtain-wall glass (`roughness: 0.12`, `metalness: 0.1`, `transparent: true`, `opacity: 0.28`), brushed steel mullions, and clinical flooring reuse memoized Three.js material references to minimize WebGL shader program switches and draw calls.
- **Procedural + Validated glTF Extension Path:** `HospitalCanvasScene.jsx` provides a lightweight procedural architectural assembly (< 3,500 triangles per 4-floor pavilion) with optional `gltfUrl` support (Draco/Meshopt compatible `useGLTF.preload` hook) when hospital teams upload custom architectural `.glb` twins.
- **Shadow Map Discipline:** Single key directional light constrained frustum (`1024x1024`) with soft PCF filtering so mid-tier integrated GPUs sustain 60 FPS without thermal throttling.
