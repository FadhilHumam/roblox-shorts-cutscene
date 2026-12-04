import { useStoryFrame } from '../../storyTime';
import React, { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { BlockyProp, isBlockyProp } from '../../blocky/BlockyProps';

import { Ball, Box, cached, canvasTex, Cyl, Panel, plankTex, stripeTex, textTex, V3 } from '../kit';
import type { HouseVariantId, StagePropSpec } from '../../types/schema';
import { StudioModel } from '../v4/StudioModel';
import { Bouquet, FriesBox, HalteDesa, ParkBench, PetitionBook, ProtestBanner, ReceiptScroll, SoccerBall, Suitcase, LiftCar, LiftFront } from './romcomProps';
import { HeadAccessory } from '../../characters/Accessories';
import { DrinkGlass, DrinksTable, Handbag, PartyBalloons, PartyBanner, PhoneMode, PhoneScreen, SnackBag } from './partyProps';
import { BigCake, BigLeaf, Blanket, FlowerArch, FlowerPile, FruitBasket, Pillow, RuleBoard, TallyBoard } from './islandProps';
import {
  BoardGame,
  CeilingHole,
  DeskPhoto,
  Dollhouse,
  FoldingMat,
  GiantChair,
  LooseShoes,
  PrizeSlippers,
  PrizeTicket,
  RaffleBox,
  TicketRollStation,
} from './raffleProps';
import { BeachTrashCan, EvacHillSign, FloppingFish, HotelSideSign, TsunamiWave } from './tsunamiProps';

/** Street furniture, vegetation and vehicles. All face +Z unless rotated. */

export const BlockTree: React.FC<{ p: V3; scale?: number; leaf?: string }> = ({ p, scale = 1, leaf = '#16A34A' }) => (
  <group position={p} scale={scale}>
    <Box p={[0, 2.5, 0]} s={[1.2, 5, 1.2]} c="#78350F" shadow />
    <Box p={[0, 6.2, 0]} s={[4.6, 4.2, 4.6]} c={leaf} shadow />
    <Box p={[0, 8.6, 0]} s={[3.0, 1.4, 3.0]} c={leaf} shadow />
  </group>
);

export const RoundTree: React.FC<{ p: V3; scale?: number; leaf?: string }> = ({ p, scale = 1, leaf = '#22C55E' }) => (
  <group position={p} scale={scale}>
    <Cyl p={[0, 2.2, 0]} rt={0.45} rb={0.6} h={4.4} c="#7C4A1E" shadow />
    <Ball p={[0, 5.8, 0]} rad={2.6} c={leaf} shadow />
    <Ball p={[1.4, 5.0, 0.6]} rad={1.7} c={leaf} shadow />
    <Ball p={[-1.3, 5.2, -0.5]} rad={1.8} c={leaf} shadow />
  </group>
);

export const PineTree: React.FC<{ p: V3; scale?: number }> = ({ p, scale = 1 }) => (
  <group position={p} scale={scale}>
    <Cyl p={[0, 1.2, 0]} rt={0.4} h={2.4} c="#6B3F1D" />
    <mesh position={[0, 4.2, 0]} castShadow>
      <coneGeometry args={[2.6, 4.5, 8]} />
      <meshStandardMaterial color="#166534" roughness={0.8} />
    </mesh>
    <mesh position={[0, 6.6, 0]} castShadow>
      <coneGeometry args={[1.8, 3.4, 8]} />
      <meshStandardMaterial color="#15803D" roughness={0.8} />
    </mesh>
  </group>
);

export const Bush: React.FC<{ p: V3; scale?: number; c?: string; flowers?: string }> = ({ p, scale = 1, c = '#15803D', flowers }) => (
  <group position={p} scale={scale}>
    <Ball p={[0, 0.7, 0]} rad={1.0} c={c} sc={[1.3, 0.85, 1]} />
    <Ball p={[0.8, 0.55, 0.2]} rad={0.7} c={c} />
    <Ball p={[-0.8, 0.55, 0.1]} rad={0.7} c={c} />
    {flowers &&
      [
        [0.3, 1.35, 0.6],
        [-0.5, 1.2, 0.7],
        [0.9, 1.0, 0.7],
        [-0.9, 0.95, 0.6],
      ].map((fp, i) => <Ball key={i} p={fp as V3} rad={0.16} c={flowers} />)}
  </group>
);

export const PicketFence: React.FC<{ p: V3; length: number; r?: V3; c?: string }> = ({ p, length, r, c = '#F8FAFC' }) => {
  const n = Math.max(2, Math.round(length / 0.7));
  return (
    <group position={p} rotation={r}>
      <Box p={[0, 0.9, 0]} s={[length, 0.2, 0.12]} c={c} />
      <Box p={[0, 1.7, 0]} s={[length, 0.2, 0.12]} c={c} />
      {Array.from({ length: n }, (_, i) => (
        <Box key={i} p={[-length / 2 + (i + 0.5) * (length / n), 1.15, 0.08]} s={[0.36, 2.3, 0.1]} c={c} />
      ))}
    </group>
  );
};

export const MetalFence: React.FC<{ p: V3; length: number; r?: V3; h?: number }> = ({ p, length, r, h = 2.4 }) => {
  const n = Math.max(2, Math.round(length / 0.5));
  return (
    <group position={p} rotation={r}>
      <Box p={[0, h, 0]} s={[length, 0.14, 0.14]} c="#334155" metal={0.4} />
      <Box p={[0, 0.3, 0]} s={[length, 0.14, 0.14]} c="#334155" metal={0.4} />
      {Array.from({ length: n }, (_, i) => (
        <Box key={i} p={[-length / 2 + (i + 0.5) * (length / n), h / 2, 0]} s={[0.08, h, 0.08]} c="#334155" metal={0.4} />
      ))}
    </group>
  );
};

export const StreetLamp: React.FC<{ p: V3; r?: V3; night?: boolean }> = ({ p, r, night }) => (
  <group position={p} rotation={r}>
    <Cyl p={[0, 0.3, 0]} rt={0.35} rb={0.45} h={0.6} c="#1F2937" />
    <Cyl p={[0, 4.2, 0]} rt={0.14} h={8.2} c="#1F2937" metal={0.5} />
    <Box p={[0, 8.2, 0.9]} s={[0.2, 0.2, 1.8]} c="#1F2937" metal={0.5} />
    <Box p={[0, 8.0, 1.8]} s={[0.9, 0.35, 0.9]} c="#1F2937" />
    <Box p={[0, 7.78, 1.8]} s={[0.7, 0.12, 0.7]} c="#FEF9C3" e="#FDE68A" ei={night ? 2.2 : 0.2} />
  </group>
);

export const TrafficLight: React.FC<{ p: V3; r?: V3; lit?: 'red' | 'yellow' | 'green'; arm?: number }> = ({ p, r, lit = 'green', arm = 4 }) => (
  <group position={p} rotation={r}>
    <Cyl p={[0, 4, 0]} rt={0.16} h={8} c="#334155" metal={0.4} />
    <Box p={[0, 7.6, arm / 2]} s={[0.2, 0.2, arm]} c="#334155" metal={0.4} />
    <group position={[0, 6.7, arm - 0.2]}>
      <Box s={[0.9, 2.4, 0.7]} c="#111827" />
      {(['red', 'yellow', 'green'] as const).map((col, i) => {
        const hex = col === 'red' ? '#EF4444' : col === 'yellow' ? '#FACC15' : '#22C55E';
        return (
          <Ball
            key={col}
            p={[0, 0.75 - i * 0.75, 0.36]}
            rad={0.25}
            c={lit === col ? hex : '#1F2937'}
            e={lit === col ? hex : undefined}
            ei={1.6}
            rough={0.2}
          />
        );
      })}
    </group>
  </group>
);

export const StreetSign: React.FC<{ p: V3; r?: V3; a: string; b: string }> = ({ p, r, a, b }) => {
  const ta = textTex([{ text: a, color: '#FFFFFF', size: 120 }], { w: 1024, h: 200, bg: '#15803D', border: '#FFFFFF', borderWidth: 14 });
  const tb = textTex([{ text: b, color: '#FFFFFF', size: 120 }], { w: 1024, h: 200, bg: '#15803D', border: '#FFFFFF', borderWidth: 14 });
  return (
    <group position={p} rotation={r}>
      <Cyl p={[0, 3, 0]} rt={0.1} h={6} c="#475569" metal={0.5} />
      <group position={[0, 5.8, 0]}>
        <Panel p={[0, 0, 0.06]} w={3.2} h={0.62} map={ta} />
        <Panel p={[0, 0, -0.06]} r={[0, Math.PI, 0]} w={3.2} h={0.62} map={ta} />
      </group>
      <group position={[0, 5.1, 0]} rotation={[0, Math.PI / 2, 0]}>
        <Panel p={[0, 0, 0.06]} w={3.2} h={0.62} map={tb} />
        <Panel p={[0, 0, -0.06]} r={[0, Math.PI, 0]} w={3.2} h={0.62} map={tb} />
      </group>
    </group>
  );
};

export const StopSign: React.FC<{ p: V3; r?: V3 }> = ({ p, r }) => {
  const t = textTex([{ text: 'STOP', color: '#FFFFFF', size: 300 }], { w: 512, h: 512, bg: '#DC2626' });
  return (
    <group position={p} rotation={r}>
      <Cyl p={[0, 2.3, 0]} rt={0.08} h={4.6} c="#94A3B8" metal={0.5} />
      <mesh position={[0, 4.6, 0.06]} rotation={[0, 0, Math.PI / 8]}>
        <circleGeometry args={[0.85, 8]} />
        <meshStandardMaterial map={t} />
      </mesh>
    </group>
  );
};

export const Hydrant: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Cyl p={[0, 0.9, 0]} rt={0.48} rb={0.56} h={1.8} c="#DC2626" rough={0.35} shadow />
    <Ball p={[0, 1.8, 0]} rad={0.48} c="#B91C1C" rough={0.35} />
    <Cyl p={[0, 1.2, 0]} r={[0, 0, Math.PI / 2]} rt={0.2} h={1.35} c="#E2E8F0" metal={0.5} />
  </group>
);

export const TrashCan: React.FC<{ p: V3; c?: string }> = ({ p, c = '#166534' }) => (
  <group position={p}>
    <Cyl p={[0, 1.0, 0]} rt={0.75} rb={0.65} h={2} c={c} shadow />
    <Cyl p={[0, 2.08, 0]} rt={0.82} h={0.16} c="#1F2937" />
  </group>
);

export const Bench: React.FC<{ p: V3; r?: V3; c?: string }> = ({ p, r, c = '#92400E' }) => (
  <group position={p} rotation={r}>
    <Box p={[0, 1.2, 0]} s={[4.2, 0.22, 1.3]} c={c} shadow />
    <Box p={[0, 2.1, -0.6]} s={[4.2, 1.0, 0.18]} c={c} />
    {[-1.7, 1.7].map((x) => (
      <React.Fragment key={x}>
        <Box p={[x, 0.6, 0]} s={[0.2, 1.2, 1.2]} c="#1F2937" metal={0.4} />
        <Box p={[x, 1.7, -0.6]} s={[0.2, 1.2, 0.2]} c="#1F2937" metal={0.4} />
      </React.Fragment>
    ))}
  </group>
);

export const Mailbox: React.FC<{ p: V3; r?: V3; c?: string }> = ({ p, r, c = '#1F2937' }) => (
  <group position={p} rotation={r}>
    <Box p={[0, 1.0, 0]} s={[0.25, 2.0, 0.25]} c="#78350F" />
    <Box p={[0, 2.2, 0]} s={[0.7, 0.6, 1.2]} c={c} metal={0.3} />
    <Cyl p={[0, 2.5, 0]} r={[Math.PI / 2, 0, 0]} rt={0.35} h={1.2} c={c} metal={0.3} />
    <Box p={[0.4, 2.6, 0.2]} s={[0.06, 0.6, 0.15]} c="#DC2626" />
  </group>
);

export const BusStop: React.FC<{ p: V3; r?: V3 }> = ({ p, r }) => {
  const sign = textTex([{ text: 'BUS', color: '#FFFFFF', size: 150 }], { w: 512, h: 256, bg: '#2563EB' });
  return (
    <group position={p} rotation={r}>
      <Box p={[0, 4.4, 0]} s={[6, 0.25, 2.4]} c="#334155" />
      <Box p={[0, 2.2, -1.1]} s={[6, 4.2, 0.1]} c="#BAE6FD" opacity={0.45} rough={0.1} />
      {[-2.9, 2.9].map((x) => (
        <Box key={x} p={[x, 2.2, -1.1]} s={[0.18, 4.4, 0.18]} c="#334155" />
      ))}
      <Box p={[0, 1.0, -0.6]} s={[4.6, 0.2, 0.9]} c="#64748B" />
      <Cyl p={[3.6, 2.6, 0.4]} rt={0.08} h={5.2} c="#64748B" />
      <Panel p={[3.6, 5.0, 0.48]} w={1.4} h={0.7} map={sign} />
    </group>
  );
};

/** Blocky family car. Front faces +Z. */
export const Car: React.FC<{ p: V3; r?: V3; c?: string; night?: boolean }> = ({ p, r, c = '#DC2626', night }) => (
  <group position={p} rotation={r}>
    <Box p={[0, 1.15, 0]} s={[3.6, 1.3, 7.0]} c={c} rough={0.3} metal={0.2} shadow />
    <Box p={[0, 2.35, -0.5]} s={[3.2, 1.15, 3.6]} c={c} rough={0.3} metal={0.2} shadow />
    <Box p={[0, 2.35, 1.31]} s={[2.9, 0.9, 0.08]} c="#1E293B" rough={0.1} metal={0.5} r={[-0.25, 0, 0]} />
    <Box p={[0, 2.35, -2.31]} s={[2.9, 0.9, 0.08]} c="#1E293B" rough={0.1} metal={0.5} />
    {[-1, 1].map((s) => (
      <Box key={s} p={[s * 1.61, 2.35, -0.5]} s={[0.04, 0.85, 3.2]} c="#1E293B" rough={0.1} metal={0.5} />
    ))}
    {[
      [-1.7, 0.55, 2.3],
      [1.7, 0.55, 2.3],
      [-1.7, 0.55, -2.3],
      [1.7, 0.55, -2.3],
    ].map((wp, i) => (
      <group key={i} position={wp as V3}>
        <Cyl r={[0, 0, Math.PI / 2]} rt={0.62} h={0.5} c="#111827" rough={0.9} />
        <Cyl r={[0, 0, Math.PI / 2]} rt={0.32} h={0.54} c="#CBD5E1" metal={0.6} />
      </group>
    ))}
    {[-1.15, 1.15].map((x) => (
      <React.Fragment key={x}>
        <Box p={[x, 1.25, 3.52]} s={[0.8, 0.4, 0.06]} c="#FEF9C3" e="#FEF08A" ei={night ? 2 : 0.3} />
        <Box p={[x, 1.25, -3.52]} s={[0.8, 0.35, 0.06]} c="#DC2626" e="#EF4444" ei={night ? 1.5 : 0.3} />
      </React.Fragment>
    ))}
    <Box p={[0, 0.75, 3.55]} s={[3.4, 0.35, 0.15]} c="#94A3B8" metal={0.6} />
  </group>
);

export const SchoolBus: React.FC<{ p: V3; r?: V3 }> = ({ p, r }) => {
  const label = textTex([{ text: 'SCHOOL BUS', color: '#111827', size: 120 }], { w: 1024, h: 180, bg: '#FACC15' });
  return (
    <group position={p} rotation={r}>
      <Box p={[0, 2.6, 0]} s={[4.2, 4.0, 16]} c="#FACC15" rough={0.4} shadow />
      <Box p={[0, 1.6, 8.8]} s={[4.0, 2.0, 1.8]} c="#FACC15" rough={0.4} shadow />
      <Box p={[0, 1.0, 0]} s={[4.25, 0.3, 16]} c="#111827" />
      {Array.from({ length: 6 }, (_, i) => (
        <React.Fragment key={i}>
          <Box p={[2.12, 3.4, -6 + i * 2.3]} s={[0.05, 1.3, 1.8]} c="#1E293B" rough={0.1} />
          <Box p={[-2.12, 3.4, -6 + i * 2.3]} s={[0.05, 1.3, 1.8]} c="#1E293B" rough={0.1} />
        </React.Fragment>
      ))}
      <Box p={[0, 3.4, 8.02]} s={[3.6, 1.4, 0.05]} c="#1E293B" rough={0.1} />
      <Panel p={[2.14, 2.0, 0]} r={[0, Math.PI / 2, 0]} w={7} h={1.2} map={label} />
      <Panel p={[-2.14, 2.0, 0]} r={[0, -Math.PI / 2, 0]} w={7} h={1.2} map={label} />
      {[
        [-2.1, 0.8, 6],
        [2.1, 0.8, 6],
        [-2.1, 0.8, -5],
        [2.1, 0.8, -5],
      ].map((wp, i) => (
        <Cyl key={i} p={wp as V3} r={[0, 0, Math.PI / 2]} rt={0.8} h={0.6} c="#111827" rough={0.9} />
      ))}
    </group>
  );
};

export const BikeRack: React.FC<{ p: V3; r?: V3 }> = ({ p, r }) => (
  <group position={p} rotation={r}>
    {[-1.5, -0.5, 0.5, 1.5].map((x) => (
      <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.7, 0.07, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.6} roughness={0.3} />
      </mesh>
    ))}
  </group>
);

export const Flagpole: React.FC<{ p: V3; t: number }> = ({ p, t }) => (
  <group position={p}>
    <Box p={[0, 0.25, 0]} s={[1.6, 0.5, 1.6]} c="#CBD5E1" />
    <Cyl p={[0, 7, 0]} rt={0.12} h={14} c="#E2E8F0" metal={0.6} />
    <Ball p={[0, 14.1, 0]} rad={0.25} c="#FACC15" rough={0.2} />
    <group position={[0, 12.6, 0]}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Box
          key={i}
          p={[0.35 + i * 0.6, Math.sin(t * 4 - i * 0.8) * 0.12 * i * 0.3, Math.sin(t * 3 - i) * 0.1 * i]}
          s={[0.62, 2.2, 0.06]}
          c={i < 2 ? '#1D4ED8' : i % 2 ? '#FFFFFF' : '#DC2626'}
        />
      ))}
    </group>
  </group>
);

export const VendingMachine: React.FC<{ p: V3; r?: V3; night?: boolean }> = ({ p, r, night }) => {
  const label = textTex([{ text: 'BLOXY COLA', color: '#FFFFFF', size: 110 }], { w: 1024, h: 256, bg: '#B91C1C' });
  return (
    <group position={p} rotation={r}>
      <Box p={[0, 2.5, 0]} s={[2.4, 5, 1.6]} c="#DC2626" shadow />
      <Box p={[-0.3, 2.9, 0.81]} s={[1.5, 2.8, 0.05]} c="#FECACA" e="#FCA5A5" ei={night ? 1.2 : 0.3} />
      <Panel p={[0, 4.6, 0.82]} w={2.2} h={0.55} map={label} />
      <Box p={[0.8, 2.9, 0.82]} s={[0.4, 1.4, 0.05]} c="#1F2937" />
      <Box p={[0, 0.9, 0.82]} s={[1.6, 0.5, 0.05]} c="#111827" />
    </group>
  );
};

/** Procedural sheep-clouds, sheared clouds, wool tufts, pillow stacks & dark storm cloud. */
export const CloudProp: React.FC<{
  kind: 'white' | 'sheared' | 'storm' | 'tufts' | 'pillow_pile';
  p: V3;
  rY?: number;
  scale?: number;
  t: number;
  seed?: number;
}> = ({ kind, p, rY = 0, scale = 1, t, seed = 0 }) => {
  if (kind === 'tufts') {
    return (
      <group position={p} rotation={[0, rY, 0]} scale={scale}>
        {[
          [-0.9, 0.32, 0.3, 0.42],
          [0.0, 0.38, -0.2, 0.48],
          [0.8, 0.28, 0.4, 0.36],
          [0.3, 0.25, 0.85, 0.32],
        ].map(([x, y, z, rad], i) => (
          <Ball key={i} p={[x, y, z]} rad={rad} c="#FFFFFF" rough={0.85} shadow />
        ))}
      </group>
    );
  }

  if (kind === 'pillow_pile') {
    return (
      <group position={p} rotation={[0, rY, 0]} scale={scale}>
        {[
          [0, 0.36, 0, 0.1],
          [-0.25, 0.96, 0.15, -0.25],
          [0.2, 1.54, -0.1, 0.4],
        ].map(([x, y, z, ry], i) => (
          <group key={i} position={[x, y, z]} rotation={[0, ry, 0]}>
            <Box p={[0, 0, 0]} s={[2.0, 0.56, 1.45]} c="#FFFFFF" rough={0.8} shadow />
            <Box p={[0, 0, 0]} s={[2.06, 0.12, 1.5]} c="#BAE6FD" rough={0.6} />
          </group>
        ))}
      </group>
    );
  }

  if (kind === 'sheared') {
    const sh = Math.sin(t * 7 + seed) * 0.04;
    return (
      <group position={[p[0], p[1] + Math.abs(sh), p[2]]} rotation={[0, rY, 0]} scale={scale}>
        {/* Shaved skinny pink-grey core under remaining wool tufts */}
        <Box p={[0, 1.25, 0]} s={[1.8, 1.15, 2.5]} c="#E2E8F0" rough={0.75} shadow />
        <Ball p={[0, 1.45, -1.25]} rad={0.85} c="#FFFFFF" rough={0.85} shadow />
        {/* Fluffy sheep head still intact with wide surprised eyes */}
        <Ball p={[0, 1.75, 1.35]} rad={0.95} c="#FFFFFF" rough={0.85} shadow />
        <Ball p={[0, 2.25, 0.85]} rad={0.75} c="#F8FAFC" rough={0.85} />
        {[-0.85, 0.85].map((ex, i) => (
          <Ball key={i} p={[ex, 1.55, 1.45]} rad={0.34} sc={[1.3, 0.7, 0.7]} c="#CBD5E1" rough={0.8} />
        ))}
        {[-0.3, 0.3].map((ex, i) => (
          <React.Fragment key={i}>
            <Ball p={[ex, 1.78, 2.22]} rad={0.16} c="#FFFFFF" />
            <Ball p={[ex, 1.78, 2.34]} rad={0.09} c="#0F172A" />
          </React.Fragment>
        ))}
        {[-0.6, 0.6].map((lx) =>
          [-0.8, 0.8].map((lz) => (
            <Cyl key={`${lx}:${lz}`} p={[lx, 0.45, lz]} rt={0.18} h={0.9} c="#94A3B8" rough={0.7} shadow />
          ))
        )}
      </group>
    );
  }

  if (kind === 'storm') {
    const rumble = Math.sin(t * 22 + seed) * 0.06;
    const flash = Math.sin(t * 11 + seed * 3) > 0.72 || Math.sin(t * 7.3 + 1.4) > 0.85;
    const dropOffset = (i: number) => 3.0 - (((t * 14 + i * 1.3) % 3.4));
    return (
      <group position={[p[0] + rumble, p[1], p[2]]} rotation={[0, rY, 0]} scale={scale}>
        {/* Menacing stacked dark charcoal thunderhead puffs */}
        {[
          [0, 3.0, 0, 1.65, '#1E293B'],
          [-1.35, 2.85, 0.25, 1.25, '#334155'],
          [1.35, 2.85, -0.15, 1.25, '#1E293B'],
          [-0.65, 4.05, 0.1, 1.2, '#0F172A'],
          [0.7, 4.0, -0.1, 1.15, '#1E293B'],
          [0, 3.1, 1.15, 1.05, '#334155'],
          [0, 3.05, -1.15, 1.05, '#0F172A'],
        ].map(([x, y, z, rad, c], i) => (
          <Ball key={i} p={[x as number, y as number, z as number]} rad={rad as number} c={c as string} rough={0.9} shadow />
        ))}
        {/* Glowing angry storm eyes */}
        {[-0.45, 0.45].map((ex, i) => (
          <Box
            key={i}
            p={[ex, 3.25, 2.05]}
            r={[0, 0, i === 0 ? -0.28 : 0.28]}
            s={[0.42, 0.16, 0.12]}
            c={flash ? '#FEF08A' : '#EF4444'}
            e={flash ? '#FACC15' : '#DC2626'}
            ei={flash ? 2.4 : 1.4}
          />
        ))}
        {/* Falling rain streaks under cloud */}
        {[-1.5, -0.8, 0.0, 0.9, 1.5].map((rx, i) => (
          <Box
            key={i}
            p={[rx, Math.max(0.25, dropOffset(i)), (i % 2 ? 0.5 : -0.4)]}
            s={[0.06, 0.55, 0.06]}
            c="#7DD3FC"
            opacity={0.75}
          />
        ))}
        {/* Flashing jagged lightning bolt */}
        {flash && (
          <group position={[0.15, 1.5, 0.35]}>
            <Box p={[-0.15, 0.6, 0]} r={[0, 0, -0.35]} s={[0.24, 1.35, 0.16]} c="#FEF08A" e="#FACC15" ei={2.6} />
            <Box p={[0.18, -0.45, 0]} r={[0, 0, -0.45]} s={[0.2, 1.25, 0.16]} c="#FEF08A" e="#FACC15" ei={2.6} />
            <pointLight position={[0, 0.2, 0.6]} intensity={24} distance={14} color="#FDE047" />
          </group>
        )}
      </group>
    );
  }

  // Default: 'white' sleeping cloud-sheep
  const breath = Math.sin(t * 2.2 + seed) * 0.05;
  return (
    <group position={[p[0], p[1] + breath * 0.4, p[2]]} rotation={[0, rY, 0]} scale={[scale * (1 + breath * 0.25), scale * (1 - breath * 0.15), scale * (1 + breath * 0.25)]}>
      {[
        [0, 1.45, 0, 1.25, '#FFFFFF'],
        [-0.95, 1.3, 0.2, 0.92, '#FFFFFF'],
        [0.95, 1.3, -0.1, 0.92, '#FFFFFF'],
        [-0.55, 1.95, 0.1, 0.88, '#F8FAFC'],
        [0.55, 1.95, -0.1, 0.88, '#F8FAFC'],
        [0, 1.35, -1.0, 0.95, '#F1F5F9'],
        [0, 1.55, 1.15, 0.86, '#FFFFFF'],
      ].map(([x, y, z, rad, c], i) => (
        <Ball key={i} p={[x as number, y as number, z as number]} rad={rad as number} c={c as string} rough={0.85} shadow />
      ))}
      {/* Floppy cloud-sheep ears */}
      {[-0.82, 0.82].map((ex, i) => (
        <Ball key={i} p={[ex, 1.38, 1.35]} rad={0.34} sc={[1.3, 0.65, 0.7]} c="#CBD5E1" rough={0.85} />
      ))}
      {/* Closed napping eyes */}
      {[-0.28, 0.28].map((ex, i) => (
        <Box key={i} p={[ex, 1.56, 1.96]} s={[0.28, 0.07, 0.06]} c="#334155" />
      ))}
      {/* Stubby tucked sheep legs */}
      {[-0.6, 0.6].map((lx) =>
        [-0.7, 0.7].map((lz) => (
          <Cyl key={`${lx}:${lz}`} p={[lx, 0.3, lz]} rt={0.19} h={0.6} c="#CBD5E1" rough={0.8} shadow />
        ))
      )}
    </group>
  );
};

const SWAP_HOUSE_MODEL: Record<HouseVariantId, { name: string; rot: number }> = {
  blue: { name: 'House', rot: Math.PI / 2 },
  yellow: { name: 'House2', rot: -Math.PI / 2 },
  green: { name: 'House3', rot: Math.PI / 2 },
  red: { name: 'House3', rot: Math.PI / 2 },
  white: { name: 'House', rot: Math.PI / 2 },
};

const GoldenLoafMesh: React.FC<{ p: V3; scale?: number; glow?: boolean }> = ({ p, scale = 1, glow = false }) => (
  <group position={p} scale={scale}>
    <Box p={[0, 0.24, 0]} s={[1.05, 0.48, 0.62]} c="#D97706" e={glow ? '#F59E0B' : undefined} ei={glow ? 0.3 : 0} rough={0.6} shadow />
    <Box p={[0, 0.48, 0]} s={[0.88, 0.14, 0.5]} c="#92400E" rough={0.7} />
    {[-0.25, 0, 0.25].map((sx, i) => (
      <Box key={i} p={[sx, 0.55, 0]} s={[0.12, 0.05, 0.34]} r={[0, 0.35, 0]} c="#FDE68A" />
    ))}
  </group>
);

function polaroidFrontTex() {
  return cached('polaroid:front:v1', () =>
    canvasTex(512, 620, (ctx) => {
      // Vintage cream cardstock border
      ctx.fillStyle = '#FAF5E8';
      ctx.fillRect(0, 0, 512, 620);
      ctx.strokeStyle = '#E5DEC9';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 504, 612);

      // Photo window (square 444x444)
      const px = 34, py = 36, pw = 444, ph = 444;
      const sky = ctx.createLinearGradient(0, py, 0, py + ph * 0.68);
      sky.addColorStop(0, '#7DD3FC');
      sky.addColorStop(1, '#E0F2FE');
      ctx.fillStyle = sky;
      ctx.fillRect(px, py, pw, ph);

      // Warm sun & soft clouds
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(px + 375, py + 72, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      for (const [cx, cy, r] of [[110, 86, 26], [138, 80, 32], [168, 88, 24], [285, 110, 22], [312, 104, 28]]) {
        ctx.beginPath();
        ctx.arc(px + cx, py + cy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Park grass
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(px, py + 286, pw, ph - 286);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(px, py + 318, pw, ph - 318);

      // Playground slide & swing silhouette in background
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(px + 54, py + 178, 16, 118);
      ctx.fillRect(px + 106, py + 178, 16, 118);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(px + 48, py + 166, 82, 22);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(px + 120, py + 186);
      ctx.lineTo(px + 174, py + 292);
      ctx.stroke();

      // Swing frame on right
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(px + 320, py + 292);
      ctx.lineTo(px + 345, py + 175);
      ctx.lineTo(px + 408, py + 175);
      ctx.lineTo(px + 426, py + 292);
      ctx.stroke();

      // 3 cute Roblox kids standing arm-in-arm in foreground (Mila, Aku, Maya)
      const drawKid = (kx: number, ky: number, shirt: string, hair: string, bob: boolean) => {
        // Legs
        ctx.fillStyle = '#334155';
        ctx.fillRect(kx - 20, ky + 48, 16, 44);
        ctx.fillRect(kx + 4, ky + 48, 16, 44);
        // Torso
        ctx.fillStyle = shirt;
        ctx.fillRect(kx - 26, ky - 4, 52, 54);
        // Arms
        ctx.fillStyle = '#F5DEC9';
        ctx.fillRect(kx - 42, ky - 2, 16, 42);
        ctx.fillRect(kx + 26, ky - 2, 16, 42);
        // Head
        ctx.fillStyle = '#F5DEC9';
        ctx.beginPath();
        ctx.roundRect(kx - 22, ky - 50, 44, 42, 10);
        ctx.fill();
        // Hair
        ctx.fillStyle = hair;
        ctx.fillRect(kx - 24, ky - 56, 48, 18);
        if (bob) {
          ctx.fillRect(kx - 26, ky - 44, 10, 32);
          ctx.fillRect(kx + 16, ky - 44, 10, 32);
        }
        // Happy eyes & smile
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(kx - 8, ky - 28, 3.5, 0, Math.PI * 2);
        ctx.arc(kx + 8, ky - 28, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(kx, ky - 20, 8, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      };
      drawKid(px + 132, py + 312, '#EC4899', '#3E2216', true);  // Mila
      drawKid(px + 222, py + 306, '#3B82F6', '#23120B', false); // Aku
      drawKid(px + 312, py + 312, '#A855F7', '#3E2216', true);  // Maya

      // Inner photo shadow border
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 5;
      ctx.strokeRect(px, py, pw, ph);

      // Handwritten marker caption on white bottom margin
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 34px "Comic Sans MS", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TAMAN BERMAIN ♥', 256, 558);
    })
  );
}

function polaroidBackTex() {
  return cached('polaroid:back:v1', () =>
    canvasTex(512, 620, (ctx) => {
      // Aged paper back
      ctx.fillStyle = '#F5EFE0';
      ctx.fillRect(0, 0, 512, 620);
      ctx.strokeStyle = '#D6CEBC';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 502, 610);

      // Faint ruled lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      for (let y = 160; y <= 460; y += 68) {
        ctx.beginPath();
        ctx.moveTo(42, y);
        ctx.lineTo(470, y);
        ctx.stroke();
      }

      // Small vintage stamp top-right
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3;
      ctx.strokeRect(334, 42, 134, 46);
      ctx.fillStyle = '#64748B';
      ctx.font = '700 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MEMORI LAMA', 401, 71);

      // Bold black marker promise text
      ctx.save();
      ctx.translate(256, 290);
      ctx.rotate(-0.03);
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 44px "Comic Sans MS", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Nanti kalau gede,', 0, -76);
      ctx.fillText('aku jagain', 0, -6);
      ctx.fillStyle = '#DC2626';
      ctx.fillText('kalian berdua!', 0, 68);
      ctx.restore();

      // Cute hand-drawn heart doodle at bottom
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(256, 535);
      ctx.bezierCurveTo(212, 500, 214, 456, 256, 476);
      ctx.bezierCurveTo(298, 456, 300, 500, 256, 535);
      ctx.stroke();
    })
  );
}

/** "Utang sepuluh tahun" photo: little me holding HER ice cream, little her pouting next to me. */
function icecreamFrontTex() {
  return cached('polaroid:icecream:front:v1', () =>
    canvasTex(512, 620, (ctx) => {
      ctx.fillStyle = '#FAF5E8';
      ctx.fillRect(0, 0, 512, 620);
      ctx.strokeStyle = '#E5DEC9';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 504, 612);
      const px = 34, py = 36, pw = 444, ph = 444;
      // faded old-photo sky + park
      const sky = ctx.createLinearGradient(0, py, 0, py + ph);
      sky.addColorStop(0, '#9FD8E8');
      sky.addColorStop(0.6, '#F3E7C6');
      ctx.fillStyle = sky;
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#86B86A';
      ctx.fillRect(px, py + 300, pw, ph - 300);
      // ice cream cart in the back
      ctx.fillStyle = '#F9A8D4';
      ctx.fillRect(px + 300, py + 196, 110, 80);
      ctx.fillStyle = '#FDF2F8';
      for (let i = 0; i < 5; i++) ctx.fillRect(px + 300 + i * 22, py + 170, 11, 26);
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(px + 325, py + 286, 14, 0, Math.PI * 2);
      ctx.arc(px + 385, py + 286, 14, 0, Math.PI * 2);
      ctx.fill();
      const kid = (kx: number, ky: number, shirt: string, hair: string, girl: boolean, mood: 'grin' | 'pout') => {
        ctx.fillStyle = '#334155';
        ctx.fillRect(kx - 20, ky + 48, 16, 44);
        ctx.fillRect(kx + 4, ky + 48, 16, 44);
        ctx.fillStyle = shirt;
        ctx.fillRect(kx - 26, ky - 4, 52, 54);
        ctx.fillStyle = '#F5DEC9';
        ctx.fillRect(kx - 42, ky - 2, 16, 42);
        ctx.fillRect(kx + 26, ky - 2, 16, 42);
        ctx.beginPath();
        ctx.roundRect(kx - 22, ky - 50, 44, 42, 10);
        ctx.fill();
        ctx.fillStyle = hair;
        ctx.fillRect(kx - 24, ky - 56, 48, 18);
        if (girl) {
          ctx.fillRect(kx - 27, ky - 44, 10, 40);
          ctx.fillRect(kx + 17, ky - 44, 10, 40);
        }
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(kx - 8, ky - 30, 3.5, 0, Math.PI * 2);
        ctx.arc(kx + 8, ky - 30, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (mood === 'grin') ctx.arc(kx, ky - 22, 8, 0.15 * Math.PI, 0.85 * Math.PI);
        else ctx.arc(kx, ky - 12, 7, 1.2 * Math.PI, 1.8 * Math.PI);
        ctx.stroke();
      };
      kid(px + 150, py + 318, '#3B82F6', '#23120B', false, 'grin'); // little me
      kid(px + 262, py + 322, '#F472B6', '#5B3A29', true, 'pout'); // little her
      // the ice cream cone in MY raised hand (it is hers)
      const cx = px + 104, cy = py + 262;
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy);
      ctx.lineTo(cx + 16, cy);
      ctx.lineTo(cx, cy + 44);
      ctx.fill();
      ctx.fillStyle = '#FBCFE8';
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDF2F8';
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 30, 15, 0, Math.PI * 2);
      ctx.fill();
      // her hand reaching for it + a tear
      ctx.fillStyle = '#F5DEC9';
      ctx.fillRect(px + 196, py + 300, 40, 14);
      ctx.fillStyle = '#60A5FA';
      ctx.beginPath();
      ctx.arc(px + 280, py + 285, 5, 0, Math.PI * 2);
      ctx.fill();
      // age: warm fade + inner border
      ctx.fillStyle = 'rgba(214, 170, 90, 0.16)';
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 5;
      ctx.strokeRect(px, py, pw, ph);
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 34px "Comic Sans MS", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('10 TAHUN LALU', 256, 558);
    })
  );
}

function icecreamBackTex() {
  return cached('polaroid:icecream:back:v1', () =>
    canvasTex(512, 620, (ctx) => {
      ctx.fillStyle = '#F5EFE0';
      ctx.fillRect(0, 0, 512, 620);
      ctx.strokeStyle = '#D6CEBC';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 502, 610);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      for (let y = 160; y <= 460; y += 68) {
        ctx.beginPath();
        ctx.moveTo(42, y);
        ctx.lineTo(470, y);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(256, 250);
      ctx.rotate(-0.03);
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 46px "Comic Sans MS", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Ganti satu', 0, -80);
      ctx.fillStyle = '#DC2626';
      ctx.fillText('jalan-jalan', 0, -10);
      ctx.fillStyle = '#0F172A';
      ctx.fillText('kalau sudah', 0, 60);
      ctx.fillText('besar.', 0, 130);
      ctx.restore();
      // two kid signatures + heart
      ctx.fillStyle = '#334155';
      ctx.font = 'italic 700 28px "Comic Sans MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ttd: aku  &  dia', 256, 470);
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(256, 580);
      ctx.bezierCurveTo(212, 545, 214, 501, 256, 521);
      ctx.bezierCurveTo(298, 501, 300, 545, 256, 580);
      ctx.stroke();
    })
  );
}

/** Double-sided chunky Polaroid photo prop (reused in both stage insert shots and character hand). */
export const PolaroidMesh: React.FC<{ p?: V3; scale?: number; back?: boolean; variant?: 'park' | 'icecream' }> = ({
  p = [0, 0, 0],
  scale = 1,
  back = false,
  variant = 'park',
}) => {
  const frontTex = useMemo(() => (variant === 'icecream' ? icecreamFrontTex() : polaroidFrontTex()), [variant]);
  const backTex = useMemo(() => (variant === 'icecream' ? icecreamBackTex() : polaroidBackTex()), [variant]);
  return (
    <group position={p} rotation={[0, back ? Math.PI : 0, 0]} scale={scale}>
      {/* Level (a): thick rounded cardstock body (center y = 1.6 so bottom sits at y = 0) */}
      <RoundedBox position={[0, 1.6, 0]} args={[2.6, 3.2, 0.24]} radius={0.07} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial color="#FAF5E8" roughness={0.65} />
      </RoundedBox>
      {/* Level (b): front photo print & back marker promise, >= 0.055 studs clear of 0.12 half-depth */}
      <Panel p={[0, 1.6, 0.178]} w={2.44} h={2.96} map={frontTex} />
      <Panel p={[0, 1.6, -0.178]} r={[0, Math.PI, 0]} w={2.44} h={2.96} map={backTex} />
      {/* Level (c): warm masking tape tab at top edge + silver corner paperclip detail */}
      <Box p={[0, 3.16, 0]} r={[0, 0, -0.06]} s={[0.88, 0.26, 0.34]} c="#FDE68A" rough={0.75} />
      <Box p={[1.18, 2.55, 0]} s={[0.24, 0.56, 0.34]} c="#94A3B8" metal={0.75} rough={0.25} />
    </group>
  );
};

/** Modular story stage props: houses, signs, milk crate, map board, bakery shopfront, rewinding clock & bread rack. */
export const WorldProp: React.FC<{ spec: StagePropSpec; p: V3; scale: number }> = ({ spec, p, scale }) => {
  const frame = useStoryFrame();
  if (isBlockyProp(spec.kind)) {
    return (
      <group position={p} rotation={[spec.rotationX ?? 0, spec.rotationY ?? 0, spec.rotationZ ?? 0]}>
        <BlockyProp id={spec.kind} t={frame / 30} scale={scale} opts={{ ...spec.opts, text: spec.label, color: spec.color }} />
      </group>
    );
  }

  const label = spec.label || (spec.kind === 'block_sign' ? 'BLOCK 4' : spec.kind === 'map_board' ? 'MAPLE LANE' : spec.kind === 'bakery_front' ? 'GOLDEN LOAF BAKERY' : spec.kind === 'bakery_clock' ? '12:00|11:00' : spec.kind === 'bread_rack' ? '1 LOAF LEFT' : 'MILK');
  const timedActive =
    (spec.kind === 'bakery_clock' || spec.kind === 'sunday_bell') &&
    spec.moveStartFrame !== undefined &&
    spec.moveEndFrame !== undefined &&
    frame >= spec.moveStartFrame &&
    frame <= spec.moveEndFrame;
  const rewinding = spec.kind === 'bakery_clock' && timedActive;
  const clockAfter =
    (spec.kind === 'bakery_clock' || spec.kind === 'sunday_bell') &&
    spec.moveEndFrame !== undefined &&
    frame > (spec.moveStartFrame ?? 0) + (spec.moveEndFrame - (spec.moveStartFrame ?? 0)) * 0.45;
  const clockSplit = label.includes('->')
    ? label.split('->')
    : spec.kind === 'sunday_bell'
    ? label.split('||')
    : label.split(/\n|\|/);
  const activeClockLabel =
    (spec.kind === 'bakery_clock' || spec.kind === 'sunday_bell') && clockSplit.length > 1
      ? (clockAfter ? clockSplit[1].trim() : clockSplit[0].trim())
      : label;
  const awningMap = useMemo(() => (spec.kind === 'bakery_front' ? stripeTex('#D97706', '#FEF3C7', 10) : undefined), [spec.kind]);
  const woodMap = useMemo(() => (spec.kind === 'shed_locked' ? plankTex('#92400E', 10, 8) : undefined), [spec.kind]);

  const tex = useMemo(() => {
    const parts = label.split(/\n|\|/);
    if (spec.kind === 'sunday_bell') {
      const bellParts = activeClockLabel.split(/\n|\|/);
      const broken = /BROKEN|FOREVER|UPWARD|LOCK/i.test(activeClockLabel);
      return textTex(
        bellParts.map((text, idx) => ({
          text,
          size: idx === 0 ? 64 : 78,
          color: broken ? (idx === 0 ? '#FEF08A' : '#FCA5A5') : idx === 0 ? '#FEF3C7' : '#38BDF8',
        })),
        { w: 640, h: 200, bg: broken ? '#7F1D1D' : '#0F172A', border: broken ? '#EF4444' : '#F59E0B', borderWidth: 16 }
      );
    }
    if (spec.kind === 'block_sign') {
      return textTex(
        parts.map((text) => ({ text, size: 78, color: '#FFFFFF' })),
        { w: 512, h: 256, bg: spec.color || '#15803D', border: '#FFFFFF', borderWidth: 16 }
      );
    }
    if (spec.kind === 'map_board') {
      return textTex(
        parts.map((text, idx) => ({ text, size: idx === 0 ? 58 : 72, color: idx === parts.length - 1 ? '#DC2626' : '#0F172A' })),
        { w: 512, h: 256, bg: '#FEF3C7', border: '#92400E', borderWidth: 18 }
      );
    }
    if (spec.kind === 'bakery_front') {
      return textTex(
        parts.map((text) => ({ text, size: 84, color: '#FEF3C7' })),
        { w: 1024, h: 256, bg: '#78350F', border: '#F59E0B', borderWidth: 20 }
      );
    }
    if (spec.kind === 'bakery_clock') {
      return textTex(
        [{ text: activeClockLabel, size: 96, color: clockAfter ? '#38BDF8' : '#FEF3C7' }],
        { w: 512, h: 160, bg: '#0F172A', border: rewinding || clockAfter ? '#38BDF8' : '#D97706', borderWidth: 16 }
      );
    }
    if (spec.kind === 'bread_rack') {
      const empty = /0|EMPTY|SOLD/i.test(label);
      return textTex(
        parts.map((text) => ({ text, size: 76, color: empty ? '#DC2626' : '#78350F' })),
        { w: 512, h: 160, bg: '#FEF3C7', border: empty ? '#DC2626' : '#B45309', borderWidth: 16 }
      );
    }
    if (spec.kind === 'quiet_zone_mat') {
      const locked = /LOCK/i.test(label);
      return textTex(
        parts.map((text, idx) => ({ text, size: idx === 0 ? 74 : 56, color: locked && idx > 0 ? '#FCA5A5' : '#F8FAFC' })),
        { w: 768, h: 220, bg: locked ? '#7F1D1D' : '#0F766E', border: locked ? '#EF4444' : '#5EEAD4', borderWidth: 18 }
      );
    }
    if (spec.kind === 'quake_alarm') {
      const active = /ON|RING|ALARM/i.test(label);
      return textTex(
        [{ text: label || 'QUAKE ALARM', size: 62, color: '#FEF08A' }],
        { w: 512, h: 140, bg: active ? '#991B1B' : '#1E293B', border: '#EF4444', borderWidth: 14 }
      );
    }
    return null;
  }, [spec.kind, label, spec.color, activeClockLabel, clockAfter, rewinding]);

  if (spec.kind === 'sunday_bell') {
    const broken = /BROKEN|FOREVER|UPWARD|LOCK/i.test(activeClockLabel);
    const startF = spec.moveStartFrame ?? 0;
    const endF = Math.max(startF + 1, spec.moveEndFrame ?? startF + 30);
    const u = spec.moveStartFrame !== undefined ? Math.min(1, Math.max(0, (frame - startF) / (endF - startF))) : 0;
    const bellTilt = broken ? 0.42 + Math.sin(frame * 0.45) * 0.08 : Math.sin(frame * 0.14) * 0.22;
    const gearAngle = broken ? -0.35 : (frame / 30) * 1.4 + u * 4;
    return (
      <group position={p} rotation={[spec.rotationX ?? 0, spec.rotationY ?? 0, spec.rotationZ ?? 0]} scale={scale}>
        {/* Twin stone plinths & timber bell tower columns */}
        {[-3.6, 3.6].map((sx) => (
          <group key={sx}>
            <Box p={[sx, 0.9, 0]} s={[1.8, 1.8, 1.8]} c="#94A3B8" rough={0.7} shadow />
            <Box p={[sx, 5.8, 0]} s={[1.15, 8.6, 1.15]} c="#78350F" rough={0.75} shadow />
          </group>
        ))}
        {/* Heavy top beam & shingled canopy */}
        <Box p={[0, 10.2, 0]} s={[9.2, 0.95, 1.8]} c="#78350F" shadow />
        <Box p={[0, 11.4, 0]} s={[10.0, 1.2, 3.2]} c={broken ? '#991B1B' : '#B45309'} shadow />
        {/* Side clockwork gear wheel */}
        <group position={[2.6, 9.2, 0.55]} rotation={[0, 0, gearAngle]}>
          <Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={0.95} h={0.25} c={broken ? '#EF4444' : '#F59E0B'} metal={0.6} />
          {[0, 1, 2, 3].map((gi) => (
            <Box key={gi} p={[0, 0, 0]} r={[0, 0, (gi * Math.PI) / 4]} s={[2.3, 0.28, 0.22]} c={broken ? '#DC2626' : '#D97706'} />
          ))}
        </group>
        {/* Swinging brass Sunday Bell suspended at center */}
        <group position={[0, 9.8, 0]} rotation={[0, 0, bellTilt]}>
          <Box p={[0, -0.45, 0]} s={[0.25, 0.9, 0.25]} c="#334155" />
          <Cyl
            p={[0, -1.6, 0]}
            rt={0.68}
            rb={1.48}
            h={1.85}
            c={broken ? '#B45309' : '#FACC15'}
            e={broken ? '#DC2626' : '#F59E0B'}
            ei={broken ? 0.25 : 0.2}
            metal={0.65}
            shadow
          />
          <Ball p={[0, -2.55, 0]} rad={0.34} c="#475569" rough={0.25} />
        </group>
        {/* Front timer & status placard */}
        {tex && <Panel p={[0, 11.4, 1.72]} w={6.4} h={1.95} map={tex} glow={broken ? 0.5 : 0.2} />}
        {broken && <pointLight position={[0, 8.8, 2.2]} intensity={14} distance={16} color="#EF4444" />}
      </group>
    );
  }

  if (spec.kind === 'wall_seat') {
    const chairCol = spec.color || '#EA580C';
    return (
      <group position={p} rotation={[spec.rotationX ?? 0, spec.rotationY ?? 0, spec.rotationZ ?? 0]} scale={scale}>
        {/* Iron mounting flange bolted cleanly onto exterior siding (0.14 stud standoff prevents z-fighting) */}
        <Box p={[0, 0.14, 0]} s={[2.8, 0.22, 2.6]} c="#334155" metal={0.5} shadow />
        {/* Cushioned armchair shell cradling a seated actor (seat top y = 0.85, back at z = -0.95) */}
        <Box p={[0, 0.55, 0]} s={[2.3, 0.65, 2.1]} c={chairCol} rough={0.65} shadow />
        <Box p={[0, 1.95, -0.95]} s={[2.3, 2.6, 0.42]} c={chairCol} rough={0.65} shadow />
        {[-1.12, 1.12].map((ax) => (
          <Box key={ax} p={[ax, 1.1, 0]} s={[0.32, 1.1, 2.0]} c="#9A3412" rough={0.7} shadow />
        ))}
        {/* Companion mini tea table & ceramic teapot beside the chair */}
        <group position={[2.45, 0, 0.35]}>
          <Box p={[0, 0.14, 0]} s={[1.6, 0.2, 1.6]} c="#334155" metal={0.4} />
          <Cyl p={[0, 0.8, 0]} rt={0.16} h={1.3} c="#78350F" />
          <Cyl p={[0, 1.5, 0]} rt={1.05} h={0.18} c="#FEF3C7" shadow />
          <Ball p={[0, 1.85, 0]} rad={0.34} c="#F8FAFC" />
          <Cyl p={[0.34, 1.92, 0]} r={[0, 0, -0.7]} rt={0.07} rb={0.11} h={0.38} c="#F8FAFC" />
        </group>
      </group>
    );
  }

  if (spec.kind === 'grab_pole') {
    return (
      <group position={p} rotation={[spec.rotationX ?? 0, spec.rotationY ?? 0, spec.rotationZ ?? 0]} scale={scale}>
        <Box p={[0, 0.45, 0]} s={[1.5, 0.9, 1.5]} c="#64748B" rough={0.7} shadow />
        <Cyl p={[0, 6.2, 0]} rt={0.24} h={11.8} c="#1E293B" metal={0.55} shadow />
        {/* Forward cantilever bracket & wide grab crossbar at y = 6.2, z = +1.35 so hanging actors clear the pole */}
        <Box p={[0, 6.2, 0.68]} s={[0.28, 0.28, 1.4]} c="#334155" metal={0.6} shadow />
        <Box p={[0, 6.2, 1.35]} s={[3.4, 0.32, 0.32]} c="#334155" metal={0.6} shadow />
        {[-1.5, 1.5].map((cx) => (
          <Box key={cx} p={[cx, 6.2, 1.35]} s={[0.35, 0.42, 0.42]} c="#FACC15" />
        ))}
        <Box p={[0, 12.15, 0.45]} s={[1.1, 0.35, 1.6]} c="#1E293B" />
        <Ball p={[0, 11.9, 0.9]} rad={0.35} c="#FEF9C3" e="#FDE68A" ei={1.4} />
      </group>
    );
  }

  if (spec.kind === 'scooter') {
    const body = spec.color ?? '#EF4444';
    return (
      <group position={p} rotation={[spec.rotationX ?? 0, spec.rotationY ?? 0, spec.rotationZ ?? 0]} scale={scale}>
        <Box p={[0, 0.42, 0]} s={[2.1, 0.18, 0.62]} c={body} rough={0.35} shadow />
        <Box p={[0.78, 1.15, 0]} s={[0.16, 1.45, 0.16]} c="#E2E8F0" metal={0.6} />
        <Box p={[0.78, 1.88, 0]} s={[0.2, 0.18, 1.05]} c="#1E293B" />
        <Cyl p={[-0.78, 0.28, 0]} r={[Math.PI / 2, 0, 0]} rt={0.28} h={0.22} c="#0F172A" />
        <Cyl p={[0.78, 0.28, 0]} r={[Math.PI / 2, 0, 0]} rt={0.28} h={0.22} c="#0F172A" />
      </group>
    );
  }

  if (spec.kind === 'floating_item') {
    const startF = spec.moveStartFrame ?? 0;
    const endF = Math.max(startF + 1, spec.moveEndFrame ?? startF + 30);
    const u = spec.moveStartFrame !== undefined ? Math.min(1, Math.max(0, (frame - startF) / (endF - startF))) : 0;
    const tumbleX = (spec.rotationX ?? 0) + u * 1.4;
    const tumbleZ = (spec.rotationZ ?? 0) + u * 1.9;
    const kind = label.toLowerCase();
    return (
      <group position={p} rotation={[tumbleX, (spec.rotationY ?? 0) + u * 0.9, tumbleZ]} scale={scale}>
        {kind.includes('table') ? (
          <>
            <Cyl p={[0, 1.4, 0]} rt={1.4} h={0.22} c="#FEF3C7" shadow />
            <Cyl p={[0, 0.7, 0]} rt={0.18} h={1.4} c="#78350F" />
            <Ball p={[-0.35, 1.78, 0.2]} rad={0.3} c="#FFFFFF" />
            <Cyl p={[0.45, 1.7, -0.2]} rt={0.22} rb={0.16} h={0.3} c="#F8FAFC" />
          </>
        ) : kind.includes('trash') ? (
          <>
            <Cyl p={[0, 1.2, 0]} rt={0.78} rb={0.68} h={2.2} c="#16A34A" rough={0.55} shadow />
            <Cyl p={[0, 2.35, 0]} rt={0.82} h={0.24} c="#15803D" />
          </>
        ) : (
          <>
            {/* Chunky wooden street bench tumbling upward */}
            <Box p={[0, 0.9, 0]} s={[4.2, 0.3, 1.5]} c="#B45309" shadow />
            <Box p={[0, 1.85, -0.62]} s={[4.2, 1.3, 0.26]} c="#92400E" shadow />
            {[-1.7, 1.7].map((lx) => (
              <Box key={lx} p={[lx, 0.45, 0]} s={[0.28, 0.9, 1.3]} c="#334155" />
            ))}
          </>
        )}
      </group>
    );
  }

  if (spec.kind === 'bakery_clock') {
    const startF = spec.moveStartFrame ?? 0;
    const endF = Math.max(startF + 1, spec.moveEndFrame ?? startF + 30);
    const u = spec.moveStartFrame !== undefined ? Math.min(1, Math.max(0, (frame - startF) / (endF - startF))) : 0;
    const turns = /10|02:00|GONE/i.test(label) ? 10 : 1;
    // +Z faces the viewer, so positive rotation.z sweeps the hands counter-clockwise (rewind!)
    const minuteAngle = u * Math.PI * 2 * turns;
    const hourAngle = (u * turns * Math.PI) / 6;
    const ringCol = rewinding ? '#38BDF8' : '#F59E0B';
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <Cyl p={[0, 0, -0.15]} r={[Math.PI / 2, 0, 0]} rt={2.55} h={0.45} c="#78350F" shadow />
        <Cyl p={[0, 0, 0.08]} r={[Math.PI / 2, 0, 0]} rt={2.38} h={0.18} c={ringCol} e={rewinding ? '#38BDF8' : undefined} ei={rewinding ? 0.9 : 0} metal={0.5} />
        <Cyl p={[0, 0, 0.16]} r={[Math.PI / 2, 0, 0]} rt={2.12} h={0.1} c="#FFFBEB" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          return <Box key={i} p={[Math.sin(a) * 1.72, Math.cos(a) * 1.72, 0.24]} r={[0, 0, -a]} s={[0.14, 0.34, 0.06]} c="#1E293B" />;
        })}
        {/* Hour hand pivoting at clock center */}
        <group position={[0, 0, 0.3]} rotation={[0, 0, hourAngle]}>
          <Box p={[0, 0.45, 0]} s={[0.2, 1.0, 0.08]} c="#0F172A" />
        </group>
        {/* Minute hand sweeping rapidly counter-clockwise during rewind */}
        <group position={[0, 0, 0.38]} rotation={[0, 0, minuteAngle]}>
          <Box p={[0, 0.72, 0]} s={[0.14, 1.55, 0.08]} c={rewinding ? '#0284C7' : '#DC2626'} />
        </group>
        <Cyl p={[0, 0, 0.42]} r={[Math.PI / 2, 0, 0]} rt={0.18} h={0.14} c="#D97706" />
        {/* Digital/painted hour plaque below dial */}
        {tex && <Panel p={[0, -3.15, 0.24]} w={3.6} h={1.12} map={tex} glow={rewinding ? 0.55 : 0.1} />}
      </group>
    );
  }

  if (spec.kind === 'bakery_front') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* Two-story cream & brick bakery facade completely masking background storefront & roof signs */}
        <Box p={[0, 11.4, 0]} s={[26.0, 22.8, 3.6]} c="#FFFBEB" rough={0.85} shadow />
        <Box p={[0, 1.4, 0.05]} s={[26.2, 2.8, 3.65]} c="#92400E" rough={0.8} shadow />
        {/* Upper clock-tower facade trim & high cornice hiding PizzaShop billboard behind */}
        <Box p={[0, 11.4, 0.14]} s={[26.4, 0.65, 3.8]} c="#78350F" shadow />
        <Box p={[0, 16.8, 0.1]} s={[11.2, 10.4, 3.75]} c="#FEF3C7" rough={0.8} shadow />
        <Box p={[0, 22.6, 0.2]} s={[26.8, 1.1, 4.1]} c="#78350F" shadow />
        {/* Flanking second-story lit bakery windows */}
        {[-8.4, 8.4].map((wx, i) => (
          <group key={i}>
            <Box p={[wx, 14.6, 1.72]} s={[3.8, 3.6, 0.24]} c="#78350F" shadow />
            <Box p={[wx, 14.6, 1.78]} s={[3.1, 2.9, 0.14]} c="#FDE68A" e="#F59E0B" ei={0.35} />
          </group>
        ))}
        {/* Top GOLDEN LOAF BAKERY banner */}
        {tex && <Panel p={[0, 9.4, 1.82]} w={12.8} h={2.5} map={tex} />}
        {/* Striped bakery awning */}
        <Box p={[0, 6.9, 2.7]} r={[0.35, 0, 0]} s={[23.6, 0.35, 2.6]} map={awningMap} shadow />
        {/* Door + display window: every layer sits >= 0.05 in front of the one behind (coplanar faces z-fight) */}
        {/* Double glass entrance door left */}
        <Box p={[-6.0, 3.0, 1.74]} s={[3.8, 5.8, 0.28]} c="#78350F" shadow />
        <Box p={[-6.0, 3.3, 1.86]} s={[2.9, 4.4, 0.14]} c="#BAE6FD" e="#FEF3C7" ei={0.35} />
        {/* Wide glowing display window right with golden bread loaves inside */}
        <Box p={[3.8, 3.6, 1.74]} s={[9.8, 4.4, 0.32]} c="#78350F" shadow />
        <Box p={[3.8, 3.6, 1.86]} s={[9.0, 3.6, 0.14]} c="#FDE68A" e="#F59E0B" ei={0.28} />
        {[0.5, 3.8, 7.1].map((lx, i) => (
          <GoldenLoafMesh key={i} p={[lx, 2.5, 2.02]} scale={0.95} />
        ))}
        <pointLight position={[3.8, 5.6, 4.0]} intensity={14} distance={18} color="#FEF3C7" />
      </group>
    );
  }

  if (spec.kind === 'bread_rack') {
    const empty = /0|EMPTY|SOLD/i.test(label);
    const single = /1 |LAST/i.test(label);
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <Box p={[0, 1.4, 0]} s={[4.4, 2.8, 1.6]} c="#78350F" rough={0.75} shadow />
        <Box p={[0, 2.86, 0]} s={[4.7, 0.24, 1.8]} c="#FEF3C7" rough={0.5} shadow />
        <Box p={[0, 1.75, 0.18]} s={[3.9, 0.18, 1.35]} c="#B45309" />
        {/* Sign plaque on top back */}
        {tex && <Panel p={[0, 3.75, 0.1]} w={3.6} h={1.12} map={tex} glow={single ? 0.35 : 0} />}
        {!empty && single && <GoldenLoafMesh p={[0, 2.98, 0.08]} scale={1.35} glow />}
        {!empty && !single &&
          [-1.3, 0, 1.3].map((bx, i) => (
            <React.Fragment key={i}>
              <GoldenLoafMesh p={[bx, 2.98, 0.08]} scale={0.9} />
              <GoldenLoafMesh p={[bx, 1.86, 0.32]} scale={0.85} />
            </React.Fragment>
          ))}
      </group>
    );
  }

  if (spec.kind === 'swap_house') {
    const h = SWAP_HOUSE_MODEL[spec.variant ?? 'blue'] ?? SWAP_HOUSE_MODEL.blue;
    const glow = spec.color || '#38BDF8';
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <Box p={[0, 0.12, 0]} s={[22, 0.24, 22]} c={glow} e={glow} ei={0.65} />
        <StudioModel name={h.name} position={[0, 0.24, 0]} rotationY={h.rot} />
      </group>
    );
  }

  if (spec.kind === 'block_sign') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <Cyl p={[0, 2.6, 0]} rt={0.18} h={5.2} c="#94A3B8" metal={0.4} shadow />
        <Box p={[0, 5.4, 0]} s={[3.4, 1.5, 0.22]} c={spec.color || '#15803D'} shadow />
        {tex && <Panel p={[0, 5.4, 0.13]} w={3.15} h={1.32} map={tex} />}
        {tex && <Panel p={[0, 5.4, -0.13]} r={[0, Math.PI, 0]} w={3.15} h={1.32} map={tex} />}
      </group>
    );
  }

  if (spec.kind === 'stone_statue') {
    const stone = spec.color || '#64748B';
    const baseStone = '#475569';
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* weathered granite plinth */}
        <Box p={[0, 0.25, 0]} s={[2.6, 0.5, 2.2]} c={baseStone} rough={0.95} shadow />
        {/* kid-sized R6 stone figure with arms raised as if holding a door */}
        <Box p={[-0.45, 1.35, 0]} s={[0.82, 1.7, 0.82]} c={stone} rough={0.92} shadow />
        <Box p={[0.45, 1.35, 0]} s={[0.82, 1.7, 0.82]} c={stone} rough={0.92} shadow />
        <Box p={[0, 2.95, 0]} s={[1.7, 1.65, 0.9]} c={stone} rough={0.92} shadow />
        <Box p={[-1.25, 3.15, 0.45]} r={[-0.95, 0, 0]} s={[0.78, 1.65, 0.78]} c={stone} rough={0.92} shadow />
        <Box p={[1.25, 3.15, 0.45]} r={[-0.95, 0, 0]} s={[0.78, 1.65, 0.78]} c={stone} rough={0.92} shadow />
        <Box p={[0, 4.25, 0]} s={[1.05, 1.05, 1.05]} c="#94A3B8" rough={0.9} shadow />
        {/* subtle carved stone eyes & mouth */}
        <Box p={[-0.22, 4.32, 0.53]} s={[0.14, 0.16, 0.04]} c="#334155" />
        <Box p={[0.22, 4.32, 0.53]} s={[0.14, 0.16, 0.04]} c="#334155" />
        <Box p={[0, 4.0, 0.53]} s={[0.32, 0.1, 0.04]} c="#334155" />
      </group>
    );
  }

  if (spec.kind === 'quiet_zone_mat') {
    const locked = /LOCK/i.test(label);
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* thick soft-foam floor pad lifted above floor to avoid z-fighting */}
        <Box p={[0, 0.14, 0]} s={[16.5, 0.2, 8.8]} c={locked ? '#475569' : '#2DD4BF'} rough={0.85} receive />
        <Box p={[0, 0.25, 0]} s={[15.6, 0.06, 8.0]} c={locked ? '#64748B' : '#99F6E4'} rough={0.9} receive />
        {/* plush cushions */}
        {[-5.2, 0, 5.2].map((cx) => (
          <Box key={cx} p={[cx, 0.45, -1.6]} s={[3.4, 0.42, 2.4]} c={locked ? '#334155' : '#0D9488'} rough={0.9} shadow />
        ))}
        {/* overhead Quiet Zone arch + glowing status panel */}
        {[-7.2, 7.2].map((px) => (
          <Box key={px} p={[px, 4.2, -4.1]} s={[0.45, 8.2, 0.45]} c={locked ? '#991B1B' : '#0F766E'} shadow />
        ))}
        <Box p={[0, 8.2, -4.1]} s={[15.0, 0.55, 0.55]} c={locked ? '#991B1B' : '#0F766E'} />
        {tex && <Panel p={[0, 7.2, -3.78]} w={7.6} h={2.2} map={tex} glow={locked ? 0.65 : 0.3} />}
        {locked && <pointLight position={[0, 6.2, -2.5]} intensity={14} distance={18} color="#EF4444" />}
      </group>
    );
  }

  if (spec.kind === 'shadow_hatch') {
    // Small crawl door in the front skirt of the festival stage. Back of the prop = the stage face (local z = 0).
    // Ajar by default; from moveStartFrame the inside is lit (the spotlight reaches in) and the leaf swings wide.
    const lit = spec.moveStartFrame !== undefined && frame >= spec.moveStartFrame;
    const swing = lit ? Math.min(1, (frame - (spec.moveStartFrame ?? 0)) / 8) : 0;
    const ang = 0.55 + swing * 1.05 + (lit ? 0 : Math.sin(frame * 0.21) * 0.06);
    const wood = cached('hatch-planks', () => plankTex('#6B4429', 2, 1));
    const flick = lit ? 0.85 + 0.15 * Math.sin(frame * 0.9) : 0;
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* recess back wall (inside the stage): dark until the light reaches in */}
        <Box p={[0, 0.62, 0.05]} s={[1.92, 1.22, 0.1]} c={lit ? '#E2A55A' : '#141019'} e={lit ? '#F5A623' : '#3B2A55'} ei={lit ? 0.55 * flick : 0.12} rough={0.9} />
        {/* recess floor + sill */}
        <Box p={[0, 0.03, 0.42]} s={[2.0, 0.06, 0.74]} c={lit ? '#8A6A48' : '#1E1A24'} rough={0.9} />
        {/* frame: jambs, lintel, iron corner plates */}
        {[-1.08, 1.08].map((x) => (
          <Box key={x} p={[x, 0.72, 0.4]} s={[0.24, 1.44, 0.8]} c="#3E2A1C" map={wood} rough={0.85} shadow />
        ))}
        <Box p={[0, 1.33, 0.4]} s={[2.4, 0.22, 0.8]} c="#3E2A1C" map={wood} rough={0.85} shadow />
        {[-1.08, 1.08].map((x) => (
          <Box key={`pl${x}`} p={[x, 1.2, 0.86]} s={[0.3, 0.3, 0.06]} c="#4B5563" metal={0.6} rough={0.4} />
        ))}
        {/* warning stencil above the door */}
        <Box p={[0, 1.33, 0.83]} s={[0.9, 0.12, 0.04]} c="#E9BE6B" rough={0.6} />
        {/* door leaf, hinged on the left jamb, swings out toward +Z */}
        <group position={[-0.96, 0.62, 0.78]} rotation={[0, -ang, 0]}>
          <Box p={[0.92, 0, 0]} s={[1.84, 1.14, 0.1]} c="#5B3A22" map={wood} rough={0.8} shadow />
          {[-0.34, 0.34].map((y) => (
            <Box key={y} p={[0.92, y, 0.07]} s={[1.76, 0.1, 0.04]} c="#374151" metal={0.6} rough={0.45} />
          ))}
          <Ball p={[1.62, 0, 0.1]} rad={0.07} c="#C9A227" rough={0.3} />
        </group>
        {lit && <pointLight position={[0, 0.7, 0.9]} intensity={10 * flick} distance={7} color="#FFC37A" />}
      </group>
    );
  }

  if (spec.kind === 'floor_spot') {
    // Old festival spotlight on a tripod + a floor stomp switch beside it. Beam points along local -Z.
    // On from moveStartFrame (the switch pedal goes down, the lens and beam light up).
    const on = spec.moveStartFrame !== undefined && frame >= spec.moveStartFrame;
    const warm = on ? Math.min(1, (frame - (spec.moveStartFrame ?? 0)) / 4) : 0;
    const tilt = -0.12;
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* tripod */}
        {[0, 2.09, 4.19].map((a) => (
          <Cyl key={a} p={[Math.sin(a) * 0.45, 1.05, Math.cos(a) * 0.45]} r={[Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4]} rt={0.06} h={2.2} c="#2A2F3A" metal={0.5} shadow />
        ))}
        <Cyl p={[0, 2.2, 0]} rt={0.12} h={0.5} c="#2A2F3A" metal={0.5} />
        {/* yoke + lamp housing */}
        <Box p={[0, 2.6, 0]} s={[1.5, 0.12, 0.2]} c="#3A404D" metal={0.5} />
        {[-0.7, 0.7].map((x) => (
          <Box key={x} p={[x, 2.95, 0]} s={[0.1, 0.7, 0.2]} c="#3A404D" metal={0.5} />
        ))}
        <group position={[0, 3.05, 0]} rotation={[tilt, 0, 0]}>
          <Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={0.62} rb={0.5} h={1.5} c="#B23A2E" rough={0.45} metal={0.3} shadow />
          <Cyl p={[0, 0, 0.85]} r={[Math.PI / 2, 0, 0]} rt={0.2} h={0.3} c="#2A2F3A" />
          {/* lens (front = -Z) */}
          <Cyl p={[0, 0, -0.78]} r={[Math.PI / 2, 0, 0]} rt={0.56} h={0.08} c={on ? '#FFF6D6' : '#5A6170'} e={on ? '#FFE7A3' : undefined} ei={2.2 * warm} rough={0.2} />
          {/* barn doors */}
          {[-1, 1].map((sd) => (
            <Box key={sd} p={[sd * 0.62, 0, -0.95]} r={[0, sd * 0.35, 0]} s={[0.05, 1.0, 0.45]} c="#2A2F3A" metal={0.5} />
          ))}
          {on && (
            <group userData={{ noink: true }}>
              {/* soft volumetric beam */}
              <mesh position={[0, 0, -7.6]} rotation={[-Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.55, 2.4, 13.6, 24, 1, true]} />
                <meshBasicMaterial color="#FFE7A3" transparent opacity={0.16 * warm} depthWrite={false} side={2} blending={2} />
              </mesh>
              <pointLight position={[0, 0, -2.2]} intensity={26 * warm} distance={22} color="#FFF0C8" />
            </group>
          )}
        </group>
        {/* cable to the stomp switch */}
        <Box p={[0.85, 0.03, 0.5]} s={[1.3, 0.05, 0.08]} c="#111827" />
        {/* floor stomp switch at local (1.8, 0, 0.6) */}
        <group position={[1.8, 0, 0.6]}>
          <Box p={[0, 0.07, 0]} s={[1.0, 0.14, 0.8]} c="#2A2F3A" metal={0.4} rough={0.5} />
          <Box p={[0, on ? 0.17 : 0.24, 0.02]} r={[on ? 0 : -0.22, 0, 0]} s={[0.78, 0.1, 0.6]} c="#C0392B" rough={0.45} />
          <Ball p={[0.38, 0.2, -0.32]} rad={0.06} c={on ? '#4ADE80' : '#7F1D1D'} e={on ? '#22C55E' : undefined} ei={1.5} />
        </group>
      </group>
    );
  }

  if (spec.kind === 'quake_alarm') {
    const ringing =
      spec.moveStartFrame !== undefined &&
      spec.moveEndFrame !== undefined &&
      frame >= spec.moveStartFrame &&
      frame <= spec.moveEndFrame;
    const pulse = ringing ? 0.6 + 0.4 * Math.sin(frame * 1.1) : 0.15;
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <Box p={[0, 0, 0]} s={[2.2, 2.8, 0.5]} c="#1E293B" metal={0.4} shadow />
        <Box p={[0, 0.1, 0.28]} s={[1.8, 2.3, 0.12]} c="#DC2626" rough={0.35} />
        {/* big push button */}
        <Cyl p={[0, -0.2, 0.45]} r={[Math.PI / 2, 0, 0]} rt={0.55} h={0.35} c="#EF4444" e="#EF4444" ei={pulse} />
        {/* top strobe beacon */}
        <Ball p={[0, 1.65, 0.1]} rad={0.42} c="#FACC15" e={ringing ? '#EF4444' : '#F59E0B'} ei={ringing ? 1.8 * pulse : 0.3} />
        {tex && <Panel p={[0, 0.72, 0.36]} w={1.65} h={0.48} map={tex} glow={ringing ? 0.7 : 0.2} />}
        {ringing && <pointLight position={[0, 1.5, 1.2]} intensity={18 * pulse} distance={18} color="#EF4444" />}
      </group>
    );
  }

  if (spec.kind === 'basketball') {
    const startF = spec.moveStartFrame ?? 0;
    const active = frame >= startF;
    const bounce = active ? Math.abs(Math.sin((frame - startF) * 0.32)) * 2.4 : 0;
    return (
      <group position={[p[0], p[1] + 0.55 + bounce, p[2]]} rotation={[frame * 0.08, spec.rotationY ?? 0, 0]} scale={scale}>
        <Ball p={[0, 0, 0]} rad={0.55} c="#EA580C" rough={0.55} />
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.55, 0.03, 8, 24]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
        <mesh>
          <torusGeometry args={[0.55, 0.03, 8, 24]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
      </group>
    );
  }

  if (spec.kind === 'shoe_rope') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* metal fence post + rail */}
        <Cyl p={[0, 1.5, 0]} rt={0.14} h={3.0} c="#475569" metal={0.6} shadow />
        <Box p={[1.6, 1.2, 0]} s={[3.2, 0.14, 0.14]} c="#64748B" metal={0.5} />
        {/* knotted bright rope wrapping post toward actor's shoes */}
        <Cyl p={[0, 0.45, 0.6]} r={[Math.PI / 2.2, 0, 0]} rt={0.09} h={1.8} c="#FACC15" rough={0.7} />
        <Ball p={[0, 0.55, 0.1]} rad={0.22} c="#EAB308" />
      </group>
    );
  }

  if (spec.kind === 'swinging_toy') {
    const sw = Math.sin(frame * 0.24) * 0.45;
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, sw]} scale={scale}>
        <Cyl p={[0, -0.7, 0]} rt={0.04} h={1.4} c="#E2E8F0" />
        <Ball p={[0, -1.5, 0]} rad={0.34} c="#F43F5E" />
        <Box p={[0, -1.5, 0]} s={[0.85, 0.18, 0.18]} c="#FACC15" />
      </group>
    );
  }

  if (spec.kind === 'basketball_hoop') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* stanchion pole + arm + backboard + orange rim (rim sits at y = 7.4, z = +1.4) */}
        <Cyl p={[0, 4.4, 0]} rt={0.22} rb={0.26} h={8.8} c="#334155" metal={0.5} shadow />
        <Box p={[0, 0.3, 0]} s={[1.8, 0.6, 1.8]} c="#475569" shadow />
        <Box p={[0, 8.2, 0.55]} s={[0.25, 0.25, 1.1]} c="#334155" metal={0.5} />
        <Box p={[0, 8.6, 1.05]} s={[4.6, 2.9, 0.18]} c="#F8FAFC" rough={0.3} shadow />
        <Box p={[0, 8.6, 1.15]} s={[4.2, 2.5, 0.04]} c="#FFFFFF" />
        <Box p={[0, 8.2, 1.17]} s={[1.6, 1.2, 0.04]} c="#DC2626" />
        {/* orange rim + net */}
        <mesh position={[0, 7.45, 1.85]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.75, 0.08, 10, 24]} />
          <meshStandardMaterial color="#EA580C" roughness={0.35} />
        </mesh>
        <Cyl p={[0, 6.9, 1.85]} rt={0.68} rb={0.42} h={1.0} c="#F8FAFC" rough={0.9} />
      </group>
    );
  }

  if (spec.kind === 'cat_wire') {
    const wobble = Math.sin(frame * 0.28) * 0.08;
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* wooden utility pole + crossarms + overhead wire */}
        <Cyl p={[0, 5.8, 0]} rt={0.26} rb={0.32} h={11.6} c="#78350F" rough={0.85} shadow />
        <Box p={[0, 9.8, 0]} s={[4.8, 0.24, 0.24]} c="#92400E" />
        <Cyl p={[2.8, 9.6, 0]} r={[0, 0, Math.PI / 2]} rt={0.05} h={16.0} c="#111827" />
        {/* knotted climbing rope along lower pole */}
        <Cyl p={[0, 2.4, 0.38]} rt={0.07} h={4.6} c="#FACC15" rough={0.75} />
        {/* cute orange blocky cat perched nervously on wire at [3.5, 9.8, 0] */}
        {spec.label !== 'empty' && (
        <group position={[3.6, 9.85, 0]} rotation={[0, 0, wobble]}>
          <Box p={[0, 0.35, 0]} s={[0.65, 0.55, 1.2]} c="#F97316" shadow />
          <Box p={[0, 0.78, 0.55]} s={[0.6, 0.55, 0.55]} c="#FB923C" shadow />
          {[-0.18, 0.18].map((ex) => (
            <Box key={ex} p={[ex, 1.15, 0.55]} s={[0.16, 0.22, 0.14]} c="#EA580C" />
          ))}
          <Box p={[0, 0.65, -0.75]} r={[-0.7, 0, 0]} s={[0.14, 0.75, 0.14]} c="#EA580C" />
        </group>
        )}
      </group>
    );
  }

  if (spec.kind === 'cat_ground') {
    const bob = Math.abs(Math.sin(frame * 0.22)) * 0.12;
    return (
      <group position={[p[0], p[1] + bob, p[2]]} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <Box p={[0, 0.35, 0]} s={[0.7, 0.58, 1.25]} c="#F97316" shadow />
        <Box p={[0, 0.8, 0.55]} s={[0.62, 0.56, 0.56]} c="#FB923C" shadow />
        {[-0.18, 0.18].map((ex) => (
          <Box key={ex} p={[ex, 1.18, 0.55]} s={[0.16, 0.24, 0.14]} c="#EA580C" />
        ))}
        <Box p={[0, 0.7, -0.75]} r={[-0.6, 0, 0]} s={[0.14, 0.8, 0.14]} c="#EA580C" />
      </group>
    );
  }

  if (spec.kind === 'rain_fall') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {Array.from({ length: 28 }, (_, i) => {
          const rx = ((i * 7) % 18) - 9;
          const rz = ((i * 5) % 10) - 5;
          const ry = 13 - ((frame * 0.9 + i * 2.7) % 13);
          return (
            <mesh key={i} position={[rx, ry, rz]} rotation={[0, 0, 0.12]}>
              <boxGeometry args={[0.05, 1.1, 0.05]} />
              <meshBasicMaterial color="#93C5FD" transparent opacity={0.55} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (spec.kind === 'glue_locker') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* hollow locker cabinet (back, left, right, top, shelves) so interior bottles & feathers are open */}
        <Box p={[0, 3.6, -0.7]} s={[2.2, 7.2, 0.2]} c="#1D4ED8" shadow />
        <Box p={[-1.0, 3.6, 0]} s={[0.2, 7.2, 1.6]} c="#1D4ED8" shadow />
        <Box p={[1.0, 3.6, 0]} s={[0.2, 7.2, 1.6]} c="#1D4ED8" shadow />
        <Box p={[0, 7.1, 0]} s={[2.2, 0.2, 1.6]} c="#1D4ED8" />
        <Box p={[0, 0.15, 0]} s={[2.2, 0.3, 1.6]} c="#1D4ED8" />
        <Box p={[0, 3.6, -0.56]} s={[1.8, 6.6, 0.08]} c="#0F172A" />
        <Box p={[0, 2.0, 0.1]} s={[1.8, 0.14, 1.3]} c="#334155" />
        <Box p={[0, 3.85, 0.1]} s={[1.8, 0.14, 1.3]} c="#334155" />
        {/* swung-open locker door */}
        <Box p={[-1.55, 3.6, 1.35]} r={[0, -0.9, 0]} s={[1.9, 6.8, 0.14]} c="#2563EB" shadow />
        {/* yellow glue bottles + loose white plastic feathers on shelves */}
        {[-0.38, 0.38].map((gx) => (
          <group key={gx} position={[gx, 2.08, 0.25]}>
            <Cyl p={[0, 0.5, 0]} rt={0.26} h={1.0} c="#FACC15" />
            <Cyl p={[0, 1.12, 0]} rt={0.09} h={0.28} c="#EF4444" />
          </group>
        ))}
        <Box p={[0.3, 4.45, 0.25]} r={[0.15, 0, 0.45]} s={[0.34, 1.2, 0.08]} c="#F8FAFC" />
        <Box p={[-0.3, 4.45, 0.25]} r={[-0.15, 0, -0.4]} s={[0.34, 1.1, 0.08]} c="#E2E8F0" />
        {/* dripping yellow glue puddle on floor */}
        <Cyl p={[0, 0.06, 1.25]} rt={0.85} h={0.08} c="#FDE047" />
      </group>
    );
  }

  if (spec.kind === 'glass_window') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <Box p={[0, 0.2, 0]} s={[5.6, 0.4, 0.4]} c="#475569" shadow />
        <Box p={[0, 6.2, 0]} s={[5.6, 0.4, 0.4]} c="#475569" />
        {[-2.6, 2.6].map((gx) => (
          <Box key={gx} p={[gx, 3.2, 0]} s={[0.35, 6.0, 0.35]} c="#475569" />
        ))}
        <mesh position={[0, 3.2, 0]}>
          <boxGeometry args={[4.9, 5.6, 0.08]} />
          <meshStandardMaterial color="#BAE6FD" transparent opacity={0.32} roughness={0.1} metalness={0.4} />
        </mesh>
        <Box p={[-1.4, 3.4, 0.06]} r={[0, 0, -0.35]} s={[0.25, 4.6, 0.02]} c="#FFFFFF" opacity={0.45} />
      </group>
    );
  }

  if (spec.kind === 'trophy_cabinet') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <Box p={[0, 3.2, -0.5]} s={[2.4, 6.4, 0.2]} c="#78350F" shadow />
        <Box p={[-1.1, 3.2, 0]} s={[0.2, 6.4, 1.2]} c="#78350F" shadow />
        <Box p={[1.1, 3.2, 0]} s={[0.2, 6.4, 1.2]} c="#78350F" shadow />
        <Box p={[0, 6.3, 0]} s={[2.4, 0.2, 1.2]} c="#78350F" />
        <Box p={[0, 0.15, 0]} s={[2.4, 0.3, 1.2]} c="#78350F" />
        <Box p={[0, 2.5, 0.05]} s={[2.0, 0.16, 1.0]} c="#92400E" />
        <Box p={[0, 2.66, 0.08]} s={[1.1, 0.18, 0.75]} c="#B91C1C" />
        {spec.label !== 'empty' && (
          <group position={[0, 2.75, 0.08]}>
            <Box p={[0, 0.16, 0]} s={[0.68, 0.32, 0.68]} c="#451A03" />
            <Cyl p={[0, 0.48, 0]} rt={0.14} rb={0.2} h={0.36} c="#FACC15" metal={0.8} />
            <Cyl p={[0, 0.96, 0]} rt={0.44} rb={0.2} h={0.62} c="#FDE047" metal={0.8} shadow />
            <Box p={[-0.45, 0.98, 0]} s={[0.16, 0.42, 0.14]} c="#FACC15" metal={0.8} />
            <Box p={[0.45, 0.98, 0]} s={[0.16, 0.42, 0.14]} c="#FACC15" metal={0.8} />
          </group>
        )}
      </group>
    );
  }

  if (spec.kind === 'floor_scratches') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {[-0.85, -0.3, 0.3, 0.85].map((sx, idx) => (
          <Box
            key={sx}
            p={[sx, 0.06, idx % 2 === 0 ? -0.3 : 0.2]}
            r={[0, idx % 2 === 0 ? 0.18 : -0.14, 0]}
            s={[0.14, 0.04, 3.6 + (idx % 2) * 0.7]}
            c="#1E293B"
          />
        ))}
      </group>
    );
  }

  if (spec.kind === 'iron_ruler_floor') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0.35, 0]} scale={scale}>
        <Box p={[0, 0.08, 0]} s={[2.2, 0.08, 0.28]} c="#CBD5E1" metal={0.85} rough={0.2} shadow />
        {[-0.7, -0.35, 0, 0.35, 0.7].map((tx) => (
          <Box key={tx} p={[tx, 0.13, 0]} s={[0.04, 0.02, 0.18]} c="#334155" />
        ))}
      </group>
    );
  }

  if (spec.kind === 'fire_wreck') {
    const f1 = 1 + Math.sin(frame * 0.45) * 0.16;
    const f2 = 1 + Math.cos(frame * 0.38) * 0.18;
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <Box p={[-1.4, 1.8, 0]} r={[0, 0, 0.25]} s={[0.65, 3.8, 0.65]} c="#1E1B18" shadow />
        <Box p={[1.4, 1.4, -0.2]} r={[0.1, 0, -0.32]} s={[0.65, 3.2, 0.65]} c="#292524" shadow />
        <Box p={[0, 0.5, 0.3]} r={[0, 0.25, 0.12]} s={[3.6, 0.5, 0.55]} c="#1C1917" shadow />
        <Box p={[-0.7, 1.4 * f1, 0.15]} r={[0, 0.3, 0.1]} s={[0.9, 2.2 * f1, 0.9]} c="#F97316" e="#F97316" ei={0.7} />
        <Box p={[0.5, 1.6 * f2, 0.0]} r={[0, -0.2, -0.1]} s={[1.1, 2.6 * f2, 1.0]} c="#EF4444" e="#EF4444" ei={0.7} />
        <Box p={[0.0, 1.2 * f1, 0.3]} r={[0, 0.4, 0]} s={[0.65, 1.6 * f1, 0.65]} c="#FACC15" e="#FACC15" ei={0.9} />
        <Ball p={[-0.4, 3.6, 0]} rad={0.75} c="#475569" />
        <Ball p={[0.6, 4.3, -0.3]} rad={0.9} c="#64748B" />
      </group>
    );
  }

  if (spec.kind === 'power_splitter') {
    const active = spec.label === 'active';
    const pulse = active ? 0.7 + 0.3 * Math.sin(frame * 1.4) : 0.15;
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <StudioModel name="power_splitter" />
        {active && (
          <>
            <pointLight position={[0, 4.8, 1.0]} intensity={22 * pulse} distance={16} color="#38BDF8" />
            <Ball p={[0, 4.65, 0]} rad={0.42} c="#FACC15" e="#38BDF8" ei={1.4 * pulse} />
          </>
        )}
      </group>
    );
  }

  if (spec.kind === 'heater_radiator') {
    const warm = spec.label === 'warm';
    const cold = spec.label === 'cold';
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <StudioModel name="heater_radiator" />
        {warm && <pointLight position={[0, 2.2, 1.4]} intensity={24} distance={18} color="#FB923C" />}
        {cold && (
          <>
            <pointLight position={[0, 2.0, 1.2]} intensity={9} distance={12} color="#7DD3FC" />
            <Box p={[0, 2.66, 0]} s={[3.2, 0.14, 0.68]} c="#BAE6FD" rough={0.25} />
            <Box p={[-0.9, 0.12, 0.78]} s={[1.1, 0.2, 0.7]} c="#E0F2FE" rough={0.7} />
          </>
        )}
      </group>
    );
  }

  if (spec.kind === 'knitted_scarf') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <StudioModel name="knitted_scarf" />
      </group>
    );
  }

  if (spec.kind === 'snow_fall') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {Array.from({ length: 34 }, (_, i) => {
          const sx = ((i * 7 + Math.sin(frame * 0.08 + i) * 1.4) % 20) - 10;
          const sz = ((i * 5) % 12) - 6;
          const sy = 14 - ((frame * 0.35 + i * 2.3) % 14);
          return (
            <mesh key={i} position={[sx, sy, sz]} rotation={[frame * 0.05 + i, frame * 0.04, 0]}>
              <boxGeometry args={[0.18, 0.18, 0.18]} />
              <meshStandardMaterial color="#F8FAFC" emissive="#E0F2FE" emissiveIntensity={0.35} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (spec.kind === 'ice_lock_door') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* Heavy school double door with frost seal & locked red padlock */}
        <Box p={[0, 3.6, 0]} s={[4.4, 7.2, 0.4]} c="#475569" rough={0.6} shadow />
        <Box p={[-1.0, 3.5, 0.23]} s={[1.7, 6.2, 0.08]} c="#92400E" rough={0.7} />
        <Box p={[1.0, 3.5, 0.23]} s={[1.7, 6.2, 0.08]} c="#92400E" rough={0.7} />
        {/* Frosted glass panes + ice crust along edges */}
        {[-1.0, 1.0].map((dx) => (
          <Box key={dx} p={[dx, 4.9, 0.29]} s={[1.2, 2.0, 0.06]} c="#BAE6FD" e="#38BDF8" ei={0.25} />
        ))}
        {/* Heavy iron lock bar & glowing red padlock */}
        <Box p={[0, 3.1, 0.35]} s={[3.7, 0.32, 0.18]} c="#1E293B" metal={0.6} shadow />
        <Box p={[0, 2.75, 0.48]} s={[0.62, 0.72, 0.26]} c="#DC2626" e="#EF4444" ei={0.45} shadow />
        <Box p={[0, 3.3, 0.48]} s={[0.42, 0.36, 0.14]} c="#CBD5E1" metal={0.7} />
        {/* Ice drift at bottom threshold */}
        <Box p={[0, 0.18, 0.45]} s={[4.6, 0.36, 0.9]} c="#E0F2FE" rough={0.65} />
        <pointLight position={[0, 3.2, 1.4]} intensity={10} distance={10} color="#EF4444" />
      </group>
    );
  }

  if (spec.kind === 'fridge_pulled') {
    const pulled = spec.label !== 'closed';
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* Main rounded stainless-steel refrigerator cabinet */}
        <RoundedBox position={[0, 3.2, -0.3]} args={[3.2, 6.4, 2.4]} radius={0.14} smoothness={3} castShadow receiveShadow>
          <meshStandardMaterial color="#CBD5E1" metalness={0.45} roughness={0.3} />
        </RoundedBox>
        {/* Recessed cool interior bay + shelf + milk/food blocks */}
        <Box p={[0, 3.2, 0.72]} s={[2.6, 5.4, 0.5]} c="#E0F2FE" e="#BAE6FD" ei={0.25} />
        {[1.6, 3.0, 4.4].map((sy) => (
          <Box key={sy} p={[0, sy, 0.76]} s={[2.45, 0.12, 0.55]} c="#F8FAFC" />
        ))}
        <Cyl p={[-0.6, 2.0, 0.8]} rt={0.22} h={0.75} c="#FFFFFF" />
        <Box p={[0.5, 3.4, 0.8]} s={[0.7, 0.65, 0.5]} c="#F59E0B" />
        {/* Hinged / ripped steel door swinging forward when magnetized */}
        <group position={[-1.55, 3.2, 0.96]} rotation={[0, pulled ? -1.15 : 0, pulled ? -0.08 : 0]}>
          <RoundedBox position={[1.55, 0, 0.14]} args={[3.15, 6.1, 0.28]} radius={0.1} smoothness={2} castShadow>
            <meshStandardMaterial color="#94A3B8" metalness={0.55} roughness={0.25} />
          </RoundedBox>
          <Box p={[2.75, 3.5 - 3.2, 0.34]} s={[0.18, 2.2, 0.16]} c="#334155" metal={0.7} />
        </group>
      </group>
    );
  }

  if (spec.kind === 'tin_shelf') {
    const rattle = spec.label === 'rattle' ? Math.sin(frame * 2.1) * 0.08 : 0;
    const labelTex = textTex([{ text: 'CANNED GOODS', color: '#FEF08A', size: 64 }], { w: 512, h: 128, bg: '#1E293B', border: '#F59E0B', borderWidth: 10 });
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* Rounded steel grocery shelf with 3 tiers of colorful tin cans */}
        <RoundedBox position={[0, 0.25, 0]} args={[5.4, 0.5, 2.1]} radius={0.08} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.45} />
        </RoundedBox>
        {[-2.5, 2.5].map((ux) => (
          <Box key={ux} p={[ux, 3.0, -0.75]} s={[0.28, 5.6, 0.45]} c="#475569" metal={0.5} shadow />
        ))}
        <Box p={[0, 3.0, -0.92]} s={[5.2, 5.4, 0.16]} c="#1E293B" />
        <Panel p={[0, 5.45, 0.92]} w={3.6} h={0.75} map={labelTex} />
        {[1.4, 3.0, 4.5].map((sy, row) => (
          <group key={sy}>
            <RoundedBox position={[0, sy, 0]} args={[5.2, 0.18, 1.85]} radius={0.05} smoothness={2} castShadow>
              <meshStandardMaterial color="#64748B" metalness={0.45} roughness={0.4} />
            </RoundedBox>
            {[-1.8, -0.9, 0, 0.9, 1.8].map((cx, ci) => (
              <Cyl
                key={ci}
                p={[cx + rattle * (ci % 2 ? 1 : -1), sy + 0.46, 0.2 + Math.abs(rattle) * ((row + ci) % 2)]}
                rt={0.28}
                rb={0.28}
                h={0.72}
                c={['#DC2626', '#2563EB', '#F59E0B', '#16A34A', '#94A3B8'][(ci + row) % 5]}
                metal={0.5}
              />
            ))}
          </group>
        ))}
      </group>
    );
  }

  if (spec.kind === 'street_sign_bend') {
    const pulled = spec.label === 'pulled';
    const signTex = textTex([{ text: 'STOP', color: '#FFFFFF', size: 220 }], { w: 512, h: 512, bg: '#DC2626', border: '#FFFFFF', borderWidth: 24 });
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* Chunky tilted street pole + octagonal STOP sign leaning under magnetic pull */}
        <Box p={[0, 0.16, 0]} s={[1.1, 0.32, 1.1]} c="#475569" metal={0.5} shadow />
        <group rotation={[pulled ? 0.15 : 0, 0, pulled ? 0.38 : 0]}>
          <Cyl p={[0, 3.1, 0]} rt={0.14} rb={0.16} h={6.2} c="#94A3B8" metal={0.7} shadow />
          <RoundedBox position={[0, 5.8, 0]} rotation={[0, 0, Math.PI / 4]} args={[1.7, 1.7, 0.16]} radius={0.08} smoothness={2} castShadow>
            <meshStandardMaterial color="#B91C1C" roughness={0.35} />
          </RoundedBox>
          <Panel p={[0, 5.8, 0.12]} w={1.35} h={1.35} map={signTex} />
        </group>
        {/* Chunky Roblox bicycle next to the pole */}
        <group position={[2.1, 0, 0.25]} rotation={[0, -0.35, pulled ? -0.18 : 0]}>
          {[-0.95, 0.95].map((wx) => (
            <group key={wx} position={[wx, 0.65, 0]}>
              <mesh castShadow>
                <torusGeometry args={[0.56, 0.11, 8, 18]} />
                <meshStandardMaterial color="#1E293B" roughness={0.8} />
              </mesh>
              <mesh>
                <torusGeometry args={[0.38, 0.04, 6, 16]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.7} />
              </mesh>
            </group>
          ))}
          <Box p={[0, 1.15, 0]} r={[0, 0, 0.1]} s={[1.75, 0.14, 0.16]} c="#2563EB" metal={0.4} shadow />
          <Box p={[-0.45, 1.55, 0]} s={[0.48, 0.14, 0.32]} c="#1E293B" />
          <Box p={[0.75, 1.75, 0]} s={[0.16, 0.65, 0.95]} c="#CBD5E1" metal={0.7} />
        </group>
      </group>
    );
  }

  if (spec.kind === 'magnet_crane') {
    const mode = spec.label || 'tilted';
    const swing = mode === 'snapped' ? Math.sin(frame * 0.45) * 0.48 : mode === 'swing' ? Math.sin(frame * 0.22) * 0.26 : 0.06;
    const warnTex = textTex([{ text: 'STEEL COURAGE', color: '#111827', size: 68 }], { w: 512, h: 140, bg: '#FACC15', border: '#111827', borderWidth: 14 });
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* Heavy base ballast + yellow construction tower + angled boom + giant swinging steel hook */}
        <RoundedBox position={[0, 0.7, 0]} args={[3.6, 1.4, 3.6]} radius={0.1} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.55} />
        </RoundedBox>
        <Box p={[0, 7.6, 0]} s={[1.45, 13.0, 1.45]} c="#EAB308" metal={0.35} shadow />
        {[3.0, 6.0, 9.0, 12.0].map((ty) => (
          <Box key={ty} p={[0, ty, 0]} s={[1.65, 0.24, 1.65]} c="#1E293B" metal={0.5} />
        ))}
        <Panel p={[0, 4.6, 0.8]} w={2.4} h={0.7} map={warnTex} />
        {/* Boom arm reaching forward-right (+X) */}
        <group position={[0, 13.8, 0]} rotation={[0, 0, mode === 'snapped' ? -0.18 : -0.06]}>
          <Box p={[4.5, 0, 0]} s={[11.5, 1.15, 1.25]} c="#EAB308" metal={0.35} shadow />
          <Box p={[-2.4, 0.2, 0]} s={[2.8, 1.4, 1.8]} c="#1E293B" metal={0.4} shadow />
          {/* Cable & giant iron crane hook */}
          <group position={[8.6, -0.4, 0]} rotation={[swing, 0, swing * 0.8]}>
            <Cyl p={[0, -3.4, 0]} rt={0.09} h={6.8} c="#1E293B" metal={0.8} />
            <RoundedBox position={[0, -6.9, 0]} args={[0.95, 0.95, 0.7]} radius={0.1} smoothness={2} castShadow>
              <meshStandardMaterial color="#F59E0B" metalness={0.45} roughness={0.35} />
            </RoundedBox>
            <mesh position={[0, -7.85, 0]} rotation={[0, 0, Math.PI * 0.25]} castShadow>
              <torusGeometry args={[0.62, 0.18, 10, 18, Math.PI * 1.45]} />
              <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
            </mesh>
          </group>
        </group>
      </group>
    );
  }

  if (spec.kind === 'falling_pipes') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {[
          [0, 0.42, 0, 0.1],
          [-0.75, 0.36, 0.35, -0.25],
          [0.65, 0.95, -0.2, 0.32],
        ].map(([px, py, pz, rz], i) => (
          <group key={i} position={[px, py, pz]} rotation={[0, 0, rz + Math.PI / 2]}>
            <Cyl p={[0, 0, 0]} rt={0.34} h={5.2} c={['#64748B', '#94A3B8', '#475569'][i]} metal={0.8} shadow />
            <Cyl p={[0, 2.35, 0]} rt={0.44} h={0.22} c="#334155" metal={0.85} />
            <Cyl p={[0, -2.35, 0]} rt={0.44} h={0.22} c="#334155" metal={0.85} />
          </group>
        ))}
      </group>
    );
  }

  if (spec.kind === 'shed_locked') {
    const isOpen = spec.label === 'open';
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {/* Cozy wooden backyard tool shed with corrugated metal roof */}
        <RoundedBox position={[0, 3.0, -0.8]} args={[7.0, 6.0, 4.4]} radius={0.12} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial map={woodMap} roughness={0.82} />
        </RoundedBox>
        <Box p={[0, 6.25, -0.8]} r={[0.08, 0, 0]} s={[7.8, 0.45, 5.2]} c="#475569" metal={0.45} shadow />
        {/* Dark interior recess + visible tool silhouettes when open */}
        <Box p={[0, 2.8, 1.38]} s={[3.6, 5.2, 0.12]} c="#0F172A" />
        {[-0.8, 0.0, 0.8].map((tx, i) => (
          <Box key={i} p={[tx, 3.3, 1.48]} s={[0.26, 2.2, 0.14]} c={['#CBD5E1', '#DC2626', '#F59E0B'][i]} metal={0.7} />
        ))}
        {/* Door with heavy steel padlock & chain */}
        <group position={[-1.85, 2.8, 1.48]} rotation={[0, isOpen ? -1.25 : 0, 0]}>
          <Box p={[1.85, 0, 0]} s={[3.7, 5.2, 0.24]} c="#78350F" rough={0.8} shadow />
          <Box p={[1.85, 0.1, 0.16]} s={[3.4, 0.3, 0.14]} c="#334155" metal={0.7} />
          {!isOpen && (
            <group position={[1.85, -0.25, 0.28]}>
              <Box p={[0, 0, 0]} s={[0.75, 0.85, 0.24]} c="#F59E0B" metal={0.65} shadow />
              <Box p={[0, 0.55, 0]} s={[0.45, 0.45, 0.16]} c="#CBD5E1" metal={0.8} />
            </group>
          )}
        </group>
      </group>
    );
  }

  if (spec.kind === 'polaroid_photo') {
    // label: 'back' | 'icecream' | 'icecream_back'
    const showBack = /back/.test(spec.label ?? '');
    return (
      <group position={p} rotation={[spec.rotationX ?? 0, (spec.rotationY ?? 0) + (showBack ? Math.PI : 0), spec.rotationZ ?? 0]} scale={scale}>
        <PolaroidMesh variant={/icecream/.test(spec.label ?? '') ? 'icecream' : 'park'} />
      </group>
    );
  }

  if (spec.kind === 'receipt_scroll') {
    // position = top of the strip (her hand); it hangs to the ground and trails toward +Z.
    // label "unroll:A:B" grows it over frames A..B, "roll:A:B" rolls it back up (move* keys stay free for position).
    const m = /^(unroll|roll):(\d+):(\d+)$/.exec(spec.label ?? '');
    const k = m ? Math.min(1, Math.max(0, (frame - +m[2]) / Math.max(1, +m[3] - +m[2]))) : 1;
    const unroll = m && m[1] === 'roll' ? 1 - k : k;
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <ReceiptScroll hang={spec.position[1] / scale} unroll={unroll} />
      </group>
    );
  }

  if (spec.kind === 'halte_desa' || spec.kind === 'suitcase' || spec.kind === 'protest_banner' || spec.kind === 'petition_book') {
    return (
      <group position={p} rotation={[spec.rotationX ?? 0, spec.rotationY ?? 0, spec.rotationZ ?? 0]} scale={scale}>
        {spec.kind === 'halte_desa' && <HalteDesa />}
        {spec.kind === 'suitcase' && <Suitcase color={spec.color} />}
        {spec.kind === 'protest_banner' && <ProtestBanner text={spec.label} />}
        {spec.kind === 'petition_book' && <PetitionBook side={(spec.label as 'cover' | 'open' | 'back') || 'cover'} />}
      </group>
    );
  }

  if (spec.kind === 'cap_prop' || spec.kind === 'soccer_ball') {
    // moving (toPosition): the cap tumbles / the ball spins; label 'bounce' = ball hopping in place
    const a = spec.moveStartFrame ?? 0;
    const b = Math.max(a + 1, spec.moveEndFrame ?? a + 30);
    const u = spec.moveStartFrame !== undefined ? Math.min(1, Math.max(0, (frame - a) / (b - a))) : 0;
    const hop = spec.label === 'bounce' ? Math.abs(Math.sin(frame * 0.22)) * 1.6 : 0;
    return (
      <group position={[p[0], p[1] + hop, p[2]]} rotation={[(spec.rotationX ?? 0) + u * 2.6, spec.rotationY ?? 0, (spec.rotationZ ?? 0) + u * 1.4]} scale={scale}>
        {spec.kind === 'cap_prop' ? <HeadAccessory spec={{ type: 'cap', color: spec.color ?? '#1F2937' }} /> : <SoccerBall />}
      </group>
    );
  }

  if (
    spec.kind === 'rule_board' || spec.kind === 'fruit_basket' || spec.kind === 'pillow' || spec.kind === 'blanket' ||
    spec.kind === 'tally_board' || spec.kind === 'big_cake' || spec.kind === 'flower_arch' || spec.kind === 'flower_pile' ||
    spec.kind === 'big_leaf'
  ) {
    // rule_board label: covered | open | peel:A:B | cover:A:B; fruit_basket label: small | big | huge; tally_board label: day count
    return (
      <group position={p} rotation={[spec.rotationX ?? 0, spec.rotationY ?? 0, spec.rotationZ ?? 0]} scale={scale}>
        {spec.kind === 'rule_board' && <RuleBoard label={spec.label} frame={frame} />}
        {spec.kind === 'fruit_basket' && <FruitBasket size={spec.label} />}
        {spec.kind === 'pillow' && <Pillow />}
        {spec.kind === 'blanket' && <Blanket />}
        {spec.kind === 'tally_board' && <TallyBoard count={Number(spec.label ?? 5)} />}
        {spec.kind === 'big_cake' && <BigCake />}
        {spec.kind === 'flower_arch' && <FlowerArch frame={frame} />}
        {spec.kind === 'flower_pile' && <FlowerPile />}
        {spec.kind === 'big_leaf' && <BigLeaf />}
      </group>
    );
  }

  if (
    spec.kind === 'phone_screen' || spec.kind === 'drink_glass' || spec.kind === 'snack_bag' || spec.kind === 'handbag' ||
    spec.kind === 'party_banner' || spec.kind === 'party_balloons' || spec.kind === 'drinks_table'
  ) {
    // phone_screen label: invite | profile | timer | ring | off; drink_glass label 'half' / 'empty'; snack_bag 'folded'
    return (
      <group position={p} rotation={[spec.rotationX ?? 0, spec.rotationY ?? 0, spec.rotationZ ?? 0]} scale={scale}>
        {spec.kind === 'phone_screen' && <PhoneScreen mode={(spec.label as PhoneMode) || 'timer'} frame={frame} />}
        {spec.kind === 'drink_glass' && <DrinkGlass fill={spec.label === 'half' ? 0.45 : spec.label === 'empty' ? 0 : 1} color={spec.color} />}
        {spec.kind === 'snack_bag' && <SnackBag folded={spec.label === 'folded'} />}
        {spec.kind === 'handbag' && <Handbag color={spec.color} />}
        {spec.kind === 'party_banner' && <PartyBanner text={spec.label} frame={frame} />}
        {spec.kind === 'party_balloons' && <PartyBalloons frame={frame} />}
        {spec.kind === 'drinks_table' && <DrinksTable />}
      </group>
    );
  }

  if (
    spec.kind === 'raffle_box' || spec.kind === 'prize_ticket' || spec.kind === 'ticket_roll_station' ||
    spec.kind === 'giant_chair' || spec.kind === 'prize_slippers' || spec.kind === 'board_game' ||
    spec.kind === 'desk_photo' || spec.kind === 'folding_mat' || spec.kind === 'ceiling_hole' ||
    spec.kind === 'dollhouse' || spec.kind === 'loose_shoes'
  ) {
    return (
      <group position={p} rotation={[spec.rotationX ?? 0, spec.rotationY ?? 0, spec.rotationZ ?? 0]} scale={scale}>
        {spec.kind === 'raffle_box' && <RaffleBox label={spec.label} />}
        {spec.kind === 'prize_ticket' && <PrizeTicket label={spec.label} frame={frame} />}
        {spec.kind === 'ticket_roll_station' && <TicketRollStation label={spec.label} frame={frame} />}
        {spec.kind === 'giant_chair' && <GiantChair label={spec.label} frame={frame} />}
        {spec.kind === 'prize_slippers' && <PrizeSlippers label={spec.label} frame={frame} />}
        {spec.kind === 'board_game' && <BoardGame />}
        {spec.kind === 'desk_photo' && <DeskPhoto />}
        {spec.kind === 'folding_mat' && <FoldingMat />}
        {spec.kind === 'ceiling_hole' && <CeilingHole label={spec.label} />}
        {spec.kind === 'dollhouse' && <Dollhouse label={spec.label} frame={frame} />}
        {spec.kind === 'loose_shoes' && <LooseShoes />}
      </group>
    );
  }

  if (
    spec.kind === 'flopping_fish' || spec.kind === 'beach_trash_can' || spec.kind === 'evac_hill_sign' ||
    spec.kind === 'hotel_side_sign' || spec.kind === 'tsunami_wave'
  ) {
    return (
      <group position={p} rotation={[spec.rotationX ?? 0, spec.rotationY ?? 0, spec.rotationZ ?? 0]} scale={scale}>
        {spec.kind === 'flopping_fish' && <FloppingFish frame={frame} />}
        {spec.kind === 'beach_trash_can' && <BeachTrashCan />}
        {spec.kind === 'evac_hill_sign' && <EvacHillSign />}
        {spec.kind === 'hotel_side_sign' && <HotelSideSign />}
        {spec.kind === 'tsunami_wave' && <TsunamiWave label={spec.label} frame={frame} />}
      </group>
    );
  }

  if (spec.kind === 'fries_box' || spec.kind === 'bouquet' || spec.kind === 'model') {
    // model: label = public/models name (e.g. 'kenney/stall-green'); fries_box: label 'half' = half eaten
    return (
      <group position={p} rotation={[spec.rotationX ?? 0, spec.rotationY ?? 0, spec.rotationZ ?? 0]} scale={scale}>
        {spec.kind === 'fries_box' && <FriesBox half={spec.label === 'half'} />}
        {spec.kind === 'bouquet' && <Bouquet />}
        {spec.kind === 'model' && spec.label && <StudioModel name={spec.label} />}
      </group>
    );
  }

  if (spec.kind === 'lift_car' || spec.kind === 'lift_front') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {spec.kind === 'lift_car' ? <LiftCar frame={frame} label={spec.label} /> : <LiftFront frame={frame} label={spec.label} />}
      </group>
    );
  }

  if (spec.kind === 'park_bench') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        <ParkBench />
      </group>
    );
  }

  if (spec.kind === 'flying_notebook') {
    const coverCol = spec.color || '#2563EB';
    const startF = spec.moveStartFrame ?? 0;
    const endF = Math.max(startF + 1, spec.moveEndFrame ?? startF + 30);
    const moving = spec.moveStartFrame !== undefined;
    const u = moving ? Math.min(1, Math.max(0, (frame - startF) / (endF - startF))) : 0;
    const spinX = moving ? u * Math.PI * 1.4 : 0;
    const spinZ = moving ? u * Math.PI * 2.2 : 0;
    const nbTex = textTex(
      [{ text: 'BUKU', color: '#0F172A', size: 68 }, { text: 'TULIS', color: coverCol, size: 64 }],
      { w: 320, h: 200, bg: '#F8FAFC', border: '#334155', borderWidth: 10 }
    );
    return (
      <group position={p} rotation={[(spec.rotationX ?? 0) + spinX, spec.rotationY ?? 0, (spec.rotationZ ?? 0) + spinZ]} scale={scale}>
        {/* Level (a): chunky rounded school notebook cover + cream page block */}
        <RoundedBox position={[0.04, 0.85, 0]} args={[1.18, 1.54, 0.20]} radius={0.04} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#FEF9E7" roughness={0.85} />
        </RoundedBox>
        <Box p={[0, 0.85, 0.13]} s={[1.28, 1.62, 0.06]} c={coverCol} rough={0.48} shadow />
        <Box p={[0, 0.85, -0.13]} s={[1.28, 1.62, 0.06]} c={coverCol} rough={0.48} shadow />
        {/* Level (b): dark cloth spine binding + 3 silver staples */}
        <RoundedBox position={[-0.60, 0.85, 0]} args={[0.20, 1.64, 0.34]} radius={0.05} smoothness={2} castShadow>
          <meshStandardMaterial color="#1E293B" roughness={0.7} />
        </RoundedBox>
        {[-0.45, 0, 0.45].map((sy, i) => (
          <Box key={i} p={[-0.58, 0.85 + sy, 0.19]} s={[0.14, 0.06, 0.05]} c="#CBD5E1" metal={0.7} />
        ))}
        {/* Level (c): front name sticker >= 0.055 studs clear of front cover (+0.16) */}
        <Panel p={[0.06, 1.05, 0.218]} w={0.84} h={0.54} map={nbTex} />
        <Panel p={[0.06, 1.05, -0.218]} r={[0, Math.PI, 0]} w={0.84} h={0.54} map={nbTex} />
      </group>
    );
  }

  if (spec.kind === 'map_board') {
    return (
      <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
        {[-3.2, 3.2].map((px) => (
          <Box key={px} p={[px, 2.8, 0]} s={[0.45, 5.6, 0.45]} c="#78350F" shadow />
        ))}
        <Box p={[0, 4.4, 0]} s={[7.4, 4.0, 0.35]} c="#92400E" shadow />
        {tex && <Panel p={[0, 4.4, 0.2]} w={6.9} h={3.5} map={tex} />}
      </group>
    );
  }

  // milk_porch: chunky wooden/blue doorstep crate with 4 glass milk bottles
  return (
    <group position={p} rotation={[0, spec.rotationY ?? 0, 0]} scale={scale}>
      <Box p={[0, 0.38, 0]} s={[1.8, 0.76, 1.4]} c="#38BDF8" rough={0.5} shadow />
      <Box p={[0, 0.56, 0]} s={[1.64, 0.52, 1.24]} c="#E0F2FE" rough={0.5} />
      {[-0.42, 0.42].map((bx) =>
        [-0.3, 0.3].map((bz) => (
          <group key={`${bx}:${bz}`} position={[bx, 0.62, bz]}>
            <Cyl p={[0, 0.32, 0]} rt={0.16} rb={0.22} h={0.68} c="#FFFFFF" rough={0.2} shadow />
            <Cyl p={[0, 0.72, 0]} rt={0.13} h={0.14} c="#0284C7" rough={0.4} />
          </group>
        ))
      )}
    </group>
  );
};
