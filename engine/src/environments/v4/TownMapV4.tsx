import { useStoryFrame } from '../../storyTime';
import React, { useMemo } from 'react';

import * as THREE from 'three';
import { HouseVariantId } from '../../types/schema';
import { asphaltTex, Ball, Box, pavingTex, studTex } from '../kit';
import { House, HouseVariant } from '../town/buildings';
import { Bush, Car, Hydrant, Mailbox, PineTree, RoundTree, StreetSign, TrafficLight, TrashCan } from '../town/props';
import { ExteriorLocation } from '../town/TownMap';
import { PalmTree } from '../v3/TownMapV3';
import { StudioModel } from './StudioModel';

/**
 * v4 "Maple Lane" — a suburban street that mixes the bright procedural v1 houses (blue / yellow / red / white /
 * green, picket fences, flower beds) with the user's own Roblox Studio buildings (public/models/*.obj).
 * Main road runs along X at z = 0..14, north row fronts at z = -6 facing +Z, south row fronts at z = 20 facing -Z,
 * crossing road at x = 92. Studio exports have their door on different sides, so FRONT rotates each one to face +Z.
 */
type V3 = [number, number, number];

const FRONT: Record<string, number> = { House: Math.PI / 2, House2: -Math.PI / 2, House3: Math.PI / 2, PizzaShop: 0 };
/** footprint depth (studs, after FRONT) so the facade lands exactly on the row line */
const DEPTH: Record<string, number> = { House: 19.3, House2: 21, House3: 23.1, PizzaShop: 24 };

// Studio buildings alternate with v1 houses (V1_N / V1_S) so the street reads colourful, not a row of beige
const NORTH: Array<[string, number]> = [['PizzaShop', -44], ['House', 6], ['House3', 58]];
const SOUTH: Array<[string, number]> = [['House2', -44], ['House', 36]];
const V1_N: Array<[HouseVariant, number]> = [['blue', -16], ['yellow', 30]];
const V1_S: Array<[HouseVariant, number]> = [['red', -16], ['white', 12], ['green', 60]];
const V1_YARD = 12; // House(): front wall at +5, yard reaches +12
const N_FRONT = -6;
const S_FRONT = 20;

const placeN = (name: string, x: number): V3 => [x, 0, N_FRONT - DEPTH[name] / 2];
const placeS = (name: string, x: number): V3 => [x, 0, S_FRONT + DEPTH[name] / 2];

/** House variant -> which building the `house` location stands in front of. */
const HOUSE_SLOT: Record<HouseVariantId, { x: number; south: boolean }> = {
  blue: { x: -16, south: false },
  yellow: { x: 30, south: false },
  red: { x: -16, south: true },
  white: { x: 12, south: true },
  green: { x: 60, south: true },
};

export function anchorForV4(location: ExteriorLocation, variant: HouseVariantId = 'blue'): { p: V3; yaw: number } {
  switch (location) {
    case 'town_overview':
      return { p: [12, 0, 7], yaw: 0 };
    case 'shop':
      return { p: [-44, 0.2, -2.5], yaw: 0 };
    case 'house': {
      const s = HOUSE_SLOT[variant] ?? HOUSE_SLOT.blue;
      return s.south ? { p: [s.x, 0.2, S_FRONT - 3.5], yaw: Math.PI } : { p: [s.x, 0.2, N_FRONT + 3.5], yaw: 0 };
    }
    case 'crossroads':
      return { p: [92, 0, 6], yaw: 0 };
    case 'street':
    default:
      return { p: [-4, 0.2, -1.5], yaw: 0 };
  }
}

const Lamp: React.FC<{ p: V3; night: boolean }> = ({ p, night }) => (
  <group position={p}>
    <Box p={[0, 3.5, 0]} s={[0.35, 7, 0.35]} c="#1F2937" />
    <Box p={[0, 7.1, 0.6]} s={[0.9, 0.35, 1.6]} c="#1F2937" />
    <mesh position={[0, 6.85, 1.0]}>
      <boxGeometry args={[0.6, 0.15, 0.6]} />
      <meshStandardMaterial color="#FEF3C7" emissive="#FDE68A" emissiveIntensity={night ? 2.2 : 0.2} />
    </mesh>
    {night && <pointLight position={[0, 6.4, 1]} intensity={30} distance={18} color="#FDE68A" />}
  </group>
);

export const TownMapV4: React.FC<{ night?: boolean; t: number; bareAt?: V3 }> = ({ night = false, t, bareAt }) => {
  // a scene that brings its own facade (bakery_front, swap_house) removes the building on that plot, otherwise the
  // two overlap and z-fight (noisy speckled walls)
  const keep = (x: number, south: boolean) =>
    !bareAt || Math.abs(x - bareAt[0]) > 14 || south !== bareAt[2] > (N_FRONT + S_FRONT) / 2;
  const dashes = useMemo(() => Array.from({ length: 24 }, (_, i) => -110 + i * 9), []);
  const grass = useMemo(() => studTex('#5BC46A', '#3C9E4E', 130, 104), []);
  const roadX = useMemo(() => asphaltTex('#41464F', 38, 2), []);
  const roadZ = useMemo(() => asphaltTex('#41464F', 2, 38), []);
  const walk = useMemo(() => pavingTex('#D3CFC6', 75, 1.5), []);
  return (
    <group>
      {/* ground (Roblox stud grass) + road grid */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
        <planeGeometry args={[520, 420]} />
        <meshStandardMaterial map={grass} roughness={0.85} />
      </mesh>
      <Box p={[0, 0.02, 7]} s={[300, 0.1, 14]} c="#FFFFFF" map={roadX} />
      <Box p={[92, 0.03, 0]} s={[14, 0.1, 300]} c="#FFFFFF" map={roadZ} />
      <Box p={[0, 0.15, -3]} s={[300, 0.3, 6]} c="#FFFFFF" map={walk} />
      <Box p={[0, 0.15, 17]} s={[300, 0.3, 6]} c="#FFFFFF" map={walk} />
      {dashes.map((x) => (
        <Box key={x} p={[x, 0.09, 7]} s={[4, 0.02, 0.35]} c="#FACC15" />
      ))}
      {[-4.5, -1.5, 1.5, 4.5].map((dx) => (
        <Box key={dx} p={[92 + dx, 0.09, 7]} s={[1.6, 0.02, 12]} c="#F8FAFC" />
      ))}
      {[...Array(6)].map((_, i) => (
        <Box key={i} p={[84, 0.09, 1 + i * 2.3]} s={[2.6, 0.02, 1.2]} c="#F8FAFC" />
      ))}

      {/* the Studio buildings */}
      {NORTH.filter(([, x]) => keep(x, false)).map(([n, x]) => (
        <StudioModel key={`n${x}`} name={n} position={placeN(n, x)} rotationY={FRONT[n]} />
      ))}
      {SOUTH.filter(([, x]) => keep(x, true)).map(([n, x]) => (
        <StudioModel key={`s${x}`} name={n} position={placeS(n, x)} rotationY={FRONT[n] + Math.PI} />
      ))}
      {/* the colourful v1 houses in between (yard + picket fence + flowers come with House) */}
      {V1_N.filter(([, x]) => keep(x, false)).map(([v, x]) => (
        <group key={`vn${v}`} position={[x, 0, N_FRONT - V1_YARD]}>
          <House variant={v} night={night} />
        </group>
      ))}
      {V1_S.filter(([, x]) => keep(x, true)).map(([v, x]) => (
        <group key={`vs${v}`} position={[x, 0, S_FRONT + V1_YARD]} rotation={[0, Math.PI, 0]}>
          <House variant={v} night={night} />
        </group>
      ))}

      {/* lamps on the back edge of each sidewalk, between plots, so no camera looks through a pole */}
      {[-30, -4, 18, 44].map((x) => (
        <React.Fragment key={x}>
          <Lamp p={[x, 0.3, -5.4]} night={night} />
          <group rotation={[0, Math.PI, 0]} position={[x + 2, 0, 0]}>
            <Lamp p={[0, 0.3, -19.4]} night={night} />
          </group>
        </React.Fragment>
      ))}

      {/* street life: hydrants, mailboxes, bins, flower bushes, parked cars, crossing furniture */}
      <Hydrant p={[-26, 0.3, -4.2]} />
      <Hydrant p={[24, 0.3, 18.2]} />
      <Mailbox p={[-11, 0.3, -5]} c="#1D4ED8" />
      <Mailbox p={[35, 0.3, -5]} c="#B91C1C" />
      <Mailbox p={[-21, 0.3, 19]} r={[0, Math.PI, 0]} />
      <TrashCan p={[0.5, 0.3, -5]} />
      <TrashCan p={[48, 0.3, 19]} c="#1D4ED8" />
      {[-37, -7, 21, 46, 68].map((x, i) => (
        <Bush key={`bn${x}`} p={[x, 0.3, -7.6]} scale={0.9} flowers={['#F472B6', '#FACC15', '#F87171'][i % 3]} />
      ))}
      {[-31, -1, 25, 50].map((x, i) => (
        <Bush key={`bs${x}`} p={[x, 0.3, 21.6]} scale={0.9} flowers={['#A78BFA', '#FB7185', '#FDE047'][i % 3]} />
      ))}
      <Car p={[-60, 0, 11]} r={[0, Math.PI / 2, 0]} c="#2563EB" night={night} />
      <Car p={[74, 0, 2.8]} r={[0, -Math.PI / 2, 0]} c="#F59E0B" night={night} />
      <Car p={[96, 0, -40]} c="#16A34A" night={night} />
      <TrafficLight p={[84.6, 0.3, -1.4]} r={[0, -Math.PI / 2, 0]} lit="green" arm={5} />
      <TrafficLight p={[99.4, 0.3, 15.4]} r={[0, Math.PI / 2, 0]} lit="red" arm={5} />
      <StreetSign p={[100, 0.3, -1.4]} a="MAPLE LN" b="OAK AVE" />
      {[-60, 110, 130].map((x, i) => (
        <PalmTree key={x} p={[x, 0.3, i % 2 ? 26 : -12]} t={t} seed={i} />
      ))}
      {/* backdrop: mixed tree rows behind both house rows + rolling hills, so wide shots never end in empty grass */}
      {Array.from({ length: 16 }, (_, i) => -110 + i * 15).map((x, i) => (
        <React.Fragment key={x}>
          {i % 3 === 0 ? (
            <PineTree p={[x, 0, -46 - (i % 2) * 5]} scale={1.5} />
          ) : (
            <RoundTree p={[x, 0, -48 - (i % 3) * 5]} scale={1.6 + (i % 2) * 0.4} leaf={i % 2 ? '#16A34A' : '#22C55E'} />
          )}
          {i % 3 === 1 ? (
            <PineTree p={[x + 7, 0, 58 + (i % 2) * 5]} scale={1.4} />
          ) : (
            <RoundTree p={[x + 7, 0, 58 + (i % 3) * 5]} scale={1.5 + (i % 2) * 0.4} leaf={i % 2 ? '#15803D' : '#4ADE80'} />
          )}
        </React.Fragment>
      ))}
      {[
        [-120, -130, 45],
        [-30, -150, 60],
        [80, -140, 50],
        [170, -110, 55],
        [-160, 80, 55],
        [130, 130, 50],
        [10, 160, 65],
      ].map(([x, z, r], i) => (
        <Ball key={`hill${i}`} p={[x, -r * 0.55, z]} rad={r} c={i % 2 ? '#22C55E' : '#16A34A'} rough={0.9} />
      ))}
    </group>
  );
};

export const TownExteriorV4: React.FC<{ location: ExteriorLocation; variant?: HouseVariantId; night?: boolean; bare?: boolean }> = ({
  bare = false,
  location,
  variant = 'blue',
  night = false,
}) => {
  const frame = useStoryFrame();
  const { rot, pos } = useMemo(() => {
    const a = anchorForV4(location, variant);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a.yaw);
    const p = new THREE.Vector3(...a.p).applyQuaternion(q).multiplyScalar(-1);
    return { rot: -a.yaw, pos: [p.x, p.y, p.z] as V3 };
  }, [location, variant]);
  return (
    <group rotation={[0, rot, 0]} position={pos}>
      <TownMapV4 night={night} t={frame / 30} bareAt={bare ? anchorForV4(location, variant).p : undefined} />
    </group>
  );
};
