import { useStoryFrame } from '../../storyTime';
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';

import { Ball, Box, cached, canvasTex, Cyl, plankTex, studTex, V3 } from '../kit';
import { House, HouseVariant, Playground, School, Shop } from '../town/buildings';
import { Bench, Car, Hydrant, PineTree, RoundTree, StreetLamp, StreetSign, TrafficLight, TrashCan, BusStop } from '../town/props';
import { ExteriorLocation } from '../town/TownMap';

/**
 * TOWN MAP V3 — "Bayview", a sunny seaside town.
 *
 * Zone brief (see vault: Zone and Biome Art Direction):
 *   Identity: "A sunny harbour town where the sea is always in view."
 *   Silhouette: lighthouse, Ferris wheel on the pier, windmill on the green hills, palms.
 *   Colour: turquoise sea, warm sand, pastel houses; accent = coral red.
 *   Light: low warm golden sun from the west, gradient sky dome, soft haze.
 *   Ambient life: drifting clouds, gulls, sailing boats, turning wheel + windmill,
 *   lighthouse beam, fountain, swaying palms, moving water.
 *   Not this: grey cliffs/mesas, autumn trees, flat cyan sky.
 *
 *   World layout (top view, +X east, +Z south):
 *
 *          ~~ green hills + windmill (z -150) ~~
 *   yellow(-105) white(-80) blue(-55)  shop(-25) | H |   SCHOOL (36,-32)          ~ sea ~
 *   ============== MAIN STREET (z 0) ============+ a +==================== promenade | lighthouse
 *   green(-85)   red(-55)     fountain plaza(-25)| r |   playground (40,22)        |  (125,-25)
 *   ~~~~~~~~~~~~~~~~ boardwalk + beach (z 40..66) ~~~~~~~~ pier -> Ferris wheel (40,112)
 *                                  ~ sea ~
 */

export const HOUSE_POSITIONS_V3: Record<HouseVariant, { x: number; side: 'north' | 'south' }> = {
  yellow: { x: -105, side: 'north' },
  white: { x: -80, side: 'north' },
  blue: { x: -55, side: 'north' },
  red: { x: -55, side: 'south' },
  green: { x: -85, side: 'south' },
};

export function anchorForV3(location: ExteriorLocation, variant: HouseVariant = 'blue'): { p: V3; yaw: number } {
  switch (location) {
    case 'town_overview':
      return { p: [10, 0, 10], yaw: 0 };
    case 'street':
      return { p: [-48, 0.2, -7], yaw: 0 };
    case 'crossroads':
      return { p: [0, 0, -6], yaw: 0 };
    case 'school_exterior':
      return { p: [36, 0, -12], yaw: 0 };
    case 'shop':
      return { p: [-25, 0.2, -7], yaw: 0 };
    case 'playground':
      return { p: [40, 0, 22], yaw: Math.PI };
    case 'house': {
      const h = HOUSE_POSITIONS_V3[variant];
      return h.side === 'north' ? { p: [h.x, 0, -13], yaw: 0 } : { p: [h.x, 0, 13], yaw: Math.PI };
    }
  }
}

const ROAD_HALF = 5;
const WALK = 4;
const WALK_H = 0.2;
const X_MIN = -170;
const X_EAST = 76; // Main St ends at the promenade
const Z_NORTH = -180;
const Z_SHORE = 44; // land -> beach
const AVE_X = 0; // Harbor Ave
const AVE_END = 40;
const PIER_X = 40;

// ---------------------------------------------------------------------------
// Sky + sea
// ---------------------------------------------------------------------------

const skyTex = (night: boolean) =>
  cached(`v3sky:${night}`, () =>
    canvasTex(64, 512, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      const stops = night
        ? ['#050816', '#0F1A3D', '#24306B', '#3B3F7A']
        : ['#1E6FD9', '#4AA3F0', '#9AD5FA', '#E3F6FF'];
      g.addColorStop(0, stops[0]);
      g.addColorStop(0.22, stops[0]);
      g.addColorStop(0.38, stops[1]);
      g.addColorStop(0.47, stops[2]);
      g.addColorStop(0.5, stops[3]);
      g.addColorStop(1, stops[3]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 512);
      if (night) {
        let seed = 7;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
        ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 160; i++) ctx.fillRect(rnd() * 64, rnd() * 220, rnd() < 0.15 ? 1.6 : 0.8, 0.8);
      }
    })
  );

/** Gradient sky sphere that follows the camera (never clipped, never fogged). */
export const SkyDome: React.FC<{ night?: boolean }> = ({ night = false }) => {
  const { camera } = useThree();
  return (
    <mesh position={camera.position.toArray() as V3} renderOrder={-1}>
      <sphereGeometry args={[450, 32, 16]} />
      <meshBasicMaterial map={skyTex(night)} side={THREE.BackSide} fog={false} depthWrite={false} />
    </mesh>
  );
};

const waterTex = () =>
  cached('v3water', () =>
    canvasTex(
      256,
      256,
      (ctx) => {
        ctx.fillStyle = '#1BB5CC';
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = 'rgba(190,245,250,0.55)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        let seed = 3;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
        for (let i = 0; i < 26; i++) {
          const x = rnd() * 256;
          const y = rnd() * 256;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + 9, y - 5, x + 18, y);
          ctx.quadraticCurveTo(x + 27, y + 5, x + 36, y);
          ctx.stroke();
        }
      },
      [90, 90]
    )
  );

const Sea: React.FC<{ t: number }> = ({ t }) => {
  const water = waterTex();
  water.offset.set(t * 0.004, t * 0.009);
  const foam = 0.5 + Math.sin(t * 1.6) * 0.5;
  return (
    <group>
      <mesh position={[0, -0.55, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1400, 1400]} />
        <meshStandardMaterial map={water} roughness={0.12} metalness={0.15} />
      </mesh>
      {/* shallow turquoise band + breaking foam at the beach edge */}
      <mesh position={[(X_MIN + 92) / 2, -0.5, 70 + foam * 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[92 - X_MIN + 40, 8]} />
        <meshStandardMaterial color="#5EEAD4" transparent opacity={0.55} roughness={0.2} />
      </mesh>
      <Box p={[(X_MIN + 92) / 2, -0.42, 66.4 + foam * 0.5]} s={[92 - X_MIN, 0.06, 0.9]} c="#F0FDFA" opacity={0.85} receive={false} />
      <Box p={[92.4 + foam * 0.5, -0.42, (Z_NORTH + 66) / 2]} s={[0.9, 0.06, 66 - Z_NORTH]} c="#F0FDFA" opacity={0.85} receive={false} />
    </group>
  );
};

const Ground: React.FC = () => {
  const grass = studTex('#7BD861', '#5DBB46', 120, 110);
  const sand = studTex('#F6DFA4', '#E8C97E', 130, 12);
  const sandV = studTex('#F6DFA4', '#E8C97E', 8, 120);
  return (
    <group>
      <mesh position={[(X_MIN + 78) / 2, 0, (Z_NORTH + Z_SHORE) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[78 - X_MIN, Z_SHORE - Z_NORTH]} />
        <meshStandardMaterial map={grass} roughness={0.9} />
      </mesh>
      {/* south beach + east beach */}
      <Box p={[(X_MIN + 92) / 2, -0.35, (Z_SHORE + 66) / 2]} s={[92 - X_MIN, 0.4, 66 - Z_SHORE]} map={sand} />
      <Box p={[85, -0.35, (Z_NORTH + Z_SHORE) / 2]} s={[14, 0.4, Z_SHORE - Z_NORTH]} map={sandV} />
      {/* stone sea wall + plank boardwalk along the shore */}
      <Box p={[(X_MIN + 78) / 2, -0.1, Z_SHORE + 0.3]} s={[78 - X_MIN, 0.8, 0.6]} c="#D6CFC4" />
      <Box p={[78.3, -0.1, (Z_NORTH + Z_SHORE) / 2]} s={[0.6, 0.8, Z_SHORE - Z_NORTH]} c="#D6CFC4" />
      <Box p={[(X_MIN + 78) / 2, 0.1, Z_SHORE - 2]} s={[78 - X_MIN, 0.2, 4]} map={plankTex('#C08A55', 60, 2)} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// Roads
// ---------------------------------------------------------------------------

const Roads: React.FC = () => {
  const roadH = studTex('#3F3F46', '#2A2A30', 60, 3);
  const roadV = studTex('#3F3F46', '#2A2A30', 3, 60);
  const walkH = studTex('#F3E8D2', '#D9C7A5', 30, 2);
  const walkV = studTex('#F3E8D2', '#D9C7A5', 2, 30);
  const inner = ROAD_HALF + WALK; // sidewalks stop here at the intersection
  const mainLen = X_EAST - X_MIN;
  const aveZ0 = Z_NORTH + 10;
  const segX: [number, number][] = [[X_MIN, AVE_X - inner], [AVE_X + inner, X_EAST]];
  const segZ: [number, number][] = [[aveZ0, -inner], [inner, AVE_END]];
  return (
    <group>
      <mesh position={[(X_MIN + X_EAST) / 2, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[mainLen, ROAD_HALF * 2]} />
        <meshStandardMaterial map={roadH} roughness={0.85} />
      </mesh>
      <mesh position={[AVE_X, 0.021, (aveZ0 + AVE_END) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROAD_HALF * 2, AVE_END - aveZ0]} />
        <meshStandardMaterial map={roadV} roughness={0.85} />
      </mesh>
      {segX.flatMap(([a, b]) =>
        [-1, 1].map((sz) => (
          <React.Fragment key={`mx${a}${sz}`}>
            <Box p={[(a + b) / 2, WALK_H / 2, sz * (ROAD_HALF + WALK / 2)]} s={[b - a, WALK_H, WALK]} map={walkH} />
            <Box p={[(a + b) / 2, WALK_H / 2 + 0.01, sz * (ROAD_HALF + 0.12)]} s={[b - a, WALK_H + 0.02, 0.25]} c="#E76F51" />
          </React.Fragment>
        ))
      )}
      {segZ.flatMap(([a, b]) =>
        [-1, 1].map((sx) => (
          <React.Fragment key={`az${a}${sx}`}>
            <Box p={[AVE_X + sx * (ROAD_HALF + WALK / 2), WALK_H / 2, (a + b) / 2]} s={[WALK, WALK_H, b - a]} map={walkV} />
            <Box p={[AVE_X + sx * (ROAD_HALF + 0.12), WALK_H / 2 + 0.01, (a + b) / 2]} s={[0.25, WALK_H + 0.02, b - a]} c="#E76F51" />
          </React.Fragment>
        ))
      )}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Box key={`cp${sx}${sz}`} p={[AVE_X + sx * (ROAD_HALF + WALK / 2), WALK_H / 2, sz * (ROAD_HALF + WALK / 2)]} s={[WALK, WALK_H, WALK]} c="#F3E8D2" />
        ))
      )}
      {/* lane dashes */}
      {Array.from({ length: 28 }, (_, i) => X_MIN + 6 + i * 8.5)
        .filter((x) => Math.abs(x - AVE_X) > 12 && x < X_EAST - 3)
        .map((x) => (
          <Box key={`dx${x}`} p={[x, 0.04, 0]} s={[3.6, 0.02, 0.35]} c="#FFFFFF" receive={false} />
        ))}
      {Array.from({ length: 24 }, (_, i) => aveZ0 + 6 + i * 8.5)
        .filter((z) => Math.abs(z) > 12 && z < AVE_END - 3)
        .map((z) => (
          <Box key={`dz${z}`} p={[AVE_X, 0.04, z]} s={[0.35, 0.02, 3.6]} c="#FFFFFF" receive={false} />
        ))}
      {/* zebra crossings */}
      {[-1, 1].flatMap((s) =>
        Array.from({ length: 6 }, (_, i) => -4.2 + i * 1.7).map((o) => (
          <React.Fragment key={`zb${s}${o}`}>
            <Box p={[AVE_X + o, 0.04, s * 7]} s={[0.9, 0.02, 3.2]} c="#F8FAFC" receive={false} />
            <Box p={[AVE_X + s * 7, 0.04, o]} s={[3.2, 0.02, 0.9]} c="#F8FAFC" receive={false} />
          </React.Fragment>
        ))
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Landmarks + seaside props
// ---------------------------------------------------------------------------

export const PalmTree: React.FC<{ p: V3; t: number; h?: number; lean?: number; seed?: number }> = ({ p, t, h = 9, lean = 0.6, seed = 0 }) => {
  const segs = 7;
  const segH = h / segs;
  const tip: V3 = [lean * 1.6, h, 0];
  const sway = Math.sin(t * 0.9 + seed) * 0.05;
  return (
    <group position={p} rotation={[0, seed * 1.7, 0]}>
      {Array.from({ length: segs }, (_, i) => {
        const k = (i + 0.5) / segs;
        return (
          <Cyl key={i} p={[lean * 1.6 * k * k, segH * (i + 0.5), 0]} r={[0, 0, -lean * 0.35 * k]} rt={0.36 - k * 0.12} rb={0.44 - k * 0.12} h={segH * 1.02} c={i % 2 ? '#A16207' : '#B7791F'} seg={8} shadow />
        );
      })}
      <group position={tip} rotation={[sway, 0, sway * 0.6]}>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <Box p={[0, -0.6, 2.2]} r={[0.42 + (i % 2) * 0.12, 0, 0]} s={[1.0, 0.12, 4.6]} c={i % 2 ? '#16A34A' : '#22C55E'} shadow />
            </group>
          );
        })}
        {[0, 2.1, 4.2].map((a) => (
          <Ball key={a} p={[Math.cos(a) * 0.5, -0.5, Math.sin(a) * 0.5]} rad={0.32} c="#78350F" />
        ))}
      </group>
    </group>
  );
};

const Lighthouse: React.FC<{ p: V3; t: number; night: boolean }> = ({ p, t, night }) => {
  const bands = 6;
  const H = 26;
  const beamA = t * 0.9;
  return (
    <group position={p}>
      {/* rocky islet */}
      <Ball p={[0, -1, 0]} rad={1} sc={[14, 5, 12]} c="#8D8A80" />
      <Ball p={[6, -0.8, 5]} rad={1} sc={[7, 3.5, 6]} c="#A8A29E" />
      <Ball p={[-7, -0.8, -3]} rad={1} sc={[6, 3, 7]} c="#78716C" />
      <Cyl p={[0, 3.6, 0]} rt={6} h={0.6} c="#F5F5F4" />
      {Array.from({ length: bands }, (_, i) => {
        const y0 = 3.9 + (i * H) / bands;
        const r0 = 3.4 - (i / bands) * 1.0;
        return <Cyl key={i} p={[0, y0 + H / bands / 2, 0]} rt={r0 - 1.0 / bands} rb={r0} h={H / bands} c={i % 2 ? '#F8FAFC' : '#E11D48'} seg={20} shadow />;
      })}
      <Cyl p={[0, H + 4.2, 0]} rt={3.1} h={0.5} c="#1F2937" seg={20} />
      <Cyl p={[0, H + 5.7, 0]} rt={1.8} h={2.6} c="#FEF3C7" e="#FDE68A" ei={night ? 3 : 0.9} seg={16} />
      <Cyl p={[0, H + 7.6, 0]} rt={0.2} rb={2.2} h={1.6} c="#E11D48" seg={16} />
      <Ball p={[0, H + 8.6, 0]} rad={0.35} c="#1F2937" />
      {/* rotating light beams */}
      <group position={[0, H + 5.7, 0]} rotation={[0, beamA, 0]}>
        {[1, -1].map((s) => (
          <mesh key={s} rotation={[0, 0, (s * Math.PI) / 2]} position={[s * 22, 0, 0]}>
            <coneGeometry args={[4.5, 44, 20, 1, true]} />
            <meshBasicMaterial color="#FFF7CC" transparent opacity={night ? 0.32 : 0.08} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      {night && <pointLight position={[0, H + 5.7, 0]} intensity={60} distance={60} color="#FDE68A" />}
    </group>
  );
};

const FerrisWheel: React.FC<{ p: V3; t: number; night: boolean }> = ({ p, t, night }) => {
  const R = 15;
  const hubY = 18.5;
  const spin = t * 0.22;
  const cars = 12;
  const carColors = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7', '#EC4899'];
  return (
    <group position={p}>
      {/* A-frame legs */}
      {[-1, 1].flatMap((sz) =>
        [-1, 1].map((sx) => (
          <Box key={`${sx}${sz}`} p={[sx * 4.6, hubY / 2, sz * 1.9]} r={[0, 0, sx * 0.27]} s={[0.7, hubY + 1.2, 0.7]} c="#F8FAFC" metal={0.3} shadow />
        ))
      )}
      <Box p={[0, 0.6, 0]} s={[14, 1.2, 6]} c="#E11D48" />
      <Cyl p={[0, hubY, 0]} r={[Math.PI / 2, 0, 0]} rt={1.1} h={4.6} c="#E11D48" />
      <group position={[0, hubY, 0]} rotation={[0, 0, spin]}>
        {[-1.1, 1.1].map((z) => (
          <mesh key={z} position={[0, 0, z]}>
            <torusGeometry args={[R, 0.32, 8, 64]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.4} metalness={0.3} emissive={night ? '#F472B6' : '#000000'} emissiveIntensity={night ? 1.4 : 0} />
          </mesh>
        ))}
        {Array.from({ length: cars }, (_, i) => (
          <Box key={i} r={[0, 0, (i / cars) * Math.PI * 2]} p={[0, 0, 0]} s={[0.22, R * 2, 0.22]} c="#CBD5E1" metal={0.4} />
        ))}
      </group>
      {/* gondolas stay upright: placed on the ring, not parented to it */}
      {Array.from({ length: cars }, (_, i) => {
        const a = (i / cars) * Math.PI * 2 + spin;
        const swing = Math.sin(t * 1.3 + i) * 0.06;
        return (
          <group key={i} position={[Math.cos(a) * R, hubY + Math.sin(a) * R, 0]} rotation={[0, 0, swing]}>
            <Box p={[0, -1.0, 0]} s={[0.15, 1.2, 0.15]} c="#475569" />
            <Box p={[0, -2.1, 0]} s={[2.2, 1.6, 2.2]} c={carColors[i % carColors.length]} rough={0.35} shadow />
            <Box p={[0, -1.15, 0]} s={[2.5, 0.25, 2.5]} c="#F8FAFC" />
          </group>
        );
      })}
    </group>
  );
};

const Pier: React.FC<{ t: number; night: boolean }> = ({ t, night }) => {
  const z0 = 60;
  const z1 = 104;
  return (
    <group position={[PIER_X, 0, 0]}>
      <Box p={[0, 0.25, (z0 - 16 + z1) / 2]} s={[7, 0.35, z1 - z0 + 16]} map={plankTex('#B07A4A', 3, 30)} shadow />
      {Array.from({ length: 12 }, (_, i) => z0 - 12 + i * 5).flatMap((z) =>
        [-1, 1].map((s) => <Cyl key={`${z}${s}`} p={[s * 3.2, -1.3, z]} rt={0.35} h={3.2} c="#78350F" seg={8} />)
      )}
      {[-1, 1].map((s) => (
        <Box key={s} p={[s * 3.4, 1.2, (z0 - 16 + z1) / 2]} s={[0.18, 0.18, z1 - z0 + 16]} c="#F8FAFC" />
      ))}
      {/* end platform with the wheel */}
      <Box p={[0, 0.25, z1 + 10]} s={[28, 0.35, 22]} map={plankTex('#B07A4A', 12, 10)} shadow />
      {Array.from({ length: 5 }, (_, i) => -12 + i * 6).flatMap((x) =>
        [z1 + 1, z1 + 19].map((z) => <Cyl key={`${x}:${z}`} p={[x, -1.3, z]} rt={0.4} h={3.2} c="#78350F" seg={8} />)
      )}
      <FerrisWheel p={[0, 0.4, z1 + 10]} t={t} night={night} />
    </group>
  );
};

const Windmill: React.FC<{ p: V3; t: number }> = ({ p, t }) => (
  <group position={p}>
    <Cyl p={[0, 6, 0]} rt={2.2} rb={3.4} h={12} c="#FFF7ED" seg={12} shadow />
    <Cyl p={[0, 13.2, 0]} rt={0.3} rb={2.7} h={2.6} c="#E11D48" seg={12} />
    <Box p={[0, 2.0, 3.25]} s={[1.6, 3.0, 0.3]} c="#7C2D12" />
    <group position={[0, 10.8, 3.2]} rotation={[0, 0, t * 0.9]}>
      <Ball rad={0.6} c="#334155" />
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
          <Box p={[0, 4.6, 0.2]} s={[0.25, 9, 0.2]} c="#7C2D12" />
          <Box p={[0.7, 5.4, 0.25]} s={[1.3, 6.8, 0.08]} c="#FEFCE8" />
        </group>
      ))}
    </group>
  </group>
);

const Cloud: React.FC<{ p: V3; s?: number; night?: boolean }> = ({ p, s = 1, night = false }) => (
  <group position={p} scale={s}>
    <Ball p={[0, 0, 0]} rad={5} c={night ? '#475569' : '#FFFFFF'} sc={[1.6, 0.85, 1]} e="#FFFFFF" ei={night ? 0.04 : 0.35} rough={1} />
    <Ball p={[5.5, -0.8, 0.6]} rad={4} c={night ? '#475569' : '#FFFFFF'} sc={[1.4, 0.8, 1]} e="#FFFFFF" ei={night ? 0.04 : 0.35} rough={1} />
    <Ball p={[-5.8, -1, -0.5]} rad={3.6} c={night ? '#475569' : '#FFFFFF'} sc={[1.5, 0.75, 1]} e="#FFFFFF" ei={night ? 0.04 : 0.35} rough={1} />
    <Ball p={[1.8, 2.6, 0]} rad={3.4} c={night ? '#475569' : '#FFFFFF'} sc={[1.2, 0.9, 1]} e="#FFFFFF" ei={night ? 0.04 : 0.35} rough={1} />
  </group>
);

const Gull: React.FC<{ c: V3; r: number; speed: number; phase: number; t: number }> = ({ c, r, speed, phase, t }) => {
  const a = t * speed + phase;
  const flap = Math.sin(t * 9 + phase * 3) * 0.55;
  return (
    <group position={[c[0] + Math.cos(a) * r, c[1] + Math.sin(a * 2) * 1.2, c[2] + Math.sin(a) * r]} rotation={[0, -a - (speed > 0 ? 0 : Math.PI), 0]}>
      <Box s={[0.35, 0.3, 1.1]} c="#F8FAFC" />
      {[-1, 1].map((s) => (
        <group key={s} rotation={[0, 0, s * (0.15 + flap)]}>
          <Box p={[s * 1.1, 0, 0]} s={[2.1, 0.08, 0.6]} c="#F1F5F9" />
          <Box p={[s * 2.0, 0, 0]} s={[0.5, 0.09, 0.55]} c="#334155" />
        </group>
      ))}
    </group>
  );
};

const Sailboat: React.FC<{ p: V3; t: number; c: string; dir?: number; seed?: number }> = ({ p, t, c, dir = 1, seed = 0 }) => {
  const bob = Math.sin(t * 1.4 + seed) * 0.18;
  const roll = Math.sin(t * 1.1 + seed) * 0.05;
  return (
    <group position={[p[0] + t * 0.9 * dir, p[1] - 0.4 + bob, p[2]]} rotation={[0, dir > 0 ? Math.PI / 2 : -Math.PI / 2, roll]}>
      <Box p={[0, 0.5, 0]} s={[2.6, 1.2, 7]} c="#F8FAFC" shadow />
      <Box p={[0, 0.95, 0]} s={[2.7, 0.25, 7.1]} c={c} />
      <Cyl p={[0, 5, 0.3]} rt={0.12} h={8.4} c="#7C2D12" />
      <mesh position={[0, 5.2, -0.9]} rotation={[0, Math.PI / 2, 0]}>
        <shapeGeometry args={[sailShape()]} />
        <meshStandardMaterial color="#FFFBEB" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

let _sail: THREE.Shape | null = null;
const sailShape = () => {
  if (!_sail) {
    _sail = new THREE.Shape();
    _sail.moveTo(-1.1, -3.6);
    _sail.lineTo(2.6, -3.6);
    _sail.lineTo(-1.1, 4.0);
    _sail.closePath();
  }
  return _sail;
};

const Umbrella: React.FC<{ p: V3; c: string }> = ({ p, c }) => (
  <group position={p}>
    <Cyl p={[0, 1.6, 0]} rt={0.08} h={3.2} c="#F8FAFC" />
    <Cyl p={[0, 3.3, 0]} rt={0.1} rb={2.6} h={0.9} c={c} seg={8} shadow />
    <Box p={[1.4, 0.02, 1.6]} s={[1.6, 0.06, 3.2]} c={c === '#F8FAFC' ? '#38BDF8' : '#F8FAFC'} receive={false} />
  </group>
);

const LifeguardTower: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Box key={`${sx}${sz}`} p={[sx * 1.3, 2, sz * 1.3]} s={[0.25, 4, 0.25]} c="#F8FAFC" />))}
    <Box p={[0, 4.1, 0]} s={[3.4, 0.3, 3.4]} c="#F8FAFC" />
    <Box p={[0, 5.3, 0]} s={[3.0, 2.2, 3.0]} c="#E11D48" shadow />
    <Box p={[0, 6.6, 0]} s={[3.8, 0.35, 3.8]} c="#F8FAFC" />
    <Box p={[0, 2.0, 2.2]} r={[0.5, 0, 0]} s={[1.1, 0.15, 4.4]} c="#FBBF24" />
  </group>
);

const Fountain: React.FC<{ p: V3; t: number }> = ({ p, t }) => {
  const pulse = 1 + Math.sin(t * 3) * 0.08;
  return (
    <group position={p}>
      <Cyl p={[0, 0.45, 0]} rt={4.2} rb={4.5} h={0.9} c="#E7E5E4" seg={24} />
      <Cyl p={[0, 0.78, 0]} rt={3.7} h={0.1} c="#38BDF8" seg={24} />
      <Cyl p={[0, 2.0, 0]} rt={0.5} rb={0.8} h={2.6} c="#E7E5E4" seg={12} />
      <Cyl p={[0, 3.4, 0]} rt={1.8} rb={0.7} h={0.5} c="#E7E5E4" seg={20} />
      <mesh position={[0, 4.2, 0]} scale={[1, pulse * 1.3, 1]}>
        <coneGeometry args={[0.45, 1.6, 10]} />
        <meshStandardMaterial color="#BAE6FD" transparent opacity={0.8} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        const ph = (t * 1.4 + i / 6) % 1;
        return <Ball key={i} p={[Math.cos(a) * (0.6 + ph * 1.4), 4.6 - ph * ph * 3.6, Math.sin(a) * (0.6 + ph * 1.4)]} rad={0.18} c="#E0F2FE" />;
      })}
    </group>
  );
};

const IceCreamStand: React.FC<{ p: V3; r?: V3 }> = ({ p, r }) => (
  <group position={p} rotation={r}>
    <Box p={[0, 1.4, 0]} s={[5, 2.8, 3]} c="#FBCFE8" shadow />
    <Box p={[0, 2.85, 1.4]} s={[5.2, 0.2, 0.4]} c="#F8FAFC" />
    {Array.from({ length: 6 }, (_, i) => (
      <Box key={i} p={[-2.1 + i * 0.84, 3.9, 0.6]} r={[0.35, 0, 0]} s={[0.84, 0.12, 4]} c={i % 2 ? '#F8FAFC' : '#EC4899'} />
    ))}
    {[-1, 1].map((s) => (
      <Box key={s} p={[s * 2.4, 2.4, 2.1]} s={[0.15, 3.2, 0.15]} c="#F8FAFC" />
    ))}
    <Cyl p={[0, 5.4, 0]} rt={0.55} rb={0.05} h={1.6} c="#D97706" seg={10} />
    <Ball p={[0, 6.4, 0]} rad={0.75} c="#F9A8D4" />
  </group>
);

const Hill: React.FC<{ p: V3; sc: V3; c: string }> = ({ p, sc, c }) => <Ball p={p} rad={1} sc={sc} c={c} rough={0.95} />;

// ---------------------------------------------------------------------------
// The full map
// ---------------------------------------------------------------------------

export const TownMapV3: React.FC<{ night?: boolean; t: number; schoolName?: string }> = ({ night = false, t, schoolName }) => {
  const lampsN = [-125, -92, -68, -40, -12, 14, 55, 70];
  const lampsS = [-125, -100, -70, -40, -12, 14, 60];
  const palmsN = useMemo(() => [-118, -93, -67, -42, -10, 12, 62, 72], []);
  return (
    <group>
      <Sea t={t} />
      <Ground />
      <Roads />

      {/* ---- north side ---- */}
      {(['yellow', 'white', 'blue'] as HouseVariant[]).map((v) => (
        <group key={v} position={[HOUSE_POSITIONS_V3[v].x, 0, -21]}>
          <House variant={v} night={night} />
        </group>
      ))}
      <group position={[-25, 0, -16]}>
        <Shop night={night} />
      </group>
      <group position={[36, 0, -32]}>
        <School night={night} t={t} name={schoolName} />
      </group>
      <BusStop p={[64, WALK_H, -8.2]} />

      {/* ---- south side ---- */}
      {(['red', 'green'] as HouseVariant[]).map((v) => (
        <group key={v} position={[HOUSE_POSITIONS_V3[v].x, 0, 21]} rotation={[0, Math.PI, 0]}>
          <House variant={v} night={night} />
        </group>
      ))}
      <group position={[40, 0, 22]} rotation={[0, Math.PI, 0]}>
        <Playground t={t} />
      </group>
      {/* fountain plaza */}
      <Box p={[-25, 0.06, 24]} s={[24, 0.12, 22]} map={studTex('#FDE7C2', '#E8C9A0', 12, 11)} />
      <Fountain p={[-25, 0.1, 24]} t={t} />
      <Bench p={[-33, 0.1, 24]} r={[0, Math.PI / 2, 0]} />
      <Bench p={[-17, 0.1, 24]} r={[0, -Math.PI / 2, 0]} />
      <IceCreamStand p={[16, 0, 26]} r={[0, Math.PI, 0]} />

      {/* ---- crossroads furniture ---- */}
      <TrafficLight p={[AVE_X + 7.6, WALK_H, -7.6]} r={[0, -Math.PI / 2, 0]} lit="green" arm={5} />
      <TrafficLight p={[AVE_X - 7.6, WALK_H, 7.6]} r={[0, Math.PI / 2, 0]} lit="green" arm={5} />
      <TrafficLight p={[AVE_X - 7.6, WALK_H, -7.6]} lit="red" arm={5} />
      <TrafficLight p={[AVE_X + 7.6, WALK_H, 7.6]} r={[0, Math.PI, 0]} lit="red" arm={5} />
      <StreetSign p={[AVE_X + 8.3, WALK_H, -8.3]} a="MAIN ST" b="HARBOR AVE" />

      {lampsN.map((x) => (
        <StreetLamp key={`ln${x}`} p={[x, WALK_H, -8.4]} night={night} />
      ))}
      {lampsS.map((x) => (
        <StreetLamp key={`ls${x}`} p={[x, WALK_H, 8.4]} r={[0, Math.PI, 0]} night={night} />
      ))}
      <Hydrant p={[-75, WALK_H, -6.2]} />
      <TrashCan p={[-36, WALK_H, -10.5]} c="#0E7490" />
      <TrashCan p={[58, WALK_H, 10.5]} c="#0E7490" />

      {/* parked cars well away from every stage */}
      <Car p={[-135, 0, -2.6]} r={[0, Math.PI / 2, 0]} c="#F97316" night={night} />
      <Car p={[2.6, 0, -60]} c="#14B8A6" night={night} />
      <Car p={[-2.6, 0, -95]} r={[0, Math.PI, 0]} c="#E11D48" night={night} />

      {/* ---- vegetation ---- */}
      {palmsN.map((x, i) => (
        <PalmTree key={`pn${x}`} p={[x, 0, -12]} t={t} h={8.5 + (i % 3)} seed={i} lean={0.5 + (i % 2) * 0.3} />
      ))}
      {[-120, -98, -70, -40, -8, 22, 58, 70].map((x, i) => (
        <PalmTree key={`ps${x}`} p={[x, 0, 38]} t={t} h={9 + (i % 2) * 2} seed={i + 4} lean={0.7} />
      ))}
      {Array.from({ length: 16 }, (_, i) => -160 + i * 15).map((x, i) =>
        i % 3 === 0 ? (
          <PineTree key={`bt${x}`} p={[x, 0, -52 - (i % 2) * 6]} scale={1.3} />
        ) : (
          <RoundTree key={`bt${x}`} p={[x, 0, -50 - (i % 2) * 5]} scale={1.15} leaf={i % 2 ? '#4ADE80' : '#22C55E'} />
        )
      )}

      {/* ---- rolling hills + windmill (north horizon) ---- */}
      <Hill p={[-110, -2, -150]} sc={[60, 24, 34]} c="#5FBF4A" />
      <Hill p={[-20, -2, -158]} sc={[58, 30, 36]} c="#6FCB55" />
      <Hill p={[70, -2, -150]} sc={[64, 22, 34]} c="#58B544" />
      <Hill p={[-60, -2, -125]} sc={[40, 14, 22]} c="#86D96B" />
      <Hill p={[30, -2, -122]} sc={[36, 12, 20]} c="#7DD35F" />
      <Windmill p={[-20, 26.5, -150]} t={t} />
      {[-130, -95, 50, 88].map((x, i) => (
        <PineTree key={`hp${x}`} p={[x, 12 + (i % 2) * 4, -142]} scale={1.6} />
      ))}

      {/* ---- beach + sea ---- */}
      {[-110, -80, -48, -18, 8, 66].map((x, i) => (
        <Umbrella key={x} p={[x, -0.15, 54 + (i % 2) * 4]} c={['#E11D48', '#F59E0B', '#0EA5E9', '#F8FAFC', '#22C55E', '#A855F7'][i]} />
      ))}
      <LifeguardTower p={[-60, -0.15, 56]} />
      <Pier t={t} night={night} />
      <Lighthouse p={[125, 0, -25]} t={t} night={night} />
      <Sailboat p={[95, 0, 20]} t={t} c="#E11D48" seed={1} dir={-1} />
      <Sailboat p={[-60, 0, 105]} t={t} c="#0EA5E9" seed={2} />
      <Sailboat p={[140, 0, 80]} t={t} c="#F59E0B" seed={3} dir={-1} />
      <Sailboat p={[-130, 0, 140]} t={t} c="#22C55E" seed={4} />

      {/* ---- sky life ---- */}
      {[
        [-140, 62, -120, 1.3],
        [-40, 72, -200, 1.6],
        [60, 66, -160, 1.4],
        [150, 58, -60, 1.2],
        [-100, 55, 120, 1.2],
        [80, 64, 150, 1.5],
        [10, 80, 40, 1.0],
        [-200, 70, 10, 1.4],
      ].map(([x, y, z, s], i) => (
        <Cloud key={i} p={[x + t * 1.6, y, z]} s={s} night={night} />
      ))}
      <Gull c={[10, 26, -20]} r={22} speed={0.35} phase={0} t={t} />
      <Gull c={[10, 30, -20]} r={16} speed={-0.42} phase={2} t={t} />
      <Gull c={[40, 24, 60]} r={18} speed={0.4} phase={1} t={t} />
      <Gull c={[-50, 28, 30]} r={20} speed={-0.3} phase={4} t={t} />
      <Gull c={[-40, 22, -30]} r={14} speed={0.5} phase={3} t={t} />
    </group>
  );
};

export const TownExteriorV3: React.FC<{
  location: ExteriorLocation;
  variant?: HouseVariant;
  night?: boolean;
  schoolName?: string;
}> = ({ location, variant = 'blue', night = false, schoolName }) => {
  const frame = useStoryFrame();
  const { rot, pos } = useMemo(() => {
    const a = anchorForV3(location, variant);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a.yaw);
    const p = new THREE.Vector3(...a.p).applyQuaternion(q).multiplyScalar(-1);
    return { rot: -a.yaw, pos: [p.x, p.y, p.z] as V3 };
  }, [location, variant]);

  return (
    <group rotation={[0, rot, 0]} position={pos}>
      <TownMapV3 night={night} t={frame / 30} schoolName={schoolName} />
    </group>
  );
};
