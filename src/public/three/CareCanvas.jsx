import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import CareCore from "./CareCore";
import PosterFallback from "./PosterFallback";
import { useWebGLSupport } from "./useWebGLSupport";
import { usePrefersReducedMotion } from "../motion/presets";

export default function CareCanvas({ stage = "hero", progress = 0, className = "" }) {
  const containerRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const { canRender3D, isTouchDevice, onContextLost, onContextRestored } = useWebGLSupport();
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(() => (typeof document === "undefined" ? true : !document.hidden));

  useEffect(() => {
    const handleVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || !containerRef.current) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((e) => e.isIntersecting));
      },
      { threshold: 0.05 },
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const shouldRenderScene = canRender3D && !reducedMotion;
  const activeLoop = shouldRenderScene && inView && tabVisible;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {shouldRenderScene ? (
        <Canvas
          dpr={[1, 1.5]}
          frameloop={activeLoop ? "always" : "never"}
          camera={{ position: [0, 0.35, 6.4], fov: 40, near: 0.1, far: 100 }}
          gl={{ alpha: true, antialias: !isTouchDevice, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }}
          onCreated={({ gl }) => {
            const el = gl.domElement;
            el.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              onContextLost();
            });
            el.addEventListener("webglcontextrestored", onContextRestored);
          }}
        >
          <ambientLight intensity={0.85} />
          <directionalLight position={[5, 7, 6]} intensity={1.7} color="#ffffff" />
          <directionalLight position={[-5, -3, 4]} intensity={0.9} color="#35c4c0" />
          <pointLight position={[0, 3, -3]} intensity={1.1} color="#3a5ba0" />
          <CareCore
            stage={stage}
            progress={progress}
            reducedMotion={reducedMotion}
            isTouchDevice={isTouchDevice}
            simpleMaterial={isTouchDevice}
          />
        </Canvas>
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <PosterFallback stage={stage} />
        </div>
      )}
    </div>
  );
}
