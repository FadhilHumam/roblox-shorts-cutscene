import { useStoryFrame } from '../../storyTime';
import React, { useMemo } from 'react';
import * as THREE from 'three';

import { Ball, Box, Cyl, studTex, V3 } from '../kit';
import { House, HouseVariant, Playground, School, Shop } from '../town/buildings';
import {
  BlockTree,
  BusStop,
  Car,
  Hydrant,
  PineTree,
  RoundTree,
  StopSign,
  StreetLamp,
  StreetSign,
  TrafficLight,
  TrashCan,
} from '../town/props';
import { ExteriorLocation } from '../town/TownMap';

/**
 * TOWN MAP V2 — Re-mapped Roblox town duplicated from v1 aesthetic:
 * - Same classic Roblox buildings, houses, props & interiors (v1 stays untouched).
 * - Re-mapped district layout: School moved to SW hillside (-44,+34), Town Park moved to
 *   NW creekside (-30,-24), RoMart moved to NW (-58,-16), Houses redistributed across
 *   Cedar Ave (west) & East blocks, Maple Ave shifted east (+16), plus Pine Creek river
 *   with stone & timber bridges, terraced rock cliff plateaus, and mixed pine/autumn/sakura trees.
 */

export const HOUSE_POSITIONS_V2: Record<HouseVariant, { x: number; side: 'north' | 'south' }> = {
  yellow: { x: -98, side: 'north' },
  blue: { x: 68, side: 'north' },
  white: { x: 38, side: 'north' },
  red: { x: 46, side: 'south' },
  green: { x: -98, side: 'south' },
};

export function anchorForV2(location: ExteriorLocation, variant: HouseVariant = 'blue'): { p: V3; yaw: number } {
  switch (location) {
    case 'town_overview':
      return { p: [6, 0, 0], yaw: 0 };
    case 'street':
      return { p: [56, 0.2, -7], yaw: 0 };
    case 'crossroads':
      return { p: [16, 0, -6], yaw: 0 };
    case 'school_exterior':
      return { p: [-44, 0, 14], yaw: Math.PI };
    case 'shop':
      return { p: [-58, 0.2, -7], yaw: 0 };
    case 'playground':
      return { p: [-30, 0, -24], yaw: 0 };
    case 'house': {
      const h = HOUSE_POSITIONS_V2[variant];
      return h.side === 'north' ? { p: [h.x, 0, -13], yaw: 0 } : { p: [h.x, 0, 13], yaw: Math.PI };
    }
  }
}

const ROAD_HALF = 5;
const WALK = 4;
const WALK_H = 0.2;
const EXTENT = 135;
const CREEK_X = -6;
const MAPLE_X = 16;
const CEDAR_X = -82;

const PineCreek: React.FC = () => {
  const water = studTex('#0EA5E9', '#38BDF8', 4, 60);
  return (
    <group>
      {/* sunken riverbed + stone banks */}
      <Box p={[CREEK_X, -1.25, 0]} s={[10.5, 0.4, EXTENT * 2.3]} c="#78716C" receive />
      <mesh position={[CREEK_X, -0.35, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8.4, EXTENT * 2.3]} />
        <meshStandardMaterial map={water} roughness={0.2} metalness={0.1} />
      </mesh>
      {[-1, 1].map((s) => (
        <Box key={`bank${s}`} p={[CREEK_X + s * 4.35, -0.45, 0]} s={[0.8, 1.3, EXTENT * 2.3]} c="#94A3B8" />
      ))}
      {/* Main St stone arch bridge deck & parapet rails (z in [-9, 9]) */}
      <Box p={[CREEK_X, -0.05, 0]} s={[12.0, 0.2, 10.0]} c="#334155" />
      {[-1, 1].map((sz) => (
        <React.Fragment key={`br${sz}`}>
          <Box p={[CREEK_X, 0.12, sz * 7]} s={[12.0, 0.24, 4.0]} c="#D6D3D1" />
          <Box p={[CREEK_X, 0.72, sz * 9.05]} s={[12.0, 0.9, 0.4]} c="#78716C" shadow />
        </React.Fragment>
      ))}
      {/* south park wooden footbridge */}
      <group position={[CREEK_X, 0, 34]}>
        <Box p={[0, 0.18, 0]} s={[10.8, 0.28, 4.4]} c="#92400E" shadow />
        {[-2.0, 2.0].map((rz) => (
          <Box key={rz} p={[0, 0.85, rz]} s={[10.8, 0.25, 0.25]} c="#78350F" />
        ))}
      </group>
      {/* river bank boulders */}
      {[-44, -22, 18, 52].map((z, i) => (
        <Ball key={i} p={[CREEK_X + (i % 2 ? -5.6 : 5.6), 0.3, z]} rad={0.8 + (i % 3) * 0.25} c="#64748B" sc={[1.3, 0.7, 1.1]} />
      ))}
    </group>
  );
};

const AveStrip: React.FC<{ x: number; roadTex: THREE.Texture; walkTex: THREE.Texture }> = ({ x, roadTex, walkTex }) => {
  const halfLen = EXTENT - ROAD_HALF;
  const mid = ROAD_HALF + halfLen / 2;
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 0.021, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROAD_HALF * 2, EXTENT * 2]} />
        <meshStandardMaterial map={roadTex} roughness={0.85} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <React.Fragment key={`${sx}${sz}`}>
            <Box p={[sx * (ROAD_HALF + WALK / 2), WALK_H / 2, sz * mid]} s={[WALK, WALK_H, halfLen - WALK]} map={walkTex} />
            <Box p={[sx * (ROAD_HALF + 0.12), WALK_H / 2 + 0.01, sz * mid]} s={[0.25, WALK_H + 0.02, halfLen - WALK]} c="#A8A29E" />
          </React.Fragment>
        ))
      )}
      {Array.from({ length: 30 }, (_, i) => -EXTENT + 6 + i * 8.5)
        .filter((z) => Math.abs(z) > 12)
        .map((z) => (
          <Box key={z} p={[0, 0.04, z]} s={[0.35, 0.02, 3.6]} c="#FDE047" receive={false} />
        ))}
      {[-1, 1].flatMap((s) =>
        Array.from({ length: 6 }, (_, i) => -4.2 + i * 1.7).map((o) => (
          <React.Fragment key={`${s}:${o}`}>
            <Box p={[o, 0.04, s * 7]} s={[0.9, 0.02, 3.2]} c="#F8FAFC" receive={false} />
            <Box p={[s * 7, 0.04, o]} s={[3.2, 0.02, 0.9]} c="#F8FAFC" receive={false} />
          </React.Fragment>
        ))
      )}
    </group>
  );
};

const RoadsV2: React.FC = () => {
  const roadH = studTex('#1F2937', '#111827', 60, 3);
  const roadV = studTex('#1F2937', '#111827', 3, 60);
  const walkH = studTex('#E7E5E4', '#A8A29E', 24, 2);
  const walkV = studTex('#E7E5E4', '#A8A29E', 2, 30);

  // Main St sidewalks span gaps outside Maple (+16) and Cedar (-82)
  const xSegments: [number, number][] = [
    [-EXTENT, CEDAR_X - ROAD_HALF - WALK],
    [CEDAR_X + ROAD_HALF + WALK, MAPLE_X - ROAD_HALF - WALK],
    [MAPLE_X + ROAD_HALF + WALK, EXTENT],
  ];

  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[EXTENT * 2, ROAD_HALF * 2]} />
        <meshStandardMaterial map={roadH} roughness={0.85} />
      </mesh>
      {xSegments.map(([x0, x1], idx) => {
        const len = x1 - x0;
        const cx = (x0 + x1) / 2;
        return [-1, 1].map((sz) => (
          <React.Fragment key={`xs${idx}:${sz}`}>
            <Box p={[cx, WALK_H / 2, sz * (ROAD_HALF + WALK / 2)]} s={[len, WALK_H, WALK]} map={walkH} />
            <Box p={[cx, WALK_H / 2 + 0.01, sz * (ROAD_HALF + 0.12)]} s={[len, WALK_H + 0.02, 0.25]} c="#B45309" />
          </React.Fragment>
        ));
      })}
      {/* corner sidewalk pads at Maple & Cedar */}
      {[MAPLE_X, CEDAR_X].flatMap((ax) =>
        [-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <Box key={`cp${ax}:${sx}:${sz}`} p={[ax + sx * (ROAD_HALF + WALK / 2), WALK_H / 2, sz * (ROAD_HALF + WALK / 2)]} s={[WALK, WALK_H, WALK]} c="#E7E5E4" />
          ))
        )
      )}
      {Array.from({ length: 30 }, (_, i) => -EXTENT + 6 + i * 8.5)
        .filter((x) => Math.abs(x - MAPLE_X) > 12 && Math.abs(x - CEDAR_X) > 12)
        .map((x) => (
          <Box key={x} p={[x, 0.04, 0]} s={[3.6, 0.02, 0.35]} c="#FDE047" receive={false} />
        ))}
      <AveStrip x={MAPLE_X} roadTex={roadV} walkTex={walkV} />
      <AveStrip x={CEDAR_X} roadTex={roadV} walkTex={walkV} />
    </group>
  );
};

/** Stepped classic Roblox cliff terraces around town perimeter. */
const CliffMesa: React.FC<{ p: V3; w: number; d: number; h: number; grass?: string }> = ({ p, w, d, h, grass = '#65A30D' }) => (
  <group position={p}>
    <Box p={[0, h / 2, 0]} s={[w, h, d]} c="#64748B" rough={0.9} receive />
    <Box p={[0, h + 0.45, 0]} s={[w + 1.4, 0.9, d + 1.4]} c={grass} rough={0.85} />
    <Box p={[0, h + 2.4, 0]} s={[w * 0.62, 3.0, d * 0.62]} c="#475569" rough={0.9} />
    <Box p={[0, h + 4.2, 0]} s={[w * 0.62 + 1.0, 0.8, d * 0.62 + 1.0]} c="#84CC16" rough={0.85} />
  </group>
);

export const TownMapV2: React.FC<{ night?: boolean; t: number; schoolName?: string }> = ({ night = false, t, schoolName }) => {
  const westGrass = studTex('#65A30D', '#4D7C0F', 80, 120);
  const eastGrass = studTex('#84CC16', '#65A30D', 90, 120);

  const lampsNorth = [-110, -70, -47, -14, 4, 28, 82];
  const lampsSouth = [-110, -70, -14, 4, 28, 62, 82];
  const lampsSideZ = [-42, -26, 26, 42];
  const groveX = useMemo(() => Array.from({ length: 16 }, (_, i) => -112 + i * 14), []);

  return (
    <group>
      {/* split meadow banks flanking Pine Creek */}
      <mesh position={[-77.5, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[135, EXTENT * 2.4]} />
        <meshStandardMaterial map={westGrass} roughness={0.85} />
      </mesh>
      <mesh position={[71.5, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[147, EXTENT * 2.4]} />
        <meshStandardMaterial map={eastGrass} roughness={0.85} />
      </mesh>

      <PineCreek />
      <RoadsV2 />

      {/* ---- NW BLOCK: Market + Creekside Park (shifted from SW/West) ---- */}
      <group position={[HOUSE_POSITIONS_V2.yellow.x, 0, -21]}>
        <House variant="yellow" night={night} />
      </group>
      <group position={[-58, 0, -16]}>
        <Shop night={night} />
      </group>
      <group position={[-30, 0, -24]}>
        <Playground t={t} />
      </group>

      {/* ---- SW BLOCK: Campus School (moved across Main St) + Green House ---- */}
      <group position={[HOUSE_POSITIONS_V2.green.x, 0, 21]} rotation={[0, Math.PI, 0]}>
        <House variant="green" night={night} />
      </group>
      <group position={[-44, 0, 34]} rotation={[0, Math.PI, 0]}>
        <School night={night} t={t} name={schoolName} />
      </group>

      {/* ---- NE BLOCK: White & Blue Houses (re-mapped east of Maple Ave) ---- */}
      {(['white', 'blue'] as HouseVariant[]).map((v) => (
        <group key={v} position={[HOUSE_POSITIONS_V2[v].x, 0, -21]}>
          <House variant={v} night={night} />
        </group>
      ))}
      <BusStop p={[27, WALK_H, -8.2]} />

      {/* ---- SE BLOCK: Red House ---- */}
      <group position={[HOUSE_POSITIONS_V2.red.x, 0, 21]} rotation={[0, Math.PI, 0]}>
        <House variant="red" night={night} />
      </group>

      {/* ---- Intersection signals (Maple + Cedar) ---- */}
      <TrafficLight p={[MAPLE_X + 7.6, WALK_H, -7.6]} r={[0, -Math.PI / 2, 0]} lit="green" arm={5} />
      <TrafficLight p={[MAPLE_X - 7.6, WALK_H, 7.6]} r={[0, Math.PI / 2, 0]} lit="green" arm={5} />
      <TrafficLight p={[MAPLE_X - 7.6, WALK_H, -7.6]} r={[0, 0, 0]} lit="red" arm={5} />
      <TrafficLight p={[MAPLE_X + 7.6, WALK_H, 7.6]} r={[0, Math.PI, 0]} lit="red" arm={5} />
      <StreetSign p={[MAPLE_X + 8.3, WALK_H, -8.3]} a="MAIN ST" b="MAPLE AVE" />
      <StreetSign p={[CEDAR_X + 8.3, WALK_H, -8.3]} a="MAIN ST" b="CEDAR AVE" />
      <StopSign p={[MAPLE_X - 8.3, WALK_H, 28]} r={[0, -Math.PI / 2, 0]} />

      {/* ---- Street lamps ---- */}
      {lampsNorth.map((x) => (
        <StreetLamp key={`ln${x}`} p={[x, WALK_H, -8.4]} night={night} />
      ))}
      {lampsSouth.map((x) => (
        <StreetLamp key={`ls${x}`} p={[x, WALK_H, 8.4]} r={[0, Math.PI, 0]} night={night} />
      ))}
      {lampsSideZ.map((z) => (
        <React.Fragment key={`lz${z}`}>
          <StreetLamp p={[MAPLE_X - 8.4, WALK_H, z]} r={[0, Math.PI / 2, 0]} night={night} />
          <StreetLamp p={[MAPLE_X + 8.4, WALK_H, z + 6]} r={[0, -Math.PI / 2, 0]} night={night} />
        </React.Fragment>
      ))}

      {/* ---- Curbside props ---- */}
      <Hydrant p={[29, WALK_H, -6.2]} />
      <Hydrant p={[-22, WALK_H, 6.2]} />
      <TrashCan p={[11, WALK_H, -12]} />
      <TrashCan p={[-71, WALK_H, 7]} c="#1D4ED8" />

      {/* ---- Re-routed cars ---- */}
      <Car p={[-114, 0, -2.6]} r={[0, Math.PI / 2, 0]} c="#F59E0B" night={night} />
      <Car p={[84, 0, 2.6]} r={[0, -Math.PI / 2, 0]} c="#0EA5E9" night={night} />
      <Car p={[MAPLE_X + 2.6, 0, -56]} c="#7C3AED" night={night} />
      <Car p={[CEDAR_X - 2.6, 0, 56]} r={[0, Math.PI, 0]} c="#16A34A" night={night} />

      {/* ---- Mixed autumn, sakura & pine woodland ---- */}
      {groveX.map((x, i) => {
        if (Math.abs(x - CREEK_X) < 9 || Math.abs(x - MAPLE_X) < 12 || Math.abs(x - CEDAR_X) < 12) return null;
        return (
          <React.Fragment key={`gr${x}`}>
            {i % 3 === 0 ? (
              <BlockTree p={[x, 0, -48 - (i % 2) * 5]} scale={1.25} leaf="#F97316" />
            ) : i % 3 === 1 ? (
              <RoundTree p={[x, 0, -50 - (i % 2) * 4]} scale={1.15} leaf="#F472B6" />
            ) : (
              <PineTree p={[x, 0, -48]} scale={1.45} />
            )}
            {i % 2 === 0 ? (
              <PineTree p={[x + 4, 0, 58 + (i % 3) * 4]} scale={1.4} />
            ) : (
              <BlockTree p={[x + 4, 0, 56]} scale={1.15} leaf="#F59E0B" />
            )}
          </React.Fragment>
        );
      })}
      {/* creekside cherry & pine accent trees */}
      <RoundTree p={[CREEK_X + 7, 0, -18]} leaf="#F472B6" scale={1.05} />
      <RoundTree p={[CREEK_X - 7, 0, 22]} leaf="#F472B6" scale={1.1} />
      <PineTree p={[CREEK_X + 7, 0, 28]} scale={1.3} />

      {/* ---- Terraced hillside rock plateaus framing horizon ---- */}
      <CliffMesa p={[-122, 0, -72]} w={42} d={38} h={16} />
      <CliffMesa p={[-48, 0, -86]} w={54} d={34} h={18} grass="#84CC16" />
      <CliffMesa p={[54, 0, -84]} w={58} d={36} h={20} />
      <CliffMesa p={[120, 0, -48]} w={38} d={52} h={15} grass="#84CC16" />
      <CliffMesa p={[112, 0, 58]} w={44} d={44} h={17} />
      <CliffMesa p={[-118, 0, 74]} w={46} d={40} h={16} grass="#84CC16" />
      <CliffMesa p={[10, 0, 96]} w={62} d={34} h={18} />
    </group>
  );
};

export const TownExteriorV2: React.FC<{
  location: ExteriorLocation;
  variant?: HouseVariant;
  night?: boolean;
  schoolName?: string;
}> = ({ location, variant = 'blue', night = false, schoolName }) => {
  const frame = useStoryFrame();
  const { rot, pos } = useMemo(() => {
    const a = anchorForV2(location, variant);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a.yaw);
    const p = new THREE.Vector3(...a.p).applyQuaternion(q).multiplyScalar(-1);
    return { rot: -a.yaw, pos: [p.x, p.y, p.z] as V3 };
  }, [location, variant]);

  return (
    <group rotation={[0, rot, 0]} position={pos}>
      <TownMapV2 night={night} t={frame / 30} schoolName={schoolName} />
    </group>
  );
};
