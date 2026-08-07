import { Canvas } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Sky } from "@react-three/drei";
import type { TwinSceneState } from "@/lib/fantasy/twin";
import { BeaconLeagueScene } from "./beacon-league-scene";

export function BeaconTwinCanvas({
  state,
  className,
}: {
  state: TwinSceneState;
  className?: string;
}) {
  return (
    <div className={className}>
      <Canvas
        camera={{ position: [8.5, 6.5, 9.5], fov: 42, near: 0.1, far: 80 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: false }}
        style={{ touchAction: "none" }}
      >
        <color attach="background" args={["#c8e8f8"]} />
        <fog attach="fog" args={["#c8e8f8", 18, 42]} />
        <Sky
          sunPosition={[8, 12, 4]}
          turbidity={4}
          rayleigh={1.2}
          mieCoefficient={0.01}
        />
        <ambientLight intensity={0.55} />
        <directionalLight
          castShadow
          position={[6, 10, 4]}
          intensity={1.15}
          shadow-mapSize={[1024, 1024]}
        />
        <hemisphereLight args={["#b8e4ff", "#7a9a4a", 0.35]} />
        <BeaconLeagueScene state={state} />
        <ContactShadows
          position={[0, 0.01, 0]}
          opacity={0.35}
          scale={28}
          blur={2.2}
          far={12}
        />
        <OrbitControls
          makeDefault
          enablePan={false}
          minPolarAngle={0.35}
          maxPolarAngle={1.35}
          minDistance={7}
          maxDistance={18}
          target={[0, 1.6, 0]}
        />
      </Canvas>
    </div>
  );
}

export default BeaconTwinCanvas;
