import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Html, Lightformer, Line, OrbitControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { buildWayfindingRoute, resolveCorridorGraph } from "./spatialDataAdapter";

const BED_COLOR = {
  available: "#10b981",
  occupied: "#1e293b",
  reserved: "#3a5ba0",
  cleaning: "#f59e0b",
  maintenance: "#e11d48",
};

function makeSignageTexture(titleText, subtitleText) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#0a1220";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#14b8a6";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 56px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(titleText || "MEDICORE HMS").slice(0, 32).toUpperCase(), canvas.width / 2, 74);
  ctx.fillStyle = "#5eead4";
  ctx.font = "700 28px system-ui, -apple-system, sans-serif";
  ctx.fillText(String(subtitleText || "CLINICAL PAVILION & DIGITAL TWIN").slice(0, 48).toUpperCase(), canvas.width / 2, 134);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function FrameRateTracker({ onFps }) {
  const frames = useRef(0);
  const lastSample = useRef(0);
  useFrame(() => {
    const now = performance.now();
    if (!lastSample.current) {
      lastSample.current = now;
      return;
    }
    frames.current += 1;
    const elapsed = now - lastSample.current;
    if (elapsed >= 900) {
      const fps = Math.round((frames.current * 1000) / elapsed);
      frames.current = 0;
      lastSample.current = now;
      onFps?.(fps);
    }
  });
  return null;
}

function InstancedFacadeMullions({ positions, totalHeight }) {
  const meshRef = useRef(null);
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    positions.forEach(([x, z], idx) => {
      dummy.position.set(x, totalHeight / 2, z);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [positions, totalHeight]);

  if (!positions.length) return null;
  return (
    <instancedMesh ref={meshRef} args={[null, null, positions.length]} castShadow>
      <boxGeometry args={[0.24, totalHeight, 0.24]} />
      <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.28} />
    </instancedMesh>
  );
}

function CameraRig({ targetPosition, targetLookAt, reducedMotion }) {
  const { camera } = useThree();
  const controlsRef = useRef(null);
  const desiredPos = useMemo(() => new THREE.Vector3(...targetPosition), [targetPosition]);
  const desiredLook = useMemo(() => new THREE.Vector3(...targetLookAt), [targetLookAt]);

  useEffect(() => {
    if (reducedMotion && controlsRef.current) {
      camera.position.copy(desiredPos);
      controlsRef.current.target.copy(desiredLook);
      controlsRef.current.update();
    }
  }, [desiredPos, desiredLook, camera, reducedMotion]);

  useFrame((_, delta) => {
    if (reducedMotion || !controlsRef.current) return;
    const step = Math.min(1, delta * 3.5);
    camera.position.lerp(desiredPos, step * 0.4);
    controlsRef.current.target.lerp(desiredLook, step);
    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!reducedMotion}
      dampingFactor={0.07}
      minDistance={14}
      maxDistance={125}
      maxPolarAngle={Math.PI / 2 - 0.06}
    />
  );
}

function RoomWallsWithDoor({ width, depth, wallHeight, doorSide = "south", doorOffset = 0, isSelected }) {
  const doorW = Math.min(2.1, (doorSide === "east" || doorSide === "west" ? depth : width) * 0.42);
  const wallColor = isSelected ? "#0d9488" : "#cbd5e1";
  const sideColor = "#e2e8f0";

  const renderSegmentedHorizontal = (zPos, length, hasDoor) => {
    if (!hasDoor) {
      return (
        <mesh position={[0, wallHeight / 2, zPos]} castShadow>
          <boxGeometry args={[length, wallHeight, 0.18]} />
          <meshStandardMaterial color={wallColor} roughness={0.35} metalness={0.12} />
        </mesh>
      );
    }
    const clampedOffset = Math.max(-(length / 2 - doorW), Math.min(length / 2 - doorW, doorOffset));
    const leftLen = Math.max(0.4, length / 2 + clampedOffset - doorW / 2);
    const rightLen = Math.max(0.4, length / 2 - clampedOffset - doorW / 2);
    return (
      <group>
        <mesh position={[-length / 2 + leftLen / 2, wallHeight / 2, zPos]} castShadow>
          <boxGeometry args={[leftLen, wallHeight, 0.18]} />
          <meshStandardMaterial color={wallColor} roughness={0.35} metalness={0.12} />
        </mesh>
        <mesh position={[length / 2 - rightLen / 2, wallHeight / 2, zPos]} castShadow>
          <boxGeometry args={[rightLen, wallHeight, 0.18]} />
          <meshStandardMaterial color={wallColor} roughness={0.35} metalness={0.12} />
        </mesh>
        <mesh position={[clampedOffset, wallHeight - 0.25, zPos]}>
          <boxGeometry args={[doorW, 0.5, 0.22]} />
          <meshStandardMaterial color="#0f766e" roughness={0.3} metalness={0.2} />
        </mesh>
      </group>
    );
  };

  const renderSegmentedVertical = (xPos, length, hasDoor) => {
    if (!hasDoor) {
      return (
        <mesh position={[xPos, wallHeight / 2, 0]} castShadow>
          <boxGeometry args={[0.18, wallHeight, length]} />
          <meshStandardMaterial color={sideColor} roughness={0.4} />
        </mesh>
      );
    }
    const clampedOffset = Math.max(-(length / 2 - doorW), Math.min(length / 2 - doorW, doorOffset));
    const topLen = Math.max(0.4, length / 2 + clampedOffset - doorW / 2);
    const botLen = Math.max(0.4, length / 2 - clampedOffset - doorW / 2);
    return (
      <group>
        <mesh position={[xPos, wallHeight / 2, -length / 2 + topLen / 2]} castShadow>
          <boxGeometry args={[0.18, wallHeight, topLen]} />
          <meshStandardMaterial color={sideColor} roughness={0.4} />
        </mesh>
        <mesh position={[xPos, wallHeight / 2, length / 2 - botLen / 2]} castShadow>
          <boxGeometry args={[0.18, wallHeight, botLen]} />
          <meshStandardMaterial color={sideColor} roughness={0.4} />
        </mesh>
        <mesh position={[xPos, wallHeight - 0.25, clampedOffset]}>
          <boxGeometry args={[0.22, 0.5, doorW]} />
          <meshStandardMaterial color="#0f766e" roughness={0.3} metalness={0.2} />
        </mesh>
      </group>
    );
  };

  return (
    <group>
      {renderSegmentedHorizontal(-depth / 2 + 0.1, width, doorSide === "north")}
      {renderSegmentedHorizontal(depth / 2 - 0.1, width, doorSide === "south")}
      {renderSegmentedVertical(-width / 2 + 0.1, depth, doorSide === "west")}
      {renderSegmentedVertical(width / 2 - 0.1, depth, doorSide === "east")}
    </group>
  );
}

function RoomMesh({ room, floorY, isSelected, isOrigin, beds = [], showDigitalTwin, onSelect }) {
  const [hovered, setHovered] = useState(false);
  const pos = room.spatialPosition || { x: 0, z: 0, width: 8, depth: 6, doorSide: "south", doorOffset: 0 };
  const wallHeight = 2.6;
  const occupiedCount = beds.filter((b) => b.occupancyStatus === "occupied").length;

  const baseColor = isSelected
    ? "#0f766e"
    : isOrigin
      ? "#1d4ed8"
      : showDigitalTwin && beds.length > 0 && occupiedCount === beds.length
        ? "#1e293b"
        : hovered
          ? "#e2e8f0"
          : "#f8fafc";

  return (
    <group position={[pos.x, floorY + 0.18, pos.z]}>
      <RoundedBox
        args={[pos.width, 0.22, pos.depth]}
        radius={0.12}
        smoothness={2}
        receiveShadow
        castShadow
        onClick={(e) => { e.stopPropagation(); onSelect(room); }}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = "auto"; }}
      >
        <meshStandardMaterial color={baseColor} roughness={0.55} metalness={0.06} />
      </RoundedBox>

      <RoomWallsWithDoor
        width={Number(pos.width || 8)}
        depth={Number(pos.depth || 6)}
        wallHeight={wallHeight}
        doorSide={pos.doorSide || "south"}
        doorOffset={Number(pos.doorOffset || 0)}
        isSelected={isSelected}
      />

      {beds.slice(0, 6).map((bed, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = (col === 0 ? -1 : 1) * Math.min(pos.width * 0.24, 2.2);
        const bz = (row - 0.5) * 2.1;
        return (
          <mesh key={bed._id || idx} position={[bx, 0.42, bz]} castShadow>
            <boxGeometry args={[2.1, 0.45, 1.15]} />
            <meshStandardMaterial
              color={showDigitalTwin ? (BED_COLOR[bed.occupancyStatus] || "#64748b") : "#334155"}
              roughness={0.4}
            />
          </mesh>
        );
      })}

      {beds.length === 0 && (
        <mesh position={[0, 0.55, -0.4]} castShadow>
          <boxGeometry args={[Math.min(pos.width * 0.45, 3.2), 0.75, 1.1]} />
          <meshStandardMaterial color="#0f1b30" roughness={0.45} metalness={0.2} />
        </mesh>
      )}

      {(isSelected || hovered || isOrigin) && (
        <Html position={[0, wallHeight + 0.9, 0]} center distanceFactor={28}>
          <div className="pointer-events-none whitespace-nowrap rounded-md border border-slate-200 bg-navy-950 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">
            {isOrigin ? "ORIGIN · " : ""}{room.roomNumber} · {room.name}
            {showDigitalTwin && beds.length > 0 ? ` (${occupiedCount}/${beds.length} occ.)` : ""}
          </div>
        </Html>
      )}
    </group>
  );
}

export default function HospitalCanvasScene({
  blueprint,
  activeFloor = "all",
  selectedRoom = null,
  originRoom = null,
  onSelectRoom,
  showWayfinding = true,
  showDigitalTwin = false,
  explodedView = false,
  reducedMotion = false,
}) {
  const [fps, setFps] = useState(null);
  const facility = blueprint?.facility || {};
  const layout = facility.spatialLayout || {};
  const floorsCount = Number(facility.floorsCount || 3);
  const footprintW = Number(layout.footprintWidth || 68);
  const footprintD = Number(layout.footprintDepth || 42);
  const floorH = Number(layout.floorHeight || 4.4);
  const explodedGap = explodedView && activeFloor === "all" ? 3.2 : 0;
  const effectiveFloorH = floorH + explodedGap;

  const signageTexture = useMemo(
    () => makeSignageTexture(layout.exteriorSignage || facility.name || "MEDICORE HMS", blueprint?.hospital?.name || "Hospital Pavilion"),
    [layout.exteriorSignage, facility.name, blueprint?.hospital?.name],
  );

  const corridorGraph = useMemo(() => resolveCorridorGraph(facility), [facility]);

  const mullionPositions = useMemo(() => {
    const pts = [];
    const step = 10;
    for (let x = -footprintW / 2 + step; x <= footprintW / 2 - step; x += step) {
      pts.push([x, -footprintD / 2], [x, footprintD / 2]);
    }
    for (let z = -footprintD / 2 + step; z <= footprintD / 2 - step; z += step) {
      pts.push([-footprintW / 2, z], [footprintW / 2, z]);
    }
    return pts;
  }, [footprintW, footprintD]);

  const bedsByRoom = useMemo(() => {
    const map = {};
    (blueprint?.beds || []).forEach((b) => {
      const k = String(b.roomId);
      map[k] = map[k] || [];
      map[k].push(b);
    });
    return map;
  }, [blueprint?.beds]);

  const floorNumbers = useMemo(
    () => Array.from({ length: floorsCount }, (_, i) => i + 1),
    [floorsCount],
  );

  const visibleFloors = activeFloor === "all"
    ? floorNumbers
    : floorNumbers.filter((f) => f <= Number(activeFloor));

  const wayfinding = useMemo(
    () => (showWayfinding && selectedRoom ? buildWayfindingRoute(selectedRoom, floorH, facility, originRoom, explodedGap) : { points: [] }),
    [showWayfinding, selectedRoom, floorH, facility, originRoom, explodedGap],
  );

  const cameraTarget = useMemo(() => {
    if (explodedView && activeFloor === "all") {
      return { pos: [54, 38 + explodedGap * 1.6, 62], look: [0, (floorsCount * effectiveFloorH) / 2.4, 0] };
    }
    if (selectedRoom) {
      const fy = (Number(selectedRoom.floorNumber || 1) - 1) * effectiveFloorH;
      const p = selectedRoom.spatialPosition || { x: 0, z: 0 };
      return {
        pos: [p.x + 18, fy + 16, p.z + 22],
        look: [p.x, fy + 1.2, p.z],
      };
    }
    if (activeFloor !== "all") {
      const fy = (Number(activeFloor) - 1) * effectiveFloorH;
      return { pos: [0, fy + 34, 42], look: [0, fy + 1, 0] };
    }
    return { pos: [48, 32 + explodedGap * 1.4, 54], look: [0, (floorsCount * effectiveFloorH) / 2.6, 0] };
  }, [selectedRoom, activeFloor, effectiveFloorH, floorsCount, explodedGap]);

  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-card border border-slate-200 bg-slate-900">
      <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-2 rounded-full bg-slate-950/85 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        <span>WebGL · {(blueprint?.rooms || []).length} rooms</span>
        {fps != null && <span className="text-teal-300">· {fps} FPS</span>}
      </div>

      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [48, 32, 54], fov: 42, near: 0.5, far: 300 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <FrameRateTracker onFps={setFps} />
        <color attach="background" args={["#0d1627"]} />
        <fog attach="fog" args={["#0d1627", 95, 240]} />

        <hemisphereLight args={["#e2e8f0", "#1e293b", 0.55]} />
        <directionalLight
          position={[45, 65, 38]}
          intensity={1.65}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-55}
          shadow-camera-right={55}
          shadow-camera-top={55}
          shadow-camera-bottom={-55}
        />

        <Environment resolution={128}>
          <Lightformer form="rect" intensity={1.8} position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[30, 30, 1]} color="#f8fafc" />
          <Lightformer form="rect" intensity={1.1} position={[-20, 6, 15]} rotation={[0, Math.PI / 3, 0]} scale={[18, 8, 1]} color="#ccfbf1" />
        </Environment>

        {/* Campus ground plinth & arrival driveway */}
        <mesh position={[0, -0.35, 0]} receiveShadow>
          <boxGeometry args={[footprintW + 28, 0.7, footprintD + 28]} />
          <meshStandardMaterial color="#182336" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.02, footprintD / 2 + 7]} receiveShadow>
          <boxGeometry args={[footprintW + 12, 0.08, 7]} />
          <meshStandardMaterial color="#24324a" roughness={0.85} />
        </mesh>

        {/* Main Entrance Canopy + MediCore Exterior Signage */}
        <group position={[2, 3.2, footprintD / 2 + 2.5]}>
          <mesh castShadow>
            <boxGeometry args={[18, 0.45, 5.2]} />
            <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.5} />
          </mesh>
          {signageTexture && (
            <mesh position={[0, 0.85, 2.55]}>
              <planeGeometry args={[14, 2.3]} />
              <meshBasicMaterial map={signageTexture} />
            </mesh>
          )}
        </group>

        {/* Emergency ambulance canopy wing (left exterior) */}
        <group position={[-footprintW / 2 - 4.5, 2.2, -8]}>
          <mesh castShadow>
            <boxGeometry args={[9, 0.45, 11]} />
            <meshStandardMaterial color="#991b1b" roughness={0.4} metalness={0.35} />
          </mesh>
          <mesh position={[-3.8, -1.1, 4.5]}>
            <cylinderGeometry args={[0.25, 0.25, 2.2, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[-3.8, -1.1, -4.5]}>
            <cylinderGeometry args={[0.25, 0.25, 2.2, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>

        {/* Structural corner steel columns + Instanced facade mullions */}
        {[
          [-footprintW / 2, -footprintD / 2],
          [footprintW / 2, -footprintD / 2],
          [-footprintW / 2, footprintD / 2],
          [footprintW / 2, footprintD / 2],
        ].map(([cx, cz], idx) => (
          <mesh key={idx} position={[cx, (floorsCount * effectiveFloorH) / 2, cz]} castShadow>
            <boxGeometry args={[0.9, floorsCount * effectiveFloorH + 0.6, 0.9]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
        <InstancedFacadeMullions positions={mullionPositions} totalHeight={floorsCount * effectiveFloorH} />

        {/* Floors, corridor strips, department zones, rooms, and curtain-wall exterior */}
        {visibleFloors.map((floorNum) => {
          const floorY = (floorNum - 1) * effectiveFloorH;
          const isCurrentTopOrActive = activeFloor === "all" || Number(activeFloor) === floorNum;
          const floorDepts = (blueprint?.departments || []).filter((d) => Number(d.floorNumber) === floorNum);
          const floorRooms = (blueprint?.rooms || []).filter((r) => Number(r.floorNumber) === floorNum);
          const floorNodes = corridorGraph.nodes.filter((n) => Number(n.floorNumber) === floorNum);
          const floorNodeIds = new Set(floorNodes.map((n) => n.id));
          const floorEdges = corridorGraph.edges.filter((e) => floorNodeIds.has(e.from) && floorNodeIds.has(e.to));

          return (
            <group key={floorNum}>
              <mesh position={[0, floorY, 0]} receiveShadow castShadow>
                <boxGeometry args={[footprintW, 0.35, footprintD]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.75} metalness={0.05} />
              </mesh>

              {/* Central elevator & stair core */}
              <mesh position={[-2, floorY + floorH / 2, 0]} castShadow>
                <boxGeometry args={[5.5, floorH - 0.3, 5.5]} />
                <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.25} />
              </mesh>

              {/* Configured Corridor Walkways */}
              {floorEdges.map((edge, idx) => {
                const a = floorNodes.find((n) => n.id === edge.from);
                const b = floorNodes.find((n) => n.id === edge.to);
                if (!a || !b) return null;
                const cx = (a.x + b.x) / 2;
                const cz = (a.z + b.z) / 2;
                const len = Math.hypot(b.x - a.x, b.z - a.z);
                const ang = Math.atan2(b.x - a.x, b.z - a.z);
                return (
                  <mesh key={idx} position={[cx, floorY + 0.19, cz]} rotation={[0, ang, 0]} receiveShadow>
                    <boxGeometry args={[2.6, 0.03, len + 0.8]} />
                    <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
                  </mesh>
                );
              })}

              {(activeFloor === "all" || !isCurrentTopOrActive) && !explodedView && (
                <mesh position={[0, floorY + floorH / 2, 0]}>
                  <boxGeometry args={[footprintW - 0.4, floorH - 0.5, footprintD - 0.4]} />
                  <meshStandardMaterial
                    color="#7dd3fc"
                    transparent
                    opacity={0.14}
                    roughness={0.12}
                    metalness={0.1}
                    depthWrite={false}
                  />
                </mesh>
              )}

              {floorDepts.map((dept) => {
                const z = dept.spatialZone || { x: 0, z: 0, width: 18, depth: 14, colorHex: "#0f766e" };
                return (
                  <mesh key={dept._id} position={[z.x, floorY + 0.19, z.z]} receiveShadow>
                    <boxGeometry args={[z.width, 0.04, z.depth]} />
                    <meshStandardMaterial color={z.colorHex || "#0f766e"} transparent opacity={0.22} />
                  </mesh>
                );
              })}

              {floorRooms.map((room) => (
                <RoomMesh
                  key={room._id}
                  room={room}
                  floorY={floorY}
                  beds={bedsByRoom[String(room._id)] || []}
                  isSelected={String(selectedRoom?._id) === String(room._id)}
                  isOrigin={String(originRoom?._id) === String(room._id)}
                  showDigitalTwin={showDigitalTwin}
                  onSelect={onSelectRoom}
                />
              ))}
            </group>
          );
        })}

        {activeFloor === "all" && (
          <group position={[0, floorsCount * effectiveFloorH, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[footprintW + 0.8, 0.55, footprintD + 0.8]} />
              <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.45} />
            </mesh>
            <mesh position={[footprintW * 0.25, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[3.4, 4.1, 32]} />
              <meshStandardMaterial color="#facc15" />
            </mesh>
          </group>
        )}

        {wayfinding.points.length >= 2 && (
          <Line points={wayfinding.points} color="#14b8a6" lineWidth={3.5} />
        )}

        <CameraRig
          targetPosition={cameraTarget.pos}
          targetLookAt={cameraTarget.look}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
}
