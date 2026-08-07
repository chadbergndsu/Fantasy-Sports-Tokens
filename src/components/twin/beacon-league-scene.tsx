import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float, Text } from "@react-three/drei";
import type { Group, Mesh } from "three";
import {
  hrTowerHeight,
  weekBombScale,
  type TwinSceneState,
  type TwinSidePillar,
  type TwinStandingPad,
} from "@/lib/fantasy/twin";

const CHAD_COLOR = "#ff6b5b";
const JOHN_COLOR = "#3d7ea6";
const INK = "#1a2744";
const CREAM = "#fff6e8";
const GRASS = "#6fad4e";
const DIRT = "#c4a574";

function Lighthouse({ intensity }: { intensity: number }) {
  const lamp = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!lamp.current) return;
    const pulse = 0.65 + Math.sin(clock.elapsedTime * (1.2 + intensity * 2)) * 0.35;
    lamp.current.scale.setScalar(0.85 + intensity * 0.4 * pulse);
  });

  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <cylinderGeometry args={[1.4, 1.55, 0.16, 24]} />
        <meshStandardMaterial color="#8bb8d4" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.72, 3.2, 16]} />
        <meshStandardMaterial color={CREAM} roughness={0.7} />
      </mesh>
      {/* red bands */}
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.73, 0.73, 0.35, 16]} />
        <meshStandardMaterial color={CHAD_COLOR} roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.1, 0]}>
        <cylinderGeometry args={[0.58, 0.58, 0.35, 16]} />
        <meshStandardMaterial color={CHAD_COLOR} roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.35, 0]} castShadow>
        <cylinderGeometry args={[0.78, 0.62, 0.35, 16]} />
        <meshStandardMaterial color={INK} roughness={0.5} />
      </mesh>
      <mesh ref={lamp} position={[0, 3.85, 0]}>
        <sphereGeometry args={[0.42, 24, 24]} />
        <meshStandardMaterial
          color="#ffe08a"
          emissive="#ffb347"
          emissiveIntensity={0.4 + intensity * 1.8}
          roughness={0.25}
        />
      </mesh>
      <mesh position={[0, 4.35, 0]} castShadow>
        <coneGeometry args={[0.55, 0.7, 16]} />
        <meshStandardMaterial color={INK} roughness={0.55} />
      </mesh>
      <pointLight
        position={[0, 3.9, 0]}
        color="#ffd27a"
        intensity={2 + intensity * 6}
        distance={14}
      />
    </group>
  );
}

function DiamondField() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[9.5, 48]} />
        <meshStandardMaterial color={GRASS} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]} position={[0, 0.02, 1.2]} receiveShadow>
        <planeGeometry args={[5.2, 5.2]} />
        <meshStandardMaterial color={DIRT} roughness={1} />
      </mesh>
      <mesh position={[0, 0.06, 1.2]}>
        <cylinderGeometry args={[0.28, 0.28, 0.08, 16]} />
        <meshStandardMaterial color={CREAM} />
      </mesh>
    </group>
  );
}

function HrBombs({ count, color, x }: { count: number; color: string; x: number }) {
  const n = Math.min(8, Math.max(0, Math.round(count)));
  const bombs = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => ({
        y: 1.4 + i * 0.55,
        phase: i * 0.7,
      })),
    [n],
  );
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.rotation.y = clock.elapsedTime * 0.35;
  });
  if (n === 0) return null;
  return (
    <group ref={group} position={[x, 0, 0]}>
      {bombs.map((b, i) => (
        <Float key={i} speed={1.4 + b.phase * 0.1} floatIntensity={0.35} rotationIntensity={0.4}>
          <mesh position={[0.85, b.y, 0]} castShadow>
            <sphereGeometry args={[0.22, 16, 16]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={0.25}
              roughness={0.35}
            />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

function SideTower({
  side,
  x,
  color,
  leading,
}: {
  side: TwinSidePillar;
  x: number;
  color: string;
  leading: boolean;
}) {
  const height = hrTowerHeight(side.seasonHrs);
  const bombScale = weekBombScale(side.weekHrs);
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <boxGeometry args={[1.15, height, 1.15]} />
        <meshStandardMaterial
          color={color}
          roughness={0.55}
          emissive={leading ? color : "#000000"}
          emissiveIntensity={leading ? 0.22 : 0}
        />
      </mesh>
      <mesh position={[0, height + 0.18, 0]} castShadow>
        <boxGeometry args={[1.35, 0.28, 1.35]} />
        <meshStandardMaterial color={INK} roughness={0.5} />
      </mesh>
      {/* ready ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[0.85, 1.05, 28]} />
        <meshStandardMaterial
          color={side.ready ? "#ffe08a" : "#7a8aa8"}
          emissive={side.ready ? "#ffb347" : "#000000"}
          emissiveIntensity={side.ready ? 0.35 : 0}
        />
      </mesh>
      <HrBombs count={Math.max(side.weekHrs, bombScale > 0 ? 1 : 0)} color={CREAM} x={0} />
      <Text
        position={[0, height + 0.7, 0]}
        fontSize={0.38}
        color={INK}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.02}
        outlineColor={CREAM}
      >
        {side.label}
      </Text>
      <Text
        position={[0, height + 1.15, 0]}
        fontSize={0.28}
        color={INK}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.015}
        outlineColor={CREAM}
      >
        {`${side.seasonHrs} HR · W${side.weekWins}`}
      </Text>
    </group>
  );
}

function StandingPads({ pads }: { pads: TwinStandingPad[] }) {
  const shown = pads.slice(0, 10);
  return (
    <group>
      {shown.map((pad, i) => {
        const angle = (i / shown.length) * Math.PI * 2 - Math.PI / 2;
        const radius = 6.2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const h = 0.35 + pad.strength * 1.8;
        return (
          <group key={pad.teamId} position={[x, 0, z]}>
            <mesh position={[0, h / 2, 0]} castShadow>
              <cylinderGeometry args={[0.45, 0.55, h, 12]} />
              <meshStandardMaterial
                color={pad.inPlayoffs ? "#7ec8f0" : "#a8b8d0"}
                roughness={0.65}
                emissive={pad.place === 1 ? "#ffe08a" : "#000000"}
                emissiveIntensity={pad.place === 1 ? 0.3 : 0}
              />
            </mesh>
            <Text
              position={[0, h + 0.35, 0]}
              fontSize={0.2}
              color={INK}
              anchorX="center"
              anchorY="middle"
              outlineWidth={0.012}
              outlineColor={CREAM}
              maxWidth={1.6}
            >
              {`${pad.place}. ${pad.ownerName}`}
            </Text>
          </group>
        );
      })}
    </group>
  );
}

export function BeaconLeagueScene({ state }: { state: TwinSceneState }) {
  const chad = state.sides.find((s) => s.id === "chad");
  const john = state.sides.find((s) => s.id === "john");

  return (
    <group>
      <DiamondField />
      <Lighthouse intensity={state.beaconIntensity} />
      {chad && (
        <SideTower
          side={chad}
          x={-3.6}
          color={CHAD_COLOR}
          leading={state.leaderId === "chad"}
        />
      )}
      {john && (
        <SideTower
          side={john}
          x={3.6}
          color={JOHN_COLOR}
          leading={state.leaderId === "john"}
        />
      )}
      {state.pads.length > 0 && <StandingPads pads={state.pads} />}
      <Text
        position={[0, 5.4, 0]}
        fontSize={0.42}
        color={INK}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.025}
        outlineColor={CREAM}
      >
        {state.title}
      </Text>
    </group>
  );
}
