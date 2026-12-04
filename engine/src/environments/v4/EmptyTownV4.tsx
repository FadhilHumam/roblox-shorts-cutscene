import { useStoryFrame } from '../../storyTime';
import React, { useMemo } from 'react';

import { Box, Panel, studTex, textTex } from '../kit';

const VACANT_LOTS: Array<{ x: number; z: number; w: number; d: number; glow?: string }> = [
  { x: -38, z: -15, w: 22, d: 18, glow: '#38BDF8' },
  { x: -12, z: -14, w: 18, d: 16 },
  { x: 14, z: -15, w: 22, d: 18 },
  { x: 42, z: -14, w: 18, d: 16 },
  { x: -36, z: 30, w: 20, d: 18 },
  { x: -8, z: 29, w: 18, d: 16 },
  { x: 20, z: 30, w: 20, d: 18 },
];

const LoneLamp: React.FC<{ x: number; z: number; south?: boolean; night: boolean; flicker?: boolean }> = ({
  x,
  z,
  south = false,
  night,
  flicker = false,
}) => {
  const frame = useStoryFrame();
  const on = flicker ? Math.sin(frame * 0.45 + x) > -0.35 : true;
  const dir = south ? -1 : 1;
  return (
    <group position={[x, 0, z]}>
      <Box p={[0, 3.5, 0]} s={[0.35, 7, 0.35]} c="#334155" shadow />
      <Box p={[0, 7.1, dir * 0.6]} s={[0.9, 0.32, 1.6]} c="#334155" />
      <mesh position={[0, 6.85, dir * 1.0]}>
        <boxGeometry args={[0.58, 0.16, 0.58]} />
        <meshStandardMaterial
          color={on ? '#E0F2FE' : '#1E293B'}
          emissive="#7DD3FC"
          emissiveIntensity={night && on ? 2.2 : on ? 0.35 : 0}
        />
      </mesh>
      {night && on && <pointLight position={[0, 6.2, dir * 1]} intensity={22} distance={18} color="#BAE6FD" />}
    </group>
  );
};

/**
 * Ghosted Maple Lane street after 10 time-loop rewinds erase every building in town.
 * Same asphalt corridor and sidewalks as v4 street, with empty dirt plots and faint chalk lot outlines
 * where the houses stood (stage clear zone x in [-10, 10], z in [-3, 5]).
 */
export const EmptyTownV4: React.FC<{ night?: boolean }> = ({ night = false }) => {
  const turfMap = useMemo(() => studTex('#64748B', '#475569', 60, 60), []);
  const lotTex = useMemo(
    () =>
      textTex(
        [
          { text: 'PLOT VACANT', size: 62, color: '#94A3B8' },
          { text: '0 HOUSES', size: 54, color: '#38BDF8' },
        ],
        { w: 512, h: 256, bg: '#1E293B', border: '#475569', borderWidth: 16 }
      ),
    []
  );
  const dashes = useMemo(() => Array.from({ length: 22 }, (_, i) => -96 + i * 9), []);

  return (
    <group>
      {/* Muted pale earth baseplate where town lawns used to be */}
      <Box p={[0, -0.55, 0]} s={[420, 1, 360]} c="#717D78" map={turfMap} />

      {/* Same Maple Lane asphalt road & concrete sidewalks minus any homes */}
      <Box p={[0, -0.1, -1.8]} s={[260, 0.2, 5.4]} c="#CBD5E1" rough={0.9} receive />
      <Box p={[0, -0.12, 8.0]} s={[260, 0.16, 14.2]} c="#334155" rough={0.9} receive />
      <Box p={[0, -0.1, 17.8]} s={[260, 0.2, 5.4]} c="#CBD5E1" rough={0.9} receive />
      {dashes.map((dx) => (
        <Box key={dx} p={[dx, -0.02, 8.0]} s={[4.0, 0.02, 0.35]} c="#94A3B8" />
      ))}

      {/* Empty dirt squares + eerie glowing dashed foundation outlines where every house vanished */}
      {VACANT_LOTS.map((lot, idx) => (
        <group key={idx} position={[lot.x, 0, lot.z]}>
          <Box p={[0, -0.01, 0]} s={[lot.w, 0.06, lot.d]} c="#57534E" rough={0.95} receive />
          {/* Hollow chalk perimeter rim */}
          <Box p={[0, 0.04, -lot.d / 2]} s={[lot.w, 0.06, 0.25]} c="#CBD5E1" e={lot.glow} ei={lot.glow ? 0.55 : 0} />
          <Box p={[0, 0.04, lot.d / 2]} s={[lot.w, 0.06, 0.25]} c="#CBD5E1" e={lot.glow} ei={lot.glow ? 0.55 : 0} />
          <Box p={[-lot.w / 2, 0.04, 0]} s={[0.25, 0.06, lot.d]} c="#CBD5E1" e={lot.glow} ei={lot.glow ? 0.55 : 0} />
          <Box p={[lot.w / 2, 0.04, 0]} s={[0.25, 0.06, lot.d]} c="#CBD5E1" e={lot.glow} ei={lot.glow ? 0.55 : 0} />
          {/* Lonely remaining porch welcome strip */}
          <Box p={[0, 0.04, lot.z < 0 ? lot.d / 2 + 1.4 : -lot.d / 2 - 1.4]} s={[2.4, 0.06, 1.2]} c="#94A3B8" />
        </group>
      ))}

      {/* Tilted barren neighborhood notice post left along north verge */}
      <group position={[-8.8, 0, -4.6]} rotation={[0.04, 0.22, -0.08]}>
        <Box p={[0, 1.9, 0]} s={[0.24, 3.8, 0.24]} c="#475569" shadow />
        <Box p={[0, 3.6, 0]} s={[3.2, 1.5, 0.2]} c="#1E293B" shadow />
        <Panel p={[0, 3.6, 0.12]} w={2.95} h={1.32} map={lotTex} />
      </group>

      {/* Lonely streetlamps along empty curbs */}
      {[-28, -4, 24, 52].map((lx, i) => (
        <React.Fragment key={lx}>
          <LoneLamp x={lx} z={-4.0} night={night} flicker={i % 2 === 1} />
          <LoneLamp x={lx + 10} z={20.0} south night={night} />
        </React.Fragment>
      ))}
    </group>
  );
};
