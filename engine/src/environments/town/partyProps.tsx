// "sewa pacar" props: phone screens (invitation / rent profile / one-hour timer), drink glasses, snack bag, handbag
// and party decor (bunting banner, balloons, drinks table). R6 scale (1 unit = 1 stud), base at y 0, front +Z.
import React from 'react';
import { RoundedBox } from '@react-three/drei';
import { Ball, Box, cached, canvasTex, Cyl, Panel, plankTex, stripeTex, textTex, V3 } from '../kit';

export type PhoneMode = 'invite' | 'profile' | 'timer' | 'ring' | 'off';

const W = 512;
const H = 1024;

/** Phone UI drawn on a canvas: status bar, app header and one card per mode. */
function phoneScreenTex(mode: PhoneMode) {
  return cached(`phone-screen:${mode}`, () =>
    canvasTex(W, H, (c) => {
      const bg = mode === 'ring' ? '#FDE2E2' : mode === 'off' ? '#E5E7EB' : '#FFF8EE';
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      // status bar
      c.fillStyle = '#1F2937';
      c.font = '700 30px "Segoe UI", Arial';
      c.textAlign = 'left';
      c.fillText('19:00', 34, 52);
      c.textAlign = 'right';
      c.fillText('▮▮▮ 82%', W - 30, 52);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const header = (title: string, col: string) => {
        c.fillStyle = col;
        c.fillRect(0, 78, W, 120);
        c.fillStyle = '#FFF8EE';
        c.font = '900 52px "Segoe UI", Arial';
        c.fillText(title, W / 2, 140);
      };
      const card = (y: number, h: number, col = '#FFFFFF') => {
        c.fillStyle = col;
        c.beginPath();
        c.roundRect(34, y, W - 68, h, 34);
        c.fill();
      };
      const text = (t: string, y: number, size: number, col = '#1F2937', weight = 900) => {
        c.font = `${weight} ${size}px "Segoe UI", Arial`;
        c.fillStyle = col;
        c.fillText(t, W / 2, y);
      };
      if (mode === 'invite') {
        header('UNDANGAN', '#C95D48');
        card(240, 520, '#FFFFFF');
        // confetti burst (canvas emoji fonts are not reliable in headless Chrome)
        ['#E05A47', '#E9BE6B', '#2E7D87', '#7C5CA8', '#F2A7B8', '#8FCB5A'].forEach((col, i) => {
          c.fillStyle = col;
          c.beginPath();
          c.arc(W / 2 + Math.cos(i * 1.05) * 70, 340 + Math.sin(i * 1.05) * 50, 16, 0, Math.PI * 2);
          c.fill();
        });
        c.fillStyle = '#C95D48';
        c.beginPath();
        c.moveTo(W / 2 - 34, 380);
        c.lineTo(W / 2 + 34, 380);
        c.lineTo(W / 2, 290);
        c.fill();
        text('Kamu diundang', 450, 44, '#475569', 700);
        text('PESTA MIA', 530, 74, '#C95D48');
        text('Sabtu · 19.00', 620, 42, '#1F2937', 700);
        text('Jangan telat ya!', 690, 36, '#64748B', 600);
        card(810, 120, '#2E7D87');
        text('HADIR', 870, 52, '#FFF8EE');
      } else if (mode === 'profile') {
        header('TEMAN KONDANGAN', '#2E7D87');
        text('Jasa teman datang ke acara', 238, 32, '#475569', 700);
        // avatar
        c.fillStyle = '#7C5CA8';
        c.beginPath();
        c.arc(W / 2, 370, 96, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#F5D7C3';
        c.beginPath();
        c.arc(W / 2, 395, 62, 0, Math.PI * 2);
        c.fill();
        text('Miyabi', 512, 64);
        text('★★★★★ 4,9', 580, 38, '#E9A23B', 800);
        card(630, 150, '#FFFFFF');
        text('Rp 150rb', 680, 54, '#1F2937');
        text('per 1 JAM', 740, 38, '#64748B', 700);
        card(820, 130, '#C95D48');
        text('SEWA 1 JAM', 885, 54, '#FFF8EE');
      } else if (mode === 'timer' || mode === 'ring' || mode === 'off') {
        header(mode === 'off' ? 'TIMER' : 'TIMER SEWA', mode === 'off' ? '#64748B' : '#C95D48');
        const t = mode === 'timer' ? '00:03' : mode === 'ring' ? '00:00' : '--:--';
        // ring around the clock face
        c.strokeStyle = mode === 'off' ? '#94A3B8' : '#C95D48';
        c.lineWidth = 26;
        c.beginPath();
        c.arc(W / 2, 470, 190, -Math.PI / 2, mode === 'timer' ? -Math.PI / 2 + 0.25 : -Math.PI / 2 + (mode === 'ring' ? 0.001 : Math.PI * 2));
        c.stroke();
        c.strokeStyle = '#E5E7EB';
        c.lineWidth = 8;
        c.beginPath();
        c.arc(W / 2, 470, 190, 0, Math.PI * 2);
        c.stroke();
        text(t, 470, 116, mode === 'off' ? '#64748B' : '#1F2937');
        text(mode === 'timer' ? 'SISA WAKTU' : mode === 'ring' ? 'WAKTU HABIS!' : 'DIMATIKAN', 720, 56, mode === 'ring' ? '#B91C1C' : '#475569');
        text('Sewa: 1 jam', 800, 36, '#64748B', 700);
        card(860, 110, mode === 'off' ? '#94A3B8' : '#1F2937');
        text(mode === 'off' ? 'MULAI LAGI' : 'STOP', 915, 50, '#FFF8EE');
      }
    }),
  );
}

/** Chunky phone, screen facing +Z. Base (bottom edge) at y 0, ~0.62 x 1.24 studs (scale up for an insert). */
export const PhoneScreen: React.FC<{ mode?: PhoneMode; frame?: number }> = ({ mode = 'timer', frame = 0 }) => {
  const tex = phoneScreenTex(mode);
  const glow = mode === 'ring' ? 0.75 + 0.35 * Math.abs(Math.sin(frame * 0.35)) : 0.7;
  return (
    <group>
      {/* (a) rounded body + (b) bezel, camera bump, side buttons + (c) speaker slot */}
      <RoundedBox position={[0, 0.62, 0]} args={[0.66, 1.24, 0.1]} radius={0.045} smoothness={3} castShadow>
        <meshStandardMaterial color="#2B3442" roughness={0.35} metalness={0.4} />
      </RoundedBox>
      <Box p={[0, 0.62, 0.052]} s={[0.6, 1.17, 0.006]} c="#0F172A" rough={0.25} />
      <mesh position={[0, 0.62, 0.058]}>
        <planeGeometry args={[0.56, 1.1]} />
        <meshStandardMaterial map={tex} emissive="#FFFFFF" emissiveMap={tex} emissiveIntensity={glow} roughness={0.35} />
      </mesh>
      <Box p={[0, 1.2, 0.06]} s={[0.14, 0.022, 0.008]} c="#334155" />
      <Box p={[0.335, 0.86, 0]} s={[0.02, 0.16, 0.05]} c="#475569" metal={0.5} />
      <Box p={[0.335, 0.64, 0]} s={[0.02, 0.1, 0.05]} c="#475569" metal={0.5} />
      <RoundedBox position={[-0.17, 1.06, -0.065]} args={[0.2, 0.2, 0.04]} radius={0.03} smoothness={2}>
        <meshStandardMaterial color="#1E293B" roughness={0.3} />
      </RoundedBox>
      <Cyl p={[-0.17, 1.06, -0.09]} r={[Math.PI / 2, 0, 0]} rt={0.05} h={0.02} c="#0B1220" metal={0.6} />
    </group>
  );
};

/** Party glass: clear tumbler with a pink drink, ice, straw and a lime slice. Base at y 0, ~0.6 studs tall. */
export const DrinkGlass: React.FC<{ fill?: number; color?: string }> = ({ fill = 1, color = '#E8798A' }) => {
  const h = 0.6;
  const dh = 0.46 * fill;
  return (
    <group>
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.16, h, 18, 1, true]} />
        <meshStandardMaterial color="#DDF3F7" transparent opacity={0.38} roughness={0.08} metalness={0.1} side={2} />
      </mesh>
      <Cyl p={[0, 0.03, 0]} rt={0.165} h={0.06} c="#CFE8EE" rough={0.1} />
      {fill > 0.02 && <Cyl p={[0, 0.06 + dh / 2, 0]} rt={0.15 + 0.03 * fill} rb={0.15} h={dh} c={color} rough={0.3} />}
      {fill > 0.3 && [[-0.05, 0.03], [0.06, -0.04]].map(([x, z], i) => (
        <Box key={i} p={[x, 0.06 + dh - 0.04, z]} r={[0.3 * i, 0.5, 0.2]} s={[0.09, 0.09, 0.09]} c="#F1FBFD" rough={0.1} />
      ))}
      <Torus p={[0, h, 0]} />
      <Cyl p={[0.07, h + 0.05, 0.02]} r={[0, 0, -0.22]} rt={0.018} h={0.55} c="#F8FAFC" />
      <Box p={[0.07 + 0.03, h + 0.29, 0.02]} r={[0, 0, -0.22]} s={[0.04, 0.12, 0.04]} c="#E05A47" />
      <mesh position={[-0.18, h - 0.02, 0.02]} rotation={[0, 0, 0.5]}>
        <cylinderGeometry args={[0.1, 0.1, 0.035, 14, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#8FCB5A" roughness={0.6} />
      </mesh>
    </group>
  );
};

const Torus: React.FC<{ p: V3 }> = ({ p }) => (
  <mesh position={p} rotation={[Math.PI / 2, 0, 0]}>
    <torusGeometry args={[0.2, 0.012, 6, 24]} />
    <meshStandardMaterial color="#E9F7FA" transparent opacity={0.6} roughness={0.1} />
  </mesh>
);

/** Crinkled chip bag, ~0.7 x 0.9 studs, standing on its bottom edge (y 0), label facing +Z. folded = squeezed flat. */
export const SnackBag: React.FC<{ folded?: boolean }> = ({ folded = false }) => {
  const label = textTex(
    [{ text: 'KERIPIK', color: '#FFF8EE', size: 92 }, { text: 'PEDAS', color: '#FACC15', size: 70 }],
    { w: 320, h: 260, bg: '#C2410C', radius: 30 },
  );
  const sy = folded ? 0.55 : 1;
  return (
    <group scale={[1, sy, folded ? 0.6 : 1]}>
      <RoundedBox position={[0, 0.45, 0]} args={[0.66, 0.78, 0.24]} radius={0.1} smoothness={3} castShadow>
        <meshStandardMaterial color="#E9A23B" roughness={0.35} metalness={0.25} />
      </RoundedBox>
      {/* crimped seals top + bottom */}
      {[0.06, 0.86].map((y) => (
        <group key={y}>
          <Box p={[0, y, 0]} s={[0.7, 0.1, 0.07]} c="#D97706" metal={0.3} rough={0.35} />
          {[-0.27, -0.15, -0.03, 0.09, 0.21].map((x) => <Box key={x} p={[x + 0.06, y, 0.04]} s={[0.025, 0.1, 0.01]} c="#B45309" />)}
        </group>
      ))}
      <Panel p={[0, 0.47, 0.125]} w={0.5} h={0.42} map={label} />
      <Ball p={[0.18, 0.62, 0.12]} rad={0.05} c="#FFF7D6" sc={[1, 1, 0.3]} />
    </group>
  );
};

/** Small handbag with flap, gold clasp and a round handle. Bottom at y 0, ~0.9 x 0.6 studs. */
export const Handbag: React.FC<{ color?: string }> = ({ color = '#7C5CA8' }) => (
  <group>
    <RoundedBox position={[0, 0.3, 0]} args={[0.9, 0.58, 0.36]} radius={0.1} smoothness={3} castShadow>
      <meshStandardMaterial color={color} roughness={0.55} />
    </RoundedBox>
    <RoundedBox position={[0, 0.48, 0.13]} args={[0.92, 0.3, 0.14]} radius={0.06} smoothness={2} rotation={[0.18, 0, 0]}>
      <meshStandardMaterial color="#5B3F86" roughness={0.5} />
    </RoundedBox>
    <Box p={[0, 0.38, 0.22]} s={[0.14, 0.1, 0.04]} c="#E9BE6B" metal={0.7} rough={0.3} />
    <mesh position={[0, 0.62, 0]}>
      <torusGeometry args={[0.28, 0.035, 8, 20, Math.PI]} />
      <meshStandardMaterial color="#3B2A57" roughness={0.6} />
    </mesh>
    <Box p={[0, 0.04, 0]} s={[0.78, 0.04, 0.3]} c="#3B2A57" />
  </group>
);

/** Bunting banner for a wall: rope + swaying pennants + centre sign. Sign bottom at y 0, rope at y 2.75. */
export const PartyBanner: React.FC<{ text?: string; frame?: number; width?: number }> = ({ text = 'SELAMAT DATANG', frame = 0, width = 14 }) => {
  const sign = textTex([{ text, color: '#FFF8EE', size: 110 }], { w: 1024, h: 220, bg: '#C95D48', border: '#E9BE6B', borderWidth: 20, radius: 40 });
  const cols = ['#E9BE6B', '#2E7D87', '#E05A47', '#FFF8EE', '#7C5CA8'];
  const n = 16;
  return (
    <group position={[0, 2.75, 0]}>
      <Cyl p={[0, 0, 0]} r={[0, 0, Math.PI / 2]} rt={0.04} h={width} c="#7C4A1E" />
      {Array.from({ length: n }, (_, i) => {
        const x = -width / 2 + (i + 0.5) * (width / n);
        const sag = -0.35 * (1 - ((2 * x) / width) ** 2);
        const sway = Math.sin(frame * 0.07 + i * 0.9) * 0.12; // living set: pennants sway
        return (
          <mesh key={i} position={[x, sag - 0.42, 0.06]} rotation={[sway, 0, Math.PI]}>
            <coneGeometry args={[0.36, 0.8, 3, 1]} />
            <meshStandardMaterial color={cols[i % cols.length]} roughness={0.8} />
          </mesh>
        );
      })}
      <RoundedBox position={[0, -2.0, 0.05]} args={[6.6, 1.5, 0.12]} radius={0.08} smoothness={2}>
        <meshStandardMaterial color="#9A3F31" roughness={0.7} />
      </RoundedBox>
      <Panel p={[0, -2.0, 0.13]} w={6.3} h={1.32} map={sign} />
    </group>
  );
};

/** Bunch of party balloons on strings tied to a little weight, bobbing gently. Weight at y 0. */
export const PartyBalloons: React.FC<{ frame?: number; colors?: string[] }> = ({ frame = 0, colors = ['#E05A47', '#E9BE6B', '#2E7D87', '#F2A7B8', '#7C5CA8'] }) => {
  const spots: V3[] = [[0, 6.2, 0], [-0.75, 5.7, 0.3], [0.8, 5.8, -0.2], [-0.3, 6.9, -0.4], [0.5, 6.7, 0.4]];
  return (
    <group>
      <RoundedBox position={[0, 0.2, 0]} args={[0.5, 0.4, 0.5]} radius={0.08} smoothness={2} castShadow>
        <meshStandardMaterial color="#C95D48" roughness={0.6} />
      </RoundedBox>
      <Box p={[0, 0.42, 0]} s={[0.54, 0.05, 0.08]} c="#E9BE6B" />
      {spots.map(([x, y, z], i) => {
        const bob = Math.sin(frame * 0.05 + i * 1.3) * 0.15;
        const sx = x + Math.sin(frame * 0.04 + i) * 0.1;
        const top: V3 = [sx, y + bob - 0.75, z];
        const len = Math.hypot(top[0], top[1] - 0.45, top[2]);
        return (
          <group key={i}>
            <mesh position={[top[0] / 2, (top[1] + 0.45) / 2, top[2] / 2]} rotation={[Math.atan2(top[2], top[1] - 0.45), 0, -Math.atan2(top[0], top[1] - 0.45)]}>
              <cylinderGeometry args={[0.015, 0.015, len, 4]} />
              <meshStandardMaterial color="#F8FAFC" />
            </mesh>
            <Ball p={[sx, y + bob, z]} rad={0.72} sc={[1, 1.18, 1]} c={colors[i % colors.length]} rough={0.25} shadow />
            <Ball p={[sx - 0.22, y + bob + 0.3, z + 0.55]} rad={0.12} c="#FFFFFF" rough={0.2} />
            <mesh position={[sx, y + bob - 0.86, z]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.1, 0.16, 8]} />
              <meshStandardMaterial color={colors[i % colors.length]} roughness={0.3} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/** Drinks table: wooden table (top 2.7) with a striped cloth, punch bowl, glasses and a snack bowl. Base at y 0. */
export const DrinksTable: React.FC = () => {
  const wood = plankTex('#9C6B3F', 2, 1);
  const cloth = stripeTex('#FFF8EE', '#E9BE6B', 10);
  return (
    <group>
      {/* (a) table */}
      {[[-1.9, -0.75], [1.9, -0.75], [-1.9, 0.75], [1.9, 0.75]].map(([x, z]) => (
        <Box key={`${x}${z}`} p={[x, 1.25, z]} s={[0.26, 2.5, 0.26]} map={wood} shadow />
      ))}
      <RoundedBox position={[0, 2.6, 0]} args={[4.4, 0.2, 2.0]} radius={0.05} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial map={wood} roughness={0.8} />
      </RoundedBox>
      {/* (b) cloth on top + front drape */}
      <Box p={[0, 2.72, 0]} s={[4.5, 0.04, 2.1]} map={cloth} rough={0.9} />
      <Box p={[0, 2.32, 1.07]} s={[4.5, 0.8, 0.04]} map={cloth} rough={0.9} />
      {/* (c) punch bowl, glasses, snack bowl */}
      <mesh position={[-0.9, 3.05, -0.2]} castShadow>
        <sphereGeometry args={[0.62, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial color="#DDF3F7" transparent opacity={0.5} roughness={0.08} side={2} />
      </mesh>
      <Cyl p={[-0.9, 2.86, -0.2]} rt={0.5} h={0.22} c="#E8798A" rough={0.3} />
      <Cyl p={[-0.9, 2.79, -0.2]} rt={0.25} h={0.1} c="#CFE8EE" />
      {[[0.3, 0.45], [0.75, 0.2], [1.2, 0.5], [0.6, -0.45]].map(([x, z], i) => (
        <group key={i} position={[x, 2.74, z]}>
          <DrinkGlass fill={1} color={i % 2 ? '#F2B35E' : '#E8798A'} />
        </group>
      ))}
      <mesh position={[1.55, 2.9, -0.35]} castShadow>
        <sphereGeometry args={[0.42, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial color="#2E7D87" roughness={0.5} side={2} />
      </mesh>
      {[[1.45, -0.3], [1.65, -0.42], [1.55, -0.2]].map(([x, z], i) => <Ball key={i} p={[x, 2.88, z]} rad={0.12} c="#E9A23B" />)}
    </group>
  );
};
