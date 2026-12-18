import { Canvas } from "@react-three/fiber";
import CareCore from "./CareCore";
import PosterFallback from "./PosterFallback";
import { useWebGLSupport } from "./useWebGLSupport";
import { usePrefersReducedMotion } from "../motion/presets";

export default function CareMiniCore({ stage = "hero" }) {
  const reducedMotion = usePrefersReducedMotion();
  const { canRender3D, isTouchDevice, onContextLost } = useWebGLSupport();

  if (!canRender3D || reducedMotion || isTouchDevice) {
    return <PosterFallback stage={stage} compact />;
  }

  return (
    <div className="h-44 w-44" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.25, 5.4], fov: 40 }}
        gl={{ alpha: true, antialias: true }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            onContextLost();
          });
        }}
      >
        <ambientLight intensity={0.9} />
        <directionalLight position={[4, 6, 5]} intensity={1.5} color="#ffffff" />
        <directionalLight position={[-4, -2, 3]} intensity={0.85} color="#35c4c0" />
        <CareCore stage={stage} simpleMaterial />
      </Canvas>
    </div>
  );
}
