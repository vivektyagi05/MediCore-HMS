import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { computeCareCorePose } from "./stages/coreMorphTargets";

const STAGE_PROGRESS_DEFAULTS = {
  hero: 0.08,
  specialties: 0.27,
  doctors: 0.45,
  coverage: 0.63,
  booking: 0.8,
  trust: 0.94,
};

export default function CareCore({
  stage = "hero",
  progress,
  reducedMotion = false,
  isTouchDevice = false,
  simpleMaterial = false,
}) {
  const rootRef = useRef(null);
  const crossRef = useRef(null);
  const nodesRef = useRef(null);
  const ringRef = useRef(null);
  const pinRef = useRef(null);
  const capsuleRef = useRef(null);
  const capsuleFillRef = useRef(null);
  const shieldRef = useRef(null);
  const pulseRef = useRef(null);

  const smoothState = useRef({ rotX: 0, rotY: 0, p: 0.08 });

  const normalizedProgress = progress !== undefined ? progress : (STAGE_PROGRESS_DEFAULTS[stage] ?? 0.08);

  const heartbeatPoints = useMemo(
    () => [
      new THREE.Vector3(-1.45, 0, 0.22),
      new THREE.Vector3(-0.65, 0, 0.22),
      new THREE.Vector3(-0.4, 0.44, 0.22),
      new THREE.Vector3(-0.15, -0.52, 0.22),
      new THREE.Vector3(0.16, 0.56, 0.22),
      new THREE.Vector3(0.38, -0.22, 0.22),
      new THREE.Vector3(0.56, 0, 0.22),
      new THREE.Vector3(1.45, 0, 0.22),
    ],
    [],
  );

  const heartbeatCurve = useMemo(() => new THREE.CatmullRomCurve3(heartbeatPoints), [heartbeatPoints]);

  const glassMaterialProps = simpleMaterial
    ? {
        color: "#d4e6fb",
        roughness: 0.18,
        metalness: 0.08,
        transparent: true,
        opacity: 0.72,
      }
    : {
        color: "#dcebfb",
        transmission: 0.68,
        roughness: 0.12,
        metalness: 0.04,
        ior: 1.42,
        thickness: 1.25,
        clearcoat: 0.85,
        clearcoatRoughness: 0.1,
      };

  const renderGlassMaterial = () =>
    simpleMaterial ? <meshStandardMaterial {...glassMaterialProps} /> : <meshPhysicalMaterial {...glassMaterialProps} />;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const lerpFactor = reducedMotion ? 1 : 1 - Math.exp(-5.5 * dt);
    smoothState.current.p = THREE.MathUtils.lerp(smoothState.current.p, normalizedProgress, lerpFactor);
    const pose = computeCareCorePose(smoothState.current.p);

    const pointerX = isTouchDevice || reducedMotion ? 0 : state.pointer.x * 0.26;
    const pointerY = isTouchDevice || reducedMotion ? 0 : state.pointer.y * 0.18;
    const idleFloat = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.75) * 0.09;
    const idleSpin = reducedMotion ? 0 : state.clock.elapsedTime * 0.16;

    if (rootRef.current) {
      rootRef.current.position.y = idleFloat;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        pose.groupRotY * 0.35 + pointerX + idleSpin,
        lerpFactor,
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, -pointerY, lerpFactor);
    }

    if (crossRef.current) {
      crossRef.current.scale.setScalar(pose.crossScale);
      crossRef.current.visible = pose.crossScale > 0.05;
    }

    if (nodesRef.current) {
      const children = nodesRef.current.children;
      const spread = pose.orbitSpread;
      for (let i = 0; i < children.length; i += 1) {
        const angle = (i / children.length) * Math.PI * 2 + state.clock.elapsedTime * (reducedMotion ? 0 : 0.45);
        const radius = 0.55 + spread * 1.15;
        children[i].position.set(Math.cos(angle) * radius, Math.sin(angle * 1.2) * (0.28 + spread * 0.55), Math.sin(angle) * radius * 0.65);
        children[i].scale.setScalar(0.18 + Math.min(0.4, spread * 0.28));
      }
      nodesRef.current.visible = spread > 0.04;
    }

    if (ringRef.current) {
      ringRef.current.scale.setScalar(pose.ringScale);
      ringRef.current.rotation.x = pose.ringTiltX;
    }

    if (pinRef.current) {
      pinRef.current.position.y = pose.pinDropOffsetY;
      pinRef.current.scale.setScalar(0.2 + Math.abs(pose.pinDropOffsetY) * 1.1);
      pinRef.current.visible = Math.abs(pose.pinDropOffsetY) > 0.05;
    }

    if (capsuleRef.current && capsuleFillRef.current) {
      capsuleRef.current.scale.set(0.85, pose.capsuleScaleY, 0.85);
      capsuleRef.current.visible = pose.capsuleScaleY > 0.62;
      capsuleFillRef.current.scale.set(1, Math.max(0.1, pose.capsuleFill), 1);
    }

    if (shieldRef.current) {
      shieldRef.current.scale.setScalar(0.2 + pose.shieldOpen * 1.05);
      shieldRef.current.visible = pose.shieldOpen > 0.06;
    }

    if (pulseRef.current) {
      pulseRef.current.visible = pose.heartbeatOpacity > 0.06;
      pulseRef.current.scale.setScalar(0.8 + pose.heartbeatOpacity * 0.22);
    }

    if (!reducedMotion) {
      state.camera.position.lerp(new THREE.Vector3(...pose.cameraPos), lerpFactor * 0.45);
      state.camera.lookAt(0, 0, 0);
    }
  });

  return (
    <group ref={rootRef}>
      {/* Primary Glass Medical Cross */}
      <group ref={crossRef}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.72, 2.35, 0.48]} />
          {renderGlassMaterial()}
        </mesh>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.35, 0.72, 0.48]} />
          {renderGlassMaterial()}
        </mesh>
      </group>

      {/* Heartbeat Pulse Ribbon */}
      <mesh ref={pulseRef}>
        <tubeGeometry args={[heartbeatCurve, 44, 0.055, 10, false]} />
        <meshStandardMaterial color="#35c4c0" emissive="#25b3af" emissiveIntensity={0.75} roughness={0.22} />
      </mesh>

      {/* Orbiting Specialty Nodes */}
      <group ref={nodesRef}>
        {[0, 1, 2, 3, 4].map((idx) => (
          <mesh key={idx}>
            <icosahedronGeometry args={[0.42, 1]} />
            {idx === 0 ? (
              <meshStandardMaterial color="#35c4c0" emissive="#1c8b88" emissiveIntensity={0.45} roughness={0.18} />
            ) : (
              renderGlassMaterial()
            )}
          </mesh>
        ))}
      </group>

      {/* Focus Lens / Ring (Doctors & Coverage Horizon) */}
      <group ref={ringRef}>
        <mesh>
          <torusGeometry args={[1.42, 0.09, 20, 64]} />
          <meshStandardMaterial color="#3a5ba0" metalness={0.35} roughness={0.22} transparent opacity={0.85} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.05, 0.05, 16, 48]} />
          <meshStandardMaterial color="#35c4c0" emissive="#1c8b88" emissiveIntensity={0.35} roughness={0.25} />
        </mesh>
      </group>

      {/* Map Pin Beacon Stem */}
      <mesh ref={pinRef}>
        <coneGeometry args={[0.46, 1.1, 24]} />
        <meshStandardMaterial color="#35c4c0" emissive="#0c7875" emissiveIntensity={0.45} roughness={0.24} />
      </mesh>

      {/* Booking Step-Filling Glass Capsule */}
      <group ref={capsuleRef}>
        <mesh>
          <capsuleGeometry args={[0.56, 1.15, 12, 24]} />
          {renderGlassMaterial()}
        </mesh>
        <mesh ref={capsuleFillRef} position={[0, -0.25, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 1.0, 20]} />
          <meshStandardMaterial color="#35c4c0" emissive="#1e9c98" emissiveIntensity={0.55} roughness={0.25} />
        </mesh>
      </group>

      {/* Protected Care Shield & Subtle Gold Collar */}
      <group ref={shieldRef}>
        <mesh>
          <octahedronGeometry args={[1.18, 0]} />
          {renderGlassMaterial()}
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.28, 0.032, 12, 48]} />
          <meshStandardMaterial color="#cba135" metalness={0.75} roughness={0.28} />
        </mesh>
      </group>
    </group>
  );
}
