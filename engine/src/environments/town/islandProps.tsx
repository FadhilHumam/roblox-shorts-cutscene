// "pulau cewek" props: two-part rule board with a covering leaf, fruit baskets (3 sizes), pillow, blanket,
// 30-day tally board, big cake, flower arch / flower piles, big leaf. R6 scale, base at y 0, front +Z.
import React from 'react';
import { RoundedBox } from '@react-three/drei';
import { Ball, Box, cached, canvasTex, Cyl, Panel, plankTex, stripeTex, textTex, V3 } from '../kit';

const wrap = (c: CanvasRenderingContext2D, lines: string[], x: number, y: number, size: number, color: string) => {
  c.fillStyle = color;
  c.font = `900 ${size}px "Segoe UI", Arial, sans-serif`;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  lines.forEach((l, i) => c.fillText(l, x, y + i * size * 1.22));
};

const boardTex = (part: 'top' | 'bottom') =>
  cached(`rule-board:${part}`, () =>
    canvasTex(1024, 400, (c) => {
      c.fillStyle = '#FFF4DC';
      c.fillRect(0, 0, 1024, 400);
      c.strokeStyle = '#8A5A2B';
      c.lineWidth = 16;
      c.strokeRect(8, 8, 1008, 384);
      if (part === 'top') {
        // pictogram: two hands holding + a ring
        c.fillStyle = '#E9A87C';
        c.beginPath();
        c.roundRect(60, 160, 120, 70, 30);
        c.roundRect(150, 170, 120, 70, 30);
        c.fill();
        c.strokeStyle = '#B07A55';
        c.lineWidth = 6;
        c.stroke();
        c.strokeStyle = '#E9B940';
        c.lineWidth = 16;
        c.beginPath();
        c.arc(165, 95, 42, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = '#8FD8F0';
        c.beginPath();
        c.moveTo(165, 30);
        c.lineTo(190, 55);
        c.lineTo(165, 70);
        c.lineTo(140, 55);
        c.fill();
        c.fillStyle = '#E05A47';
        c.font = '900 46px "Segoe UI", Arial';
        c.textAlign = 'center';
        c.fillText('ATURAN 1', 165, 320);
        wrap(c, ['Siapa yang menangkap', 'pendatang boleh', 'menikahinya.'], 310, 110, 58, '#3B2A1A');
      } else {
        c.fillStyle = '#E05A47';
        c.font = '900 46px "Segoe UI", Arial';
        c.textAlign = 'center';
        c.fillText('ATURAN 2', 165, 70);
        c.font = '900 120px "Segoe UI", Arial';
        c.fillStyle = '#2E7D87';
        c.fillText('30', 165, 210);
        c.font = '900 40px "Segoe UI", Arial';
        c.fillText('HARI', 165, 290);
        wrap(c, ['Jika selama 30 hari tidak ada', 'yang menangkapnya, pendatang', 'menikahi SEMUA peserta.'], 300, 105, 46, '#3B2A1A');
      }
    }),
  );

/** Monstera-style leaf (flat, facing +Z), stem at the local origin pointing -X, blade spreading to +X. */
export const BigLeaf: React.FC<{ w?: number; h?: number }> = ({ w = 6.8, h = 3.0 }) => (
  <group>
    <mesh position={[w / 2, 0, 0]} scale={[w / 2, h / 2, 1]} castShadow>
      <circleGeometry args={[1, 28]} />
      <meshStandardMaterial color="#3F9A4A" roughness={0.75} side={2} />
    </mesh>
    {/* midrib + side veins (0.02 in front) */}
    <Box p={[w / 2, 0, 0.02]} s={[w * 0.95, 0.07, 0.02]} c="#2E7A3A" />
    {[-0.3, -0.1, 0.1, 0.3].map((u) => (
      <group key={u} position={[w / 2 + u * w, 0, 0.02]}>
        <Box p={[0, h * 0.2, 0]} r={[0, 0, 0.7]} s={[0.05, h * 0.42, 0.02]} c="#2E7A3A" />
        <Box p={[0, -h * 0.2, 0]} r={[0, 0, -0.7]} s={[0.05, h * 0.42, 0.02]} c="#2E7A3A" />
      </group>
    ))}
    {/* lighter rim highlight */}
    <mesh position={[w / 2, 0, -0.01]} scale={[w / 2 + 0.08, h / 2 + 0.08, 1]}>
      <circleGeometry args={[1, 28]} />
      <meshStandardMaterial color="#2C7A38" roughness={0.8} side={2} />
    </mesh>
  </group>
);

/** Two-part rule board on two posts. label: 'covered' | 'open' | 'peel:A:B' (leaf swings away over story frames A..B)
 *  | 'cover:A:B' (leaf swings back). Top panel y 4.9..7.5, bottom panel y 2.2..4.6. */
export const RuleBoard: React.FC<{ label?: string; frame: number }> = ({ label = 'covered', frame }) => {
  const wood = plankTex('#8A5A2B', 1, 3);
  const m = /^(peel|cover):(\d+):(\d+)$/.exec(label);
  let open = label === 'open' ? 1 : 0;
  if (m) {
    const u = Math.min(1, Math.max(0, (frame - +m[2]) / Math.max(1, +m[3] - +m[2])));
    const e = u * u * (3 - 2 * u);
    open = m[1] === 'peel' ? e : 1 - e;
  }
  const header = textTex([{ text: 'ATURAN PULAU', color: '#FFF4DC', size: 120 }], { w: 1024, h: 200, bg: '#2E7D87', radius: 30 });
  return (
    <group>
      {/* posts + footing stones */}
      {[-3.6, 3.6].map((x) => (
        <group key={x}>
          <Box p={[x, 4.25, 0]} s={[0.5, 8.5, 0.5]} map={wood} shadow />
          <Ball p={[x, 0.2, 0]} rad={0.55} sc={[1, 0.5, 1]} c="#8C8072" />
        </group>
      ))}
      <RoundedBox position={[0, 8.25, 0.05]} args={[6.4, 1.2, 0.3]} radius={0.08} smoothness={2} castShadow>
        <meshStandardMaterial color="#215F67" roughness={0.7} />
      </RoundedBox>
      <Panel p={[0, 8.25, 0.21]} w={6.1} h={1.0} map={header} />
      {/* top + bottom panels (frame boards, text 0.06 in front) */}
      <Box p={[0, 6.2, 0]} s={[7.0, 2.8, 0.25]} map={wood} shadow />
      <Panel p={[0, 6.2, 0.14]} w={6.6} h={2.58} map={boardTex('top')} />
      <Box p={[0, 3.4, 0]} s={[7.0, 2.6, 0.25]} map={wood} shadow />
      <Panel p={[0, 3.4, 0.14]} w={6.6} h={2.4} map={boardTex('bottom')} />
      {/* the leaf over the bottom panel, hinged on the left post */}
      <group position={[-3.5, 3.4, 0.32]} rotation={[0, -1.75 * open, 0.05 * open]}>
        <BigLeaf w={7.0} h={2.9} />
      </group>
      {/* tie string at the hinge + flowers on the header (level c) */}
      <Cyl p={[-3.55, 3.4, 0.33]} r={[Math.PI / 2, 0, 0]} rt={0.12} h={0.12} c="#C9A35E" />
      {['#F2A7B8', '#F5B82E', '#E05A47'].map((c, i) => <Ball key={c} p={[-2.9 + i * 0.35, 8.95, 0.25]} rad={0.2} c={c} />)}
    </group>
  );
};

const FRUIT: Array<[string, number]> = [['#F28C28', 0.28], ['#D7263D', 0.25], ['#7FB069', 0.3], ['#F5D547', 0.26], ['#8E44AD', 0.2]];

/** Woven fruit basket. size: 'small' (one-hand, ~1.2 wide) | 'big' (~2 wide) | 'huge' (heaped, ~3 wide). Base y 0. */
export const FruitBasket: React.FC<{ size?: string }> = ({ size = 'small' }) => {
  const s = size === 'huge' ? 2.4 : size === 'big' ? 1.65 : 1;
  const weave = stripeTex('#C9A35E', '#A88345', 12);
  const n = size === 'huge' ? 22 : size === 'big' ? 14 : 8;
  return (
    <group scale={s}>
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.48, 0.6, 16, 1, true]} />
        <meshStandardMaterial map={weave} roughness={0.9} side={2} />
      </mesh>
      <Cyl p={[0, 0.03, 0]} rt={0.48} h={0.06} c="#8A6A3A" />
      <mesh position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.62, 0.05, 6, 20]} />
        <meshStandardMaterial color="#8A6A3A" roughness={0.9} />
      </mesh>
      {Array.from({ length: n }, (_, i) => {
        const a = i * 2.4;
        const r = 0.15 + (i % 3) * 0.14;
        const [c, rad] = FRUIT[i % FRUIT.length];
        return <Ball key={i} p={[Math.cos(a) * r, 0.62 + (i % 4) * 0.08 + (i > 10 ? 0.18 : 0), Math.sin(a) * r]} rad={rad} c={c} rough={0.5} shadow />;
      })}
      {/* banana bunch + leaf garnish */}
      <mesh position={[0.2, 0.86, -0.1]} rotation={[0.2, 0.4, 1.2]}>
        <capsuleGeometry args={[0.08, 0.5, 4, 8]} />
        <meshStandardMaterial color="#F5D547" roughness={0.6} />
      </mesh>
      <mesh position={[-0.35, 0.72, 0.25]} rotation={[-0.5, 0.3, 0.3]} scale={[0.45, 0.2, 1]}>
        <circleGeometry args={[0.5, 10]} />
        <meshStandardMaterial color="#3F9A4A" side={2} />
      </mesh>
      {size === 'small' && (
        <mesh position={[0, 0.6, 0]}>
          <torusGeometry args={[0.55, 0.05, 6, 16, Math.PI]} />
          <meshStandardMaterial color="#8A6A3A" roughness={0.9} />
        </mesh>
      )}
    </group>
  );
};

/** Plump pillow (~1.8 x 0.5 x 1.1), floral pillowcase. */
export const Pillow: React.FC = () => (
  <group>
    <RoundedBox position={[0, 0.28, 0]} args={[1.9, 0.5, 1.15]} radius={0.22} smoothness={4} castShadow>
      <meshStandardMaterial map={stripeTex('#FFF8EE', '#F2A7B8', 8)} roughness={0.85} />
    </RoundedBox>
    <Box p={[0, 0.28, 0.58]} s={[1.6, 0.06, 0.04]} c="#E05A47" />
  </group>
);

const plaid = () =>
  cached('blanket-plaid', () =>
    canvasTex(256, 256, (c) => {
      c.fillStyle = '#2E7D87';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = 'rgba(245,184,46,0.55)';
      for (let i = 0; i < 256; i += 64) {
        c.fillRect(i + 20, 0, 18, 256);
        c.fillRect(0, i + 20, 256, 18);
      }
      c.fillStyle = 'rgba(255,248,238,0.5)';
      for (let i = 0; i < 256; i += 64) {
        c.fillRect(i + 48, 0, 5, 256);
        c.fillRect(0, i + 48, 256, 5);
      }
    }),
  );

/** Folded blanket stack (~2.4 x 0.45 x 1.6). */
export const Blanket: React.FC = () => (
  <group>
    {[0, 1, 2].map((k) => (
      <RoundedBox key={k} position={[0, 0.08 + k * 0.15, 0]} args={[2.4 - k * 0.04, 0.15, 1.6 - k * 0.04]} radius={0.06} smoothness={2} castShadow>
        <meshStandardMaterial map={plaid()} roughness={0.9} />
      </RoundedBox>
    ))}
    <Box p={[0, 0.25, 0.81]} s={[2.3, 0.3, 0.04]} c="#F5B82E" />
  </group>
);

/** Blanket held up by one corner (hangs from the hand, unfolded). Top edge at y 0. */
export const BlanketHeld: React.FC = () => (
  <group>
    <mesh position={[0.4, -0.95, 0.05]} rotation={[0, 0, 0.08]} castShadow>
      <boxGeometry args={[1.8, 2.0, 0.06]} />
      <meshStandardMaterial map={plaid()} roughness={0.9} side={2} />
    </mesh>
    <Box p={[0.4, -1.98, 0.05]} r={[0, 0, 0.08]} s={[1.8, 0.1, 0.08]} c="#F5B82E" />
  </group>
);

/** Stake board with tally marks. label = number of days (1..30). ~2.4 wide, top at ~4.4. */
export const TallyBoard: React.FC<{ count?: number }> = ({ count = 5 }) => {
  const map = cached(`tally:${count}`, () =>
    canvasTex(512, 384, (c) => {
      c.fillStyle = '#C49A63';
      c.fillRect(0, 0, 512, 384);
      c.strokeStyle = 'rgba(90,60,30,0.35)';
      c.lineWidth = 3;
      for (let y = 30; y < 384; y += 48) {
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(170, y + 8, 340, y - 8, 512, y + 4);
        c.stroke();
      }
      c.strokeStyle = '#3B2A1A';
      c.lineWidth = 9;
      c.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const g = Math.floor(i / 5);
        const k = i % 5;
        const gx = 30 + (g % 3) * 160;
        const gy = 40 + Math.floor(g / 3) * 160;
        c.beginPath();
        if (k < 4) {
          c.moveTo(gx + k * 30, gy);
          c.lineTo(gx + k * 30 + 4, gy + 110);
        } else {
          c.moveTo(gx - 12, gy + 95);
          c.lineTo(gx + 115, gy + 15);
        }
        c.stroke();
      }
      c.fillStyle = '#E05A47';
      c.font = '900 64px "Segoe UI", Arial';
      c.textAlign = 'right';
      c.fillText(`HARI ${count}`, 496, 368);
    }),
  );
  return (
    <group>
      <Box p={[0, 1.6, -0.05]} s={[0.3, 3.2, 0.3]} c="#6F4E33" shadow />
      <RoundedBox position={[0, 3.3, 0.1]} args={[2.6, 1.95, 0.18]} radius={0.06} smoothness={2} castShadow>
        <meshStandardMaterial color="#9C6B3F" roughness={0.85} />
      </RoundedBox>
      <Panel p={[0, 3.3, 0.2]} w={2.4} h={1.8} map={map} />
    </group>
  );
};

/** Three-tier island cake on a wooden stand (~2.6 wide, ~4.6 tall incl. stand). */
export const BigCake: React.FC = () => {
  const tiers: Array<[number, number, string]> = [[1.25, 1.0, '#FFF1E6'], [0.95, 0.85, '#F2A7B8'], [0.65, 0.75, '#FFF1E6']];
  let y = 1.3;
  return (
    <group>
      <Cyl p={[0, 0.6, 0]} rt={0.25} rb={0.5} h={1.2} c="#9C6B3F" shadow />
      <Cyl p={[0, 1.25, 0]} rt={1.5} h={0.1} c="#E9D7B4" shadow />
      {tiers.map(([r, h, col], i) => {
        const cy = y + h / 2;
        y += h;
        return (
          <group key={i}>
            <Cyl p={[0, cy, 0]} rt={r} h={h} c={col} rough={0.6} shadow seg={24} />
            {/* frosting drips + flower ring (level b/c) */}
            {Array.from({ length: 10 }, (_, k) => (
              <Ball key={k} p={[Math.cos(k * 0.628) * r, cy + h / 2 - 0.08, Math.sin(k * 0.628) * r]} rad={0.12} c="#FFFFFF" />
            ))}
            {Array.from({ length: 6 }, (_, k) => (
              <Ball key={`f${k}`} p={[Math.cos(k * 1.05 + i) * (r + 0.02), cy - h * 0.15, Math.sin(k * 1.05 + i) * (r + 0.02)]} rad={0.11} c={['#E05A47', '#F5B82E', '#7C5CA8'][k % 3]} />
            ))}
          </group>
        );
      })}
      {/* topper: hibiscus + two little hearts */}
      <Ball p={[0, y + 0.18, 0]} rad={0.24} c="#E05A47" />
      <Ball p={[0, y + 0.3, 0]} rad={0.09} c="#F5B82E" />
    </group>
  );
};

/** Bamboo flower arch (~8 wide, ~8.6 tall) for the day-30 celebration. */
export const FlowerArch: React.FC<{ frame: number }> = ({ frame }) => {
  const cols = ['#F2A7B8', '#F5B82E', '#E05A47', '#FFF8EE', '#B9A3DE'];
  return (
    <group>
      {[-4, 4].map((x) => (
        <group key={x}>
          <Cyl p={[x, 3.6, 0]} rt={0.2} h={7.2} c="#B8A05A" shadow />
          {[1.5, 3.0, 4.5, 6.0].map((y) => <Cyl key={y} p={[x, y, 0]} rt={0.24} h={0.12} c="#8A7A40" />)}
        </group>
      ))}
      {Array.from({ length: 26 }, (_, i) => {
        const a = Math.PI * (i / 25);
        const sway = Math.sin(frame * 0.06 + i) * 0.03;
        return (
          <Ball key={i} p={[-Math.cos(a) * 4, 7.0 + Math.sin(a) * 1.6 + sway, 0.1 * ((i % 3) - 1)]} rad={0.36} c={cols[i % cols.length]} rough={0.6} shadow />
        );
      })}
      {Array.from({ length: 10 }, (_, i) => (
        <Ball key={`l${i}`} p={[(i % 2 ? 4 : -4) + 0.2, 1 + (i >> 1) * 1.2, 0.2]} rad={0.3} c={cols[(i + 2) % cols.length]} />
      ))}
    </group>
  );
};

/** Loose pile of flowers on the ground (~2 wide). */
export const FlowerPile: React.FC = () => {
  const cols = ['#F2A7B8', '#F5B82E', '#E05A47', '#FFF8EE', '#B9A3DE'];
  return (
    <group>
      {Array.from({ length: 14 }, (_, i) => {
        const a = i * 2.3;
        const r = 0.2 + (i % 4) * 0.25;
        const p: V3 = [Math.cos(a) * r, 0.18 + (i % 3) * 0.05, Math.sin(a) * r];
        return (
          <group key={i} position={p}>
            <Ball rad={0.2} sc={[1, 0.6, 1]} c={cols[i % 5]} />
            <Ball p={[0, 0.08, 0]} rad={0.07} c="#F5B82E" />
          </group>
        );
      })}
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[Math.cos(k * 2) * 0.7, 0.05, Math.sin(k * 2) * 0.7]} rotation={[-Math.PI / 2, 0, k]} scale={[0.6, 0.25, 1]}>
          <circleGeometry args={[0.6, 10]} />
          <meshStandardMaterial color="#3F9A4A" side={2} />
        </mesh>
      ))}
    </group>
  );
};

/** Parchment sketch of the lost pendant (held up like a photo). ~1.0 x 1.3, facing +Z, bottom edge at y 0. */
export const SketchPaper: React.FC = () => {
  const map = cached('sketch-pendant', () =>
    canvasTex(320, 420, (c) => {
      c.fillStyle = '#EAD9B0';
      c.fillRect(0, 0, 320, 420);
      c.strokeStyle = 'rgba(120,90,50,0.35)';
      c.lineWidth = 10;
      c.strokeRect(5, 5, 310, 410);
      c.strokeStyle = '#4A3A2A';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(60, 40);
      c.quadraticCurveTo(160, 150, 260, 40);
      c.stroke();
      c.beginPath();
      c.ellipse(160, 230, 70, 90, 0, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.ellipse(160, 230, 30, 40, 0, 0, Math.PI * 2);
      c.stroke();
      c.font = 'italic 700 30px Georgia, serif';
      c.fillStyle = '#4A3A2A';
      c.textAlign = 'center';
      c.fillText('liontin ibu', 160, 385);
    }),
  );
  return (
    <group>
      <Box p={[0, 0.65, 0]} s={[1.0, 1.3, 0.03]} c="#D9C59A" />
      <Panel p={[0, 0.65, 0.02]} w={0.98} h={1.28} map={map} />
    </group>
  );
};
