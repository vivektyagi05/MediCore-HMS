export const CORE_STAGES = [
  { id: "hero", start: 0.0, end: 0.18 },
  { id: "specialties", start: 0.18, end: 0.36 },
  { id: "doctors", start: 0.36, end: 0.54 },
  { id: "coverage", start: 0.54, end: 0.72 },
  { id: "booking", start: 0.72, end: 0.88 },
  { id: "trust", start: 0.88, end: 1.0 },
];

export function resolveStageFromProgress(progress = 0) {
  const p = Math.min(1, Math.max(0, progress));
  for (const stage of CORE_STAGES) {
    if (p <= stage.end) return stage.id;
  }
  return "trust";
}

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Computes continuous coordinated transforms for every glass sub-part from a single
 * normalized scroll progress [0..1] (and discrete stage override when rendered statically).
 */
export function computeCareCorePose(progress = 0) {
  const p = clamp01(progress);

  // Stage weights blended cleanly across the scroll curve (zero discrete cuts)
  const wHero = 1 - smoothstep(0.12, 0.24, p) + smoothstep(0.92, 1.0, p) * 0.45;
  const wOrbit = smoothstep(0.12, 0.24, p) * (1 - smoothstep(0.32, 0.42, p));
  const wLens = smoothstep(0.30, 0.42, p) * (1 - smoothstep(0.50, 0.60, p));
  const wPin = smoothstep(0.48, 0.60, p) * (1 - smoothstep(0.68, 0.78, p));
  const wCapsule = smoothstep(0.66, 0.78, p) * (1 - smoothstep(0.84, 0.94, p));
  const wShield = smoothstep(0.82, 0.93, p);

  const crossScale = clamp01(wHero * 0.95 + 0.14);
  const orbitSpread = wOrbit * 1.45;
  const ringScale = 0.62 + wLens * 0.86 + wPin * 0.35 + wShield * 0.42;
  const ringTiltX = wPin * 0.85 + wShield * 0.15;
  const capsuleFill = smoothstep(0.7, 0.88, p);
  const capsuleScaleY = 0.55 + wCapsule * 1.05;
  const shieldOpen = wShield;
  const heartbeatOpacity = clamp01(1 - smoothstep(0.16, 0.28, p) + wShield * 0.4);
  const pinDropOffsetY = -wPin * 0.68;

  const cameraX = Math.sin(p * Math.PI * 1.4) * 1.1;
  const cameraY = 0.35 - p * 0.55;
  const cameraZ = 6.4 - wLens * 0.6 + wCapsule * 0.4;

  return {
    crossScale,
    orbitSpread,
    ringScale,
    ringTiltX,
    capsuleFill,
    capsuleScaleY,
    shieldOpen,
    heartbeatOpacity,
    pinDropOffsetY,
    groupRotY: p * Math.PI * 1.65,
    cameraPos: [cameraX, cameraY, cameraZ],
  };
}
