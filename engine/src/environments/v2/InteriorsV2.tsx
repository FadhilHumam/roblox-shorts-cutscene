import { useStoryFrame } from '../../storyTime';
import React from 'react';
import * as THREE from 'three';

import { Ball, Box, Cyl, Door, Panel, plankTex, textTex, tileTex } from '../kit';
import {
  Bookshelf,
  CeilingLamp,
  Chair,
  HOME_PALETTES,
  Picture,
  Plant,
  RoomShell,
  Table,
  WallClock,
  WallWindow,
} from '../interiors';
import { HouseVariant } from '../town/buildings';

/**
 * INTERIORS V2 — Re-mapped interior layouts reusing v1 Roblox building blocks & palettes.
 * Back wall at z = -8, side walls at x = ±13; center stage x in [-6, 6], z in [-3, 4] clear.
 */

const DEFAULT_BOARD = ['WELCOME TO CLASS!', 'RULE #1: BE ON TIME', 'HOMEWORK: PAGE 42'];

export const ClassroomV2: React.FC<{ night?: boolean; boardText?: string[] }> = ({ night = false, boardText = DEFAULT_BOARD }) => {
  const t = useStoryFrame() / 30;
  const colors = ['#F8FAFC', '#FDE047', '#BAE6FD', '#F8FAFC'];
  const board = textTex(
    boardText.slice(0, 4).map((text, i) => ({ text, color: colors[i % colors.length], size: boardText.length > 3 ? 70 : 84 })),
    { w: 1400, h: 640, bg: '#1E3A8A', border: '#B45309', borderWidth: 30 }
  );
  const poster1 = textTex([{ text: 'LEARN!', color: '#FFFFFF', size: 150 }], { w: 512, h: 640, bg: '#DC2626' });
  const poster2 = textTex([{ text: 'A+', color: '#111827', size: 180 }], { w: 512, h: 640, bg: '#86EFAC' });

  return (
    <group>
      <RoomShell wall="#E0F2FE" floorMap={plankTex('#B45309', 10, 8)} sideWall="#BAE6FD" />
      <Panel p={[0, 6.6, -7.95]} w={14} h={6.4} map={board} />
      <Box p={[0, 3.25, -7.6]} s={[13, 0.2, 0.6]} c="#B45309" />
      <WallClock p={[0, 11.4, -7.95]} t={t} />
      <Panel p={[-10, 7, -7.95]} w={2.6} h={3.2} map={poster2} />
      <Panel p={[10, 7, -7.95]} w={2.6} h={3.2} map={poster1} />
      {/* mirrored: windows right wall, door left wall */}
      {[-4, 3].map((z) => (
        <WallWindow key={z} p={[12.95, 6.5, z]} r={[0, -Math.PI / 2, 0]} night={night} w={4.6} h={5} />
      ))}
      <Door p={[-12.95, 0, -3]} r={[0, Math.PI / 2, 0]} color="#92400E" w={3} h={6.5} glassTop />
      {/* teacher desk moved to right front corner */}
      <group position={[5.5, 0, -4.4]}>
        <Box p={[0, 1.6, 0]} s={[5, 3.2, 2.4]} c="#78350F" shadow />
        <Box p={[0, 3.3, 0]} s={[5.3, 0.2, 2.7]} c="#92400E" />
        <Ball p={[-1.6, 3.75, 0.3]} rad={0.38} c="#EF4444" rough={0.3} />
        <Cyl p={[1.4, 3.6, 0]} rt={0.12} h={0.5} c="#78350F" />
        <Ball p={[1.4, 4.4, 0]} rad={0.6} c="#16A34A" />
      </group>
      {[-9.5, -5.5, 5.5, 9.5].flatMap((x) =>
        [0.5, 4.5].map((z) => (
          <group key={`${x}:${z}`} position={[x, 0, z]}>
            <Box p={[0, 2.2, 0]} s={[3.0, 0.25, 2.0]} c="#F59E0B" shadow />
            <Box p={[0, 1.4, 0.1]} s={[2.6, 0.8, 1.6]} c="#334155" metal={0.3} />
            <Chair p={[0, 0, 1.8]} r={[0, Math.PI, 0]} c="#DC2626" leg="#334155" />
          </group>
        ))
      )}
      <Bookshelf p={[-10.5, 0, -7]} c="#78350F" />
      <Plant p={[11.6, 0, -6.6]} />
    </group>
  );
};

export const HallwayV2: React.FC<{ night?: boolean }> = ({ night = false }) => {
  const banner = textTex([{ text: 'GO TOWN TIGERS!', color: '#FFFFFF', size: 120 }], { w: 1400, h: 220, bg: '#991B1B', border: '#FACC15', borderWidth: 14 });
  const board = textTex(
    [
      { text: 'NEWS', color: '#DC2626', size: 90 },
      { text: 'GAME NIGHT AT 7', color: '#111827', size: 46 },
      { text: 'WATCH PINE CREEK', color: '#111827', size: 46 },
    ],
    { w: 800, h: 560, bg: '#FDE68A', border: '#78350F', borderWidth: 26 }
  );
  const exit = textTex([{ text: 'EXIT', color: '#FFFFFF', size: 150 }], { w: 512, h: 220, bg: '#16A34A' });
  const lockerColors = ['#B91C1C', '#991B1B'];

  return (
    <group>
      <RoomShell wall="#FEF3C7" floorMap={tileTex('#F8FAFC', '#CBD5E1', 28, 18)} baseboard="#7F1D1D" height={13} />
      <Box p={[0, 0.02, 0]} s={[26, 0.02, 3]} c="#991B1B" receive />
      {Array.from({ length: 16 }, (_, i) => -12.4 + i * 1.55)
        .filter((x) => x < -2.4 || x > 2.4)
        .map((x, i) => (
          <group key={x} position={[x, 0, -7.4]}>
            <Box p={[0, 3.6, 0]} s={[1.5, 7.2, 1.2]} c={lockerColors[i % 2]} rough={0.35} metal={0.3} shadow />
            <Box p={[0.5, 3.8, 0.62]} s={[0.14, 0.6, 0.06]} c="#CBD5E1" metal={0.6} />
            <Box p={[0, 7.25, 0.05]} s={[1.5, 0.12, 1.3]} c="#7F1D1D" />
          </group>
        ))}
      <Door p={[0, 0, -7.95]} color="#78350F" w={3.4} h={6.6} glassTop />
      <Panel p={[0, 7.4, -7.95]} w={2.6} h={0.8} map={textTex([{ text: 'ROOM 204', color: '#FFFFFF', size: 120 }], { w: 640, h: 200, bg: '#1F2937' })} />
      <Panel p={[0, 10.4, -7.95]} w={14} h={2.2} map={banner} />
      {/* mirrored side walls */}
      <Panel p={[12.95, 5.4, 2]} r={[0, -Math.PI / 2, 0]} w={5} h={3.5} map={board} />
      <group position={[-12.4, 0, 2]} rotation={[0, Math.PI / 2, 0]}>
        <Box p={[0, 3.5, 0]} s={[5, 7, 1.2]} c="#78350F" />
        <Box p={[0, 4.2, 0.62]} s={[4.4, 5, 0.05]} c="#BAE6FD" opacity={0.35} rough={0.05} />
        {[-1.4, 0, 1.4].map((x, i) => (
          <Ball key={x} p={[x, 3.2 + (i % 2) * 2.2, 0]} rad={0.38} c="#FACC15" />
        ))}
      </group>
      <group position={[-12.95, 0, -4.5]} rotation={[0, Math.PI / 2, 0]}>
        <Door p={[0, 0, 0]} color="#475569" w={3} h={6.5} />
        <Panel p={[0, 7.2, 0.1]} w={1.8} h={0.8} map={exit} glow={0.5} />
      </group>
      {[-8, 0, 8].map((x) => (
        <Box key={x} p={[x, 12.8, -2]} s={[4, 0.15, 1.2]} c="#F8FAFC" e="#F8FAFC" ei={night ? 1.5 : 0.6} />
      ))}
    </group>
  );
};

export const LivingRoomV2: React.FC<{ variant?: HouseVariant; night?: boolean }> = ({ variant = 'blue', night = false }) => {
  const pal = HOME_PALETTES[variant];
  const frame = useStoryFrame();
  const tvGlow = 0.6 + 0.25 * Math.sin(frame * 0.7);
  return (
    <group>
      <RoomShell wall={pal.wall} floorMap={plankTex(pal.floor, 10, 7)} />
      {night && <pointLight position={[0, 9, 0]} intensity={18} distance={30} color="#FFE7B0" />}
      <group position={[0, 0, -5.6]}>
        <Box p={[0, 1.0, 0.2]} s={[9, 1.4, 3.4]} c={pal.sofa} shadow />
        <Box p={[0, 2.6, -1.2]} s={[9, 2.4, 1.0]} c={pal.sofa} />
        {[-1, 1].map((s) => (
          <Box key={s} p={[s * 4.8, 1.8, 0.2]} s={[0.9, 2.2, 3.4]} c={pal.sofa} />
        ))}
        {[-2.1, 2.1].map((x) => (
          <Box key={x} p={[x, 1.85, 0.5]} s={[4, 0.5, 2.6]} c={new THREE.Color(pal.sofa).multiplyScalar(1.15).getStyle()} />
        ))}
        <Box p={[-3, 2.8, -0.4]} r={[-0.25, 0, 0.15]} s={[1.3, 1.3, 0.4]} c="#F8FAFC" />
        <Box p={[3, 2.8, -0.4]} r={[-0.25, 0, -0.15]} s={[1.3, 1.3, 0.4]} c={pal.rug} />
      </group>
      <WallWindow p={[-8.4, 6.2, -7.95]} night={night} curtains={pal.accent} w={3.6} h={4.4} />
      <WallWindow p={[8.4, 6.2, -7.95]} night={night} curtains={pal.accent} w={3.6} h={4.4} />
      <Picture p={[0, 7.2, -7.95]} w={3.2} h={2.0} c="#F97316" />
      <Box p={[0, 0.05, -0.6]} s={[11, 0.1, 6]} c={pal.rug} />
      <Table p={[0, 0, -1.4]} w={4.2} d={2} h={1.2} c="#78350F" />
      {/* mirrored: TV on right wall, door & armchair on left */}
      <group position={[12.3, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <Box p={[0, 1.0, 0.3]} s={[6, 2, 1.6]} c="#1F2937" shadow />
        <Box p={[0, 4.4, 0]} s={[5.6, 3.2, 0.25]} c="#0F172A" />
        <Box p={[0, 4.4, 0.14]} s={[5.2, 2.8, 0.02]} c="#38BDF8" e="#0EA5E9" ei={tvGlow} />
      </group>
      <group position={[-9.4, 0, -1.6]} rotation={[0, 0.6, 0]}>
        <Box p={[0, 1.0, 0]} s={[3.2, 1.4, 3]} c={pal.accent} shadow />
        <Box p={[0, 2.5, -1.2]} s={[3.2, 2.2, 0.7]} c={pal.accent} />
      </group>
      <Plant p={[11.4, 0, -6.6]} scale={1.2} />
      <Bookshelf p={[-12.3, 0, 5]} r={[0, Math.PI / 2, 0]} />
      <Door p={[-12.95, 0, -2.5]} r={[0, Math.PI / 2, 0]} color="#92400E" w={3} h={6.5} />
      <CeilingLamp p={[0, 11, -1]} night={night} />
    </group>
  );
};

export const KitchenV2: React.FC<{ variant?: HouseVariant; night?: boolean }> = ({ variant = 'blue', night = false }) => {
  const pal = HOME_PALETTES[variant];
  const frame = useStoryFrame();
  return (
    <group>
      <RoomShell wall={pal.wall} floorMap={tileTex('#FEF3C7', '#D6D3D1', 20, 14)} />
      {night && <pointLight position={[0, 9, 0]} intensity={18} distance={30} color="#FFE7B0" />}
      <Box p={[0, 1.6, -7.0]} s={[20, 3.2, 2]} c="#F8FAFC" shadow />
      <Box p={[0, 3.3, -6.9]} s={[20.4, 0.25, 2.3]} c="#78350F" rough={0.35} />
      {[-8.5, -5.5, 5.5, 8.5].map((x) => (
        <Box key={x} p={[x, 8.6, -7.4]} s={[2.8, 2.8, 1.2]} c="#F8FAFC" shadow />
      ))}
      <WallWindow p={[0, 7.0, -7.95]} night={night} w={5} h={3.4} curtains={pal.accent} />
      <Box p={[0, 3.33, -6.8]} s={[3, 0.1, 1.5]} c="#94A3B8" metal={0.7} />
      {/* mirrored: stove left, fridge right, dining table left */}
      <group position={[-5.5, 0, -7]}>
        <Box p={[0, 1.6, 0]} s={[3, 3.2, 2.1]} c="#E5E7EB" metal={0.3} />
        <Box p={[0, 1.4, 1.06]} s={[2.4, 1.8, 0.05]} c="#111827" />
        <Box p={[0, 3.3, 0.05]} s={[3, 0.2, 2.2]} c="#111827" />
        <Cyl p={[0.7, 3.95, -0.4]} rt={0.6} h={1.0} c="#94A3B8" metal={0.8} />
        <Box p={[0, 8.6, -0.3]} s={[3.2, 1.2, 1.6]} c="#94A3B8" metal={0.6} />
      </group>
      <group position={[11.2, 0, -6.6]}>
        <Box p={[0, 4.2, 0]} s={[3, 8.4, 2.6]} c="#E5E7EB" metal={0.4} shadow />
        <Box p={[-1.1, 6.8, 1.36]} s={[0.15, 1.4, 0.12]} c="#94A3B8" metal={0.7} />
      </group>
      <Table p={[-8.4, 0, 2.4]} w={4.6} d={3.2} c="#B45309" />
      <Chair p={[-8.4, 0, 4.6]} r={[0, Math.PI, 0]} c={pal.accent} />
      <Chair p={[-11.0, 0, 2.4]} r={[0, Math.PI / 2, 0]} c={pal.accent} />
      <CeilingLamp p={[-8.4, 9.6, 2.4]} night={night} />
      <WallClock p={[0, 10.6, -7.95]} t={frame / 30} />
    </group>
  );
};

export const BedroomV2: React.FC<{ variant?: HouseVariant; night?: boolean }> = ({ variant = 'blue', night = false }) => {
  const pal = HOME_PALETTES[variant];
  const frame = useStoryFrame();
  const poster = textTex([{ text: 'SECRET?', color: '#FFFFFF', size: 110 }], { w: 512, h: 640, bg: pal.accent });
  return (
    <group>
      <RoomShell wall={pal.wall} floorMap={plankTex(pal.floor, 10, 7)} />
      {night && <pointLight position={[6, 6, -2]} intensity={10} distance={18} color="#FFD58A" />}
      <Box p={[1, 0.06, 0]} s={[9, 0.12, 6]} c={pal.rug} />
      {/* mirrored: bed on right, gaming desk on left, wardrobe on left wall */}
      <group position={[7, 0, -4.4]}>
        <Box p={[0, 0.8, 0]} s={[4.4, 1.6, 6.6]} c="#78350F" shadow />
        <Box p={[0, 2.5, -3.0]} s={[4.4, 3.2, 0.6]} c="#78350F" />
        <Box p={[0, 1.75, 0.1]} s={[4.0, 0.7, 6.0]} c="#F8FAFC" />
        <Box p={[0, 1.88, 0.9]} s={[4.1, 0.75, 4.2]} c={pal.blanket} shadow />
        <Box p={[0, 2.3, -2.0]} s={[2.8, 0.45, 1.4]} c="#FFFFFF" />
      </group>
      <group position={[11.4, 0, -6.4]}>
        <Box p={[0, 1.2, 0]} s={[2, 2.4, 2]} c="#92400E" />
        <Cyl p={[0, 2.8, 0]} rt={0.12} h={0.8} c="#1F2937" />
        <Cyl p={[0, 3.5, 0]} rt={0.4} rb={0.7} h={0.8} c="#FEF3C7" e="#FDE68A" ei={night ? 1.8 : 0.2} />
      </group>
      <WallWindow p={[-0.5, 6.6, -7.95]} night={night} curtains={pal.blanket} />
      <group position={[-7.4, 0, -6.2]}>
        <Table p={[0, 0, 0]} w={5.2} d={2.6} h={2.6} c="#F8FAFC" leg="#94A3B8" />
        <Box p={[0, 4.3, -0.6]} s={[3.4, 2.1, 0.2]} c="#0F172A" />
        <Box p={[0, 4.3, -0.48]} s={[3.1, 1.8, 0.02]} c="#22C55E" e="#16A34A" ei={0.5 + 0.2 * Math.sin(frame * 0.3)} />
        <Chair p={[0, 0, 2.2]} r={[0, Math.PI - 0.3, 0]} c="#DC2626" leg="#111827" />
      </group>
      <group position={[-12.0, 0, 2]} rotation={[0, Math.PI / 2, 0]}>
        <Box p={[0, 4.4, 0]} s={[5, 8.8, 1.8]} c="#B45309" shadow />
        <Box p={[0, 4.4, 0.92]} s={[0.08, 8.4, 0.04]} c="#78350F" />
      </group>
      <Panel p={[4.6, 7.4, -7.95]} w={2.4} h={3} map={poster} />
    </group>
  );
};
