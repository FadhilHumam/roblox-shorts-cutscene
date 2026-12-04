import React from 'react';
import { RoundedBox } from '@react-three/drei';
import { Ball, Box, cached, canvasTex, Cyl, Panel, plankTex, textTex, V3 } from '../kit';

/**
 * Props for "air_laut_mundur" (Tsunami Evacuation Short):
 *   - FloppingFish (`flopping_fish`): stranded fish flopping on wet sand patch with splash droplets
 *   - BeachTrashCan (`beach_trash_can`): slatted coastal waste bin with open top rim & "SAMPAH" plaque
 *   - EvacHillSign (`evac_hill_sign`): tsunami evacuation route board pointing uphill ("JALUR EVAKUASI -> BUKIT")
 *   - HotelSideSign (`hotel_side_sign`): hotel directional sign ("TANGGA DEPAN PENUH / PINTU & TANGGA SAMPING ->")
 *   - TsunamiWave (`tsunami_wave`): consistent multi-tier dark curling tsunami wave wall + animated white foam crest
 */

export const FloppingFish: React.FC<{ frame?: number }> = ({ frame = 0 }) => {
  const fishes: Array<{ pos: V3; col: string; belly: string; fin: string; yaw: number; phase: number; sc: number }> = [
    { pos: [-1.05, 0.22, 0.3], col: '#2E8BC0', belly: '#E2F1F8', fin: '#F5A623', yaw: 0.35, phase: 0.0, sc: 1.38 },
    { pos: [0.95, 0.22, -0.2], col: '#E05A47', belly: '#FFF1E6', fin: '#F5B82E', yaw: -0.55, phase: 2.1, sc: 1.26 },
    { pos: [0.05, 0.22, 1.05], col: '#38A3A5', belly: '#E6F4F1', fin: '#E05A47', yaw: 1.15, phase: 4.2, sc: 1.18 },
  ];

  return (
    <group>
      {/* Level (a): wet dark sand puddle base + small tidal rock resting at y = 0 */}
      <Cyl p={[0, 0.04, 0.2]} rt={2.45} rb={2.6} h={0.08} c="#A68652" rough={0.75} />
      <Cyl p={[-0.15, 0.085, 0.25]} rt={1.85} rb={1.92} h={0.03} c="#5EA8BE" rough={0.2} />
      <Ball p={[-1.65, 0.22, -0.75]} rad={0.42} sc={[1.3, 0.65, 1.1]} c="#64748B" rough={0.9} />

      {fishes.map((f, i) => {
        const hop = Math.abs(Math.sin(frame * 0.45 + f.phase)) * 0.48;
        const flopZ = Math.sin(frame * 0.9 + f.phase) * 0.42;
        const tailWag = Math.sin(frame * 1.35 + f.phase) * 0.48;
        return (
          <group
            key={i}
            position={[f.pos[0], f.pos[1] + hop, f.pos[2]]}
            rotation={[0.18, f.yaw, flopZ]}
            scale={f.sc}
          >
            {/* Level (a): chunky rounded fish body + lighter belly */}
            <RoundedBox position={[0, 0.18, 0]} args={[1.22, 0.3, 0.58]} radius={0.12} smoothness={3} castShadow>
              <meshStandardMaterial color={f.col} roughness={0.35} metalness={0.15} />
            </RoundedBox>
            <RoundedBox position={[0.06, 0.17, 0.17]} args={[0.96, 0.24, 0.3]} radius={0.08} smoothness={2}>
              <meshStandardMaterial color={f.belly} roughness={0.45} />
            </RoundedBox>

            {/* Level (b): wagging forked tail fin + dorsal fin + pectoral fin */}
            <group position={[-0.62, 0.18, 0]} rotation={[0, tailWag, 0]}>
              <Box p={[-0.24, 0, 0.16]} r={[0, 0.35, 0]} s={[0.46, 0.15, 0.28]} c={f.fin} rough={0.5} />
              <Box p={[-0.24, 0, -0.16]} r={[0, -0.35, 0]} s={[0.46, 0.15, 0.28]} c={f.fin} rough={0.5} />
            </group>
            <Box p={[-0.05, 0.19, -0.33]} r={[0, 0, 0.1]} s={[0.5, 0.14, 0.24]} c={f.fin} rough={0.5} />
            <Box p={[0.12, 0.35, 0.02]} r={[0.25, 0, -0.2]} s={[0.32, 0.09, 0.24]} c={f.fin} rough={0.5} />

            {/* Level (c): eye ring, pupil, gill stripe */}
            <Cyl p={[0.38, 0.34, -0.06]} rt={0.1} rb={0.1} h={0.04} c="#F8FAFC" rough={0.3} />
            <Cyl p={[0.39, 0.37, -0.06]} rt={0.05} rb={0.05} h={0.04} c="#0F172A" rough={0.2} />
            <Box p={[0.2, 0.34, 0.02]} s={[0.05, 0.03, 0.35]} c="#1E293B" />
          </group>
        );
      })}

      {/* Level (c): water splash droplets around the flopping fish */}
      {[-1.3, -0.25, 1.05, 0.45].map((dx, k) => {
        const dy = 0.28 + Math.abs(Math.sin(frame * 0.5 + k * 1.7)) * 0.65;
        return <Ball key={k} p={[dx, dy, (k - 1.5) * 0.52]} rad={0.09} c="#E0F2FE" rough={0.2} />;
      })}
    </group>
  );
};

export const BeachTrashCan: React.FC = () => {
  const wood = plankTex('#8C5A32', 2, 2);
  const badge = textTex(
    [
      { text: 'SAMPAH', color: '#FFF8EE', size: 96 },
      { text: 'PANTAI', color: '#FACC15', size: 70 },
    ],
    { w: 400, h: 250, bg: '#15803D', border: '#FFF8EE', borderWidth: 14, radius: 24 },
  );

  return (
    <group>
      {/* Level (a): stone plinth base (y = 0..0.2) + slatted wood outer drum (y = 0.2..2.45) */}
      <Cyl p={[0, 0.1, 0]} rt={1.02} rb={1.08} h={0.2} c="#CBD5E1" rough={0.85} shadow />
      <mesh position={[0, 1.32, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.92, 0.84, 2.25, 16]} />
        <meshStandardMaterial map={wood} roughness={0.82} />
      </mesh>

      {/* Level (b): dark steel bands, flared open rim & inner dark liner */}
      <Cyl p={[0, 0.45, 0]} rt={0.88} rb={0.87} h={0.15} c="#262B36" metal={0.55} rough={0.45} />
      <Cyl p={[0, 2.15, 0]} rt={0.94} rb={0.93} h={0.15} c="#262B36" metal={0.55} rough={0.45} />
      <Cyl p={[0, 2.52, 0]} rt={1.0} rb={0.94} h={0.15} c="#2E7D87" rough={0.5} shadow />
      <Cyl p={[0, 2.58, 0]} rt={0.82} rb={0.82} h={0.06} c="#0F172A" rough={0.9} />

      {/* Side support posts + rain hood canopy at y = 3.45 */}
      {[-0.98, 0.98].map((sx) => (
        <Box key={sx} p={[sx, 1.8, 0]} s={[0.13, 3.2, 0.15]} c="#262B36" metal={0.55} rough={0.45} />
      ))}
      <RoundedBox position={[0, 3.46, 0]} args={[2.18, 0.22, 1.62]} radius={0.06} smoothness={2} castShadow>
        <meshStandardMaterial color="#2E7D87" roughness={0.55} />
      </RoundedBox>

      {/* Level (c): front "SAMPAH PANTAI" sign plate (>= 0.06 proud of barrel front at z = 0.94) + trash peeking inside */}
      <Box p={[0, 1.32, 0.94]} s={[1.28, 0.82, 0.08]} c="#1E293B" />
      <Panel p={[0, 1.32, 1.01]} w={1.18} h={0.74} map={badge} />
      <Cyl p={[-0.25, 2.68, 0.1]} r={[0.25, 0, -0.3]} rt={0.18} rb={0.14} h={0.42} c="#F8FAFC" rough={0.4} />
      <Box p={[0.26, 2.65, -0.12]} r={[0.2, 0.4, 0.3]} s={[0.3, 0.22, 0.26]} c="#F5A623" rough={0.6} />
    </group>
  );
};

function evacBoardTexture() {
  return cached('tsunami-evac-hill-sign', () =>
    canvasTex(1024, 560, (c) => {
      c.fillStyle = '#15803D';
      c.fillRect(0, 0, 1024, 560);
      c.strokeStyle = '#FFF8EE';
      c.lineWidth = 22;
      c.strokeRect(18, 18, 988, 524);

      // Top orange warning banner
      c.fillStyle = '#EA580C';
      c.fillRect(30, 30, 964, 128);
      c.fillStyle = '#FFF8EE';
      c.font = '900 72px "Segoe UI", Arial';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('JALUR EVAKUASI TSUNAMI', 512, 96);

      // Left pictogram: running figure climbing slope + wave behind
      c.fillStyle = '#FFF8EE';
      c.beginPath();
      c.moveTo(60, 490);
      c.lineTo(310, 490);
      c.lineTo(310, 340);
      c.closePath();
      c.fill();
      c.beginPath();
      c.arc(195, 255, 30, 0, Math.PI * 2);
      c.fill();
      c.lineWidth = 18;
      c.lineCap = 'round';
      c.strokeStyle = '#FFF8EE';
      c.beginPath();
      c.moveTo(190, 290);
      c.lineTo(175, 365);
      c.lineTo(135, 420);
      c.moveTo(175, 365);
      c.lineTo(225, 400);
      c.moveTo(185, 315);
      c.lineTo(240, 295);
      c.moveTo(185, 315);
      c.lineTo(140, 335);
      c.stroke();

      // Main destination text + big right-up arrow
      c.fillStyle = '#FFF8EE';
      c.textAlign = 'left';
      c.font = '900 104px "Segoe UI", Arial';
      c.fillText('KE BUKIT', 350, 275);
      c.fillStyle = '#FACC15';
      c.font = '900 58px "Segoe UI", Arial';
      c.fillText('DATARAN TINGGI  ↗', 350, 415);
    }),
  );
}

export const EvacHillSign: React.FC = () => {
  const wood = plankTex('#6E472B', 1, 2);
  const map = evacBoardTexture();

  return (
    <group>
      {/* Level (a): twin stone footings (y = 0..0.36) + twin timber/steel posts (y = 0.36..6.1) */}
      {[-2.1, 2.1].map((px) => (
        <group key={px}>
          <RoundedBox position={[px, 0.18, 0]} args={[0.76, 0.36, 0.76]} radius={0.06} smoothness={2} castShadow>
            <meshStandardMaterial color="#94A3B8" roughness={0.85} />
          </RoundedBox>
          <Box p={[px, 3.23, 0]} s={[0.36, 5.74, 0.36]} map={wood} shadow />
        </group>
      ))}

      {/* Level (b): framed board box (y = 3.1..5.9) + protective roof hood + lower crossbar */}
      <RoundedBox position={[0, 4.5, 0.04]} args={[5.4, 2.95, 0.28]} radius={0.08} smoothness={2} castShadow>
        <meshStandardMaterial color="#1E293B" roughness={0.6} />
      </RoundedBox>
      <Box p={[0, 6.08, 0.12]} s={[5.7, 0.22, 0.62]} c="#334155" metal={0.45} shadow />
      <Box p={[0, 2.2, 0]} s={[4.6, 0.24, 0.22]} map={wood} />

      {/* Level (c): front & back high-contrast evacuation panels (>= 0.06 proud of board frame at z = +-0.24) */}
      <Panel p={[0, 4.5, 0.245]} w={5.08} h={2.68} map={map} />
      <Panel p={[0, 4.5, -0.165]} r={[0, Math.PI, 0]} w={5.08} h={2.68} map={map} />
      {/* Glowing amber solar beacon on top */}
      <Cyl p={[0, 6.32, 0.12]} rt={0.22} rb={0.26} h={0.26} c="#F59E0B" e="#F59E0B" ei={0.9} />
    </group>
  );
};

function hotelSideTexture() {
  return cached('tsunami-hotel-side-sign', () =>
    canvasTex(1024, 560, (c) => {
      c.fillStyle = '#1E293B';
      c.fillRect(0, 0, 1024, 560);
      c.strokeStyle = '#F5A623';
      c.lineWidth = 20;
      c.strokeRect(16, 16, 992, 528);

      // Top red alert strip
      c.fillStyle = '#C95D48';
      c.fillRect(28, 28, 968, 150);
      c.fillStyle = '#FFF8EE';
      c.font = '900 72px "Segoe UI", Arial';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('TANGGA DEPAN PENUH!', 512, 104);

      // Bottom directional guidance
      c.fillStyle = '#FACC15';
      c.font = '900 84px "Segoe UI", Arial';
      c.fillText('PINTU SAMPING ➔', 512, 290);

      c.fillStyle = '#E2E8F0';
      c.font = '800 58px "Segoe UI", Arial';
      c.fillText('TANGGA DARURAT HOTEL', 512, 435);
    }),
  );
}

export const HotelSideSign: React.FC = () => {
  const map = hotelSideTexture();

  return (
    <group>
      {/* Level (a): heavy cast-iron base feet + twin dark steel upright posts (y = 0..5.2) */}
      {[-1.85, 1.85].map((px) => (
        <group key={px}>
          <RoundedBox position={[px, 0.16, 0]} args={[0.65, 0.32, 0.95]} radius={0.06} smoothness={2} castShadow>
            <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.45} />
          </RoundedBox>
          <Box p={[px, 2.76, 0]} s={[0.28, 4.88, 0.28]} c="#262B36" metal={0.6} rough={0.4} shadow />
        </group>
      ))}

      {/* Level (b): brass-trimmed hotel signboard frame (y = 2.4..5.0) + lower tie bar */}
      <RoundedBox position={[0, 3.75, 0.04]} args={[4.6, 2.65, 0.26]} radius={0.08} smoothness={2} castShadow>
        <meshStandardMaterial color="#B45309" metalness={0.45} roughness={0.4} />
      </RoundedBox>
      <Box p={[0, 1.65, 0]} s={[3.95, 0.2, 0.2]} c="#262B36" metal={0.6} />

      {/* Level (c): sign panel (>= 0.06 proud of frame at z = 0.235) + top emergency light */}
      <Panel p={[0, 3.75, 0.235]} w={4.3} h={2.38} map={map} />
      <Panel p={[0, 3.75, -0.155]} r={[0, Math.PI, 0]} w={4.3} h={2.38} map={map} />
      <RoundedBox position={[0, 5.22, 0.04]} args={[1.4, 0.28, 0.36]} radius={0.06} smoothness={2}>
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.85} />
      </RoundedBox>
    </group>
  );
};

/**
 * Multi-layered curling Tsunami Wave wall.
 * Keeps a consistent 3-tier silhouette across every shot:
 *   - Default (for PropCheck): 7.6 studs wide x 5.6 studs tall next to `mc`.
 *   - In scenes: scale / position or pass `label="rise:A:B:h0:h1"` (grows height from h0 to h1 over frames A..B)
 *     or `label="wide"` (wide 88-stud horizon wave wall!).
 */
export const TsunamiWave: React.FC<{ label?: string; frame?: number }> = ({ label = '', frame = 0 }) => {
  const m = /^rise:(\d+):(\d+):([0-9.]+):([0-9.]+)(:wide)?$/.exec(label);
  const isWide = label.includes('wide');
  let hScale = 1;
  if (m) {
    const a = Number(m[1]);
    const b = Math.max(a + 1, Number(m[2]));
    const h0 = Number(m[3]);
    const h1 = Number(m[4]);
    const u = Math.min(1, Math.max(0, (frame - a) / (b - a)));
    const e = u * u * (3 - 2 * u);
    hScale = h0 + (h1 - h0) * e;
  }

  const W = isWide ? 88.0 : 7.6;
  const foamN = isWide ? 18 : 5;
  const swell = Math.sin(frame * 0.18) * 0.12;

  return (
    <group scale={[1, hScale, 1]}>
      {/* Level (a): deep dark-navy ocean surge base & continuous curved wave body (y = 0..4.8) */}
      <RoundedBox position={[0, 1.15, -0.35]} args={[W, 2.3, 4.4]} radius={0.38} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial color="#0F2942" roughness={0.28} metalness={0.12} />
      </RoundedBox>
      <RoundedBox position={[0, 2.85, -0.15]} args={[W - 0.16, 2.55, 3.6]} radius={0.36} smoothness={3} castShadow>
        <meshStandardMaterial color="#163E63" roughness={0.25} metalness={0.1} />
      </RoundedBox>

      {/* Level (b): forward-leaning upper wave face & curling crest lip with continuous back volume (y = 3.8..5.4) */}
      <RoundedBox
        position={[0, 4.25 + swell * 0.5, 0.15]}
        rotation={[0.24, 0, 0]}
        args={[W - 0.24, 1.65, 3.1]}
        radius={0.32}
        smoothness={3}
        castShadow
      >
        <meshStandardMaterial color="#1D5B87" roughness={0.24} />
      </RoundedBox>
      <RoundedBox
        position={[0, 5.05 + swell, 0.85]}
        rotation={[0.55, 0, 0]}
        args={[W - 0.32, 0.92, 2.35]}
        radius={0.26}
        smoothness={3}
        castShadow
      >
        <meshStandardMaterial color="#2978A0" roughness={0.22} />
      </RoundedBox>

      {/* Vertical water ribs on the front wave wall for surface depth */}
      {[-0.32, 0, 0.32].map((u, idx) => (
        <Box
          key={idx}
          p={[u * W, 2.65, 1.68]}
          r={[-0.1, 0, 0]}
          s={[isWide ? 4.2 : 0.72, 3.4, 0.14]}
          c="#3894B8"
          rough={0.3}
        />
      ))}

      {/* Level (c): churning white surf foam rollers along the curling crest & crashing base */}
      {Array.from({ length: foamN }, (_, i) => {
        const fx = -W / 2 + (i + 0.5) * (W / foamN);
        const bob = Math.sin(frame * 0.32 + i * 1.1) * 0.14;
        const rad = isWide ? 1.65 : 0.64;
        const sy = 0.58 / Math.max(1, hScale * 0.55);
        return (
          <React.Fragment key={i}>
            {/* Crest foam roller */}
            <Ball
              p={[fx, 5.32 + swell + bob, 1.72]}
              rad={rad}
              sc={[1.85, sy, 0.92]}
              c="#F0F9FF"
              rough={0.55}
            />
            {/* Base turbulent surf foam */}
            <Ball
              p={[fx, 0.45 - bob * 0.5, 1.85]}
              rad={rad * 0.98}
              sc={[1.85, sy * 0.9, 0.95]}
              c="#E0F2FE"
              rough={0.6}
            />
          </React.Fragment>
        );
      })}
    </group>
  );
};
