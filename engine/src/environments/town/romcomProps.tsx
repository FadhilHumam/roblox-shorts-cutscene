/** Props for the "utang sepuluh tahun" romcom: long receipt, rolled receipt, empty wallet, two coins,
 *  folded paper flower and a wooden park bench. Built from the code kit (simple / flat paper shapes). */
import React, { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { Ball, Box, cached, canvasTex, Cyl, Panel, plankTex, stripeTex, textTex, tileTex, V3 } from '../kit';

const PAPER = '#FBF7EC';

function receiptTex(part: 'top' | 'trail') {
  return cached(`receipt:${part}:v1`, () =>
    canvasTex(256, 1024, (ctx) => {
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, 256, 1024);
      // faint thermal-paper grain
      for (let i = 0; i < 400; i++) {
        ctx.fillStyle = `rgba(120,110,90,${0.04 + ((i * 37) % 10) / 300})`;
        ctx.fillRect((i * 53) % 256, (i * 97) % 1024, 2, 2);
      }
      ctx.fillStyle = '#1F2937';
      ctx.textAlign = 'center';
      let y = 70;
      if (part === 'top') {
        ctx.font = '900 40px "Segoe UI", sans-serif';
        ctx.fillText('KUITANSI', 128, y);
        y += 46;
        ctx.font = '700 22px "Segoe UI", sans-serif';
        ctx.fillText('UTANG MASA KECIL', 128, y);
        y += 30;
        ctx.fillText('No. 001 / 10 TH', 128, y);
        y += 20;
      }
      const rows = part === 'top'
        ? ['1x ES KRIM', 'Rp ???', 'BUNGA / THN', '10 TAHUN', 'TELAT BAYAR', '!!!']
        : ['BUNGA TH 1', 'BUNGA TH 2', 'BUNGA TH 3', 'BUNGA TH 4', 'BUNGA TH 5', 'BUNGA TH 6', 'BUNGA TH 7', 'TOTAL: ???'];
      ctx.font = '700 24px "Courier New", monospace';
      for (const r of rows) {
        ctx.strokeStyle = 'rgba(31,41,55,0.45)';
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(18, y + 16);
        ctx.lineTo(238, y + 16);
        ctx.stroke();
        ctx.setLineDash([]);
        y += 56;
        ctx.fillStyle = r.startsWith('TOTAL') || r === '!!!' ? '#B91C1C' : '#1F2937';
        ctx.fillText(r, 128, y);
        y += 40;
      }
      // red stamp
      ctx.save();
      ctx.translate(128, part === 'top' ? 900 : 940);
      ctx.rotate(-0.18);
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 6;
      ctx.strokeRect(-90, -34, 180, 64);
      ctx.fillStyle = '#DC2626';
      ctx.font = '900 36px "Segoe UI", sans-serif';
      ctx.fillText(part === 'top' ? 'BELUM' : 'LUNAS?', 0, 12);
      ctx.restore();
      // zig-zag torn edges
      ctx.fillStyle = '#E8E1CF';
      for (let x = 0; x < 256; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 8, 10);
        ctx.lineTo(x + 16, 0);
        ctx.fill();
      }
    })
  );
}

/** Long receipt strip hanging from its top point (spec.position, y = hand height) down to the ground and trailing
 *  along +Z. `unroll` 0..1 grows it from the top. */
export const ReceiptScroll: React.FC<{ hang: number; trail?: number; unroll?: number }> = ({ hang, trail = 2.4, unroll = 1 }) => {
  const topTex = useMemo(() => receiptTex('top'), []);
  const trailTex = useMemo(() => receiptTex('trail'), []);
  const W = 1.05;
  const T = 0.05;
  const total = hang + trail;
  const shown = Math.max(0.05, unroll * total);
  const vert = Math.min(shown, hang - 0.15);
  const flat = Math.max(0, shown - hang);
  const rollR = 0.16 + 0.22 * (1 - unroll);
  return (
    <group>
      {/* (a) hanging strip: thin paper slab + printed face front and back */}
      <Box p={[0, -vert / 2, 0]} s={[W, vert, T]} c={PAPER} rough={0.85} shadow />
      <Panel p={[0, -vert / 2, T / 2 + 0.03]} w={W * 0.96} h={vert} map={topTex} />
      <Panel p={[0, -vert / 2, -T / 2 - 0.03]} r={[0, Math.PI, 0]} w={W * 0.96} h={vert} map={topTex} />
      {/* (b) top holder: little wooden roll bar in the hand */}
      <Cyl p={[0, 0.05, 0]} r={[0, 0, Math.PI / 2]} rt={0.12} h={W + 0.3} c="#B45309" rough={0.7} />
      {[-1, 1].map((s) => (
        <Ball key={s} p={[s * (W / 2 + 0.18), 0.05, 0]} rad={0.15} c="#7C2D12" />
      ))}
      {/* bend + trail on the ground toward +Z */}
      {flat > 0 && (
        <group position={[0, -hang + 0.04, 0]}>
          <Box p={[0, 0, flat / 2]} s={[W, T, flat]} c={PAPER} rough={0.85} />
          <Panel p={[0, T / 2 + 0.03, flat / 2]} r={[-Math.PI / 2, 0, 0]} w={W * 0.96} h={flat} map={trailTex} />
          <Cyl p={[0, 0.12, 0]} r={[0, 0, Math.PI / 2]} rt={0.14} h={W} c={PAPER} rough={0.85} />
        </group>
      )}
      {/* (c) the rest still rolled up at the end of the strip */}
      <group position={flat > 0 ? [0, -hang + 0.04 + rollR, flat] : [0, -vert, 0]}>
        <Cyl r={[0, 0, Math.PI / 2]} rt={rollR} h={W + 0.04} c={PAPER} rough={0.85} shadow />
        <Cyl r={[0, 0, Math.PI / 2]} rt={rollR * 0.35} h={W + 0.1} c="#D6CCB4" />
      </group>
    </group>
  );
};

/** Rolled-up receipt tube, held like a baton (axis along the arm, sticks out past the hand). */
export const ReceiptRoll: React.FC = () => {
  const tex = useMemo(() => receiptTex('top'), []);
  return (
    <group>
      <mesh castShadow>
        <cylinderGeometry args={[0.26, 0.26, 2.3, 18]} />
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
      {/* spiral end showing the paper layers */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, s * 1.16, 0]}>
          <Cyl rt={0.2} h={0.04} c="#E8E1CF" />
          <Cyl p={[0, s * 0.01, 0]} rt={0.08} h={0.05} c="#C9BFA6" />
        </group>
      ))}
      {/* red rubber band + loose paper flap */}
      <mesh position={[0, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.27, 0.035, 8, 20]} />
        <meshStandardMaterial color="#DC2626" roughness={0.5} />
      </mesh>
      <Box p={[0.2, -0.6, 0.12]} r={[0, 0.6, 0]} s={[0.04, 0.8, 0.3]} c={PAPER} />
    </group>
  );
};

/** Open, empty wallet held upside down (flaps hanging open, nothing falls out). */
export const WalletOpen: React.FC = () => {
  const leather = '#7C4A2D';
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} rotation={[0, 0, s * 0.42]}>
          <RoundedBox position={[s * 0.36, -0.32, 0]} args={[0.7, 0.62, 0.09]} radius={0.04} smoothness={2} castShadow>
            <meshStandardMaterial color={leather} roughness={0.62} />
          </RoundedBox>
          {/* inner card pockets (lighter leather) + stitching */}
          <Box p={[s * 0.36, -0.42, 0.06]} s={[0.56, 0.18, 0.03]} c="#A86B45" />
          <Box p={[s * 0.36, -0.22, 0.06]} s={[0.56, 0.12, 0.03]} c="#A86B45" />
          <Box p={[s * 0.36, -0.03, 0.055]} s={[0.6, 0.02, 0.02]} c="#E7C9A0" />
        </group>
      ))}
      {/* spine + little brass snap */}
      <Cyl p={[0, 0, 0]} rt={0.06} h={0.66} r={[Math.PI / 2, 0, 0]} c="#5B341F" />
      <Ball p={[0, 0.02, 0.1]} rad={0.06} c="#D4A017" />
    </group>
  );
};

const Coin: React.FC<{ p: V3; r?: V3 }> = ({ p, r }) => (
  <group position={p} rotation={r}>
    <Cyl rt={0.2} h={0.05} c="#D4A72C" metal={0.65} rough={0.3} seg={22} />
    <mesh position={[0, 0.028, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.17, 0.02, 6, 22]} />
      <meshStandardMaterial color="#A16207" metalness={0.6} roughness={0.35} />
    </mesh>
    <Box p={[0, 0.03, 0]} s={[0.08, 0.02, 0.14]} c="#A16207" metal={0.6} />
  </group>
);

/** Two coins on the palm. */
export const CoinsTwo: React.FC = () => (
  <group>
    <Coin p={[-0.12, 0, 0]} r={[0.1, 0, 0.05]} />
    <Coin p={[0.14, 0.05, 0.06]} r={[-0.15, 0.4, -0.12]} />
  </group>
);

/** Folded paper flower: stem up +Y, faceted paper petals. */
export const PaperFlower: React.FC = () => {
  const petals = [0, 1, 2, 3, 4, 5];
  return (
    <group>
      {/* stem wrapped in green paper + leaf */}
      <Cyl p={[0, 0.7, 0]} rt={0.05} h={1.4} c="#4D7C0F" rough={0.85} seg={6} />
      <mesh position={[0.16, 0.6, 0]} rotation={[0, 0, -0.9]} scale={[1, 1, 0.25]}>
        <octahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color="#65A30D" roughness={0.85} flatShading />
      </mesh>
      {/* petals: folded paper diamonds around the centre */}
      <group position={[0, 1.5, 0]}>
        {petals.map((i) => (
          <group key={i} rotation={[0, (i / petals.length) * Math.PI * 2, 0]}>
            <mesh position={[0.22, 0.04, 0]} rotation={[0, 0, 0.55]} scale={[1.2, 0.55, 0.7]}>
              <octahedronGeometry args={[0.22, 0]} />
              <meshStandardMaterial color={i % 2 ? '#F472B6' : '#EC4899'} roughness={0.8} flatShading />
            </mesh>
          </group>
        ))}
        {petals.slice(0, 4).map((i) => (
          <group key={`in${i}`} rotation={[0, (i / 4) * Math.PI * 2 + 0.4, 0]}>
            <mesh position={[0.1, 0.16, 0]} rotation={[0, 0, 0.9]} scale={[1, 0.5, 0.6]}>
              <octahedronGeometry args={[0.16, 0]} />
              <meshStandardMaterial color="#FBCFE8" roughness={0.8} flatShading />
            </mesh>
          </group>
        ))}
        <Ball p={[0, 0.2, 0]} rad={0.08} c="#FACC15" />
      </group>
    </group>
  );
};

/** Wooden park bench facing +Z, seat top at y = 1.62. */
export const ParkBench: React.FC = () => {
  const wood = useMemo(() => plankTex('#B7793F', 1, 1), []);
  const plaque = useMemo(
    () => textTex([{ text: 'TAMAN KOTA', color: '#FEF3C7', size: 70 }], { w: 512, h: 120, bg: '#1F3B2D', border: '#D4A017', borderWidth: 10 }),
    []
  );
  const iron = '#24303A';
  return (
    <group>
      {/* (a) seat slats + back slats */}
      {[-0.42, 0, 0.42].map((z) => (
        <RoundedBox key={z} position={[0, 1.52, z]} args={[5.2, 0.18, 0.36]} radius={0.05} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial map={wood} roughness={0.8} />
        </RoundedBox>
      ))}
      {[2.25, 2.85].map((y) => (
        <RoundedBox key={y} position={[0, y, -0.78]} rotation={[-0.14, 0, 0]} args={[5.2, 0.4, 0.14]} radius={0.05} smoothness={2} castShadow>
          <meshStandardMaterial map={wood} roughness={0.8} />
        </RoundedBox>
      ))}
      {/* (b) cast-iron side frames: leg, back post, armrest */}
      {[-2.3, 2.3].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <RoundedBox position={[0, 0.72, 0.38]} args={[0.18, 1.44, 0.2]} radius={0.05} smoothness={2} castShadow>
            <meshStandardMaterial color={iron} metalness={0.5} roughness={0.45} />
          </RoundedBox>
          <RoundedBox position={[0, 1.55, -0.62]} rotation={[-0.14, 0, 0]} args={[0.18, 3.1, 0.2]} radius={0.05} smoothness={2} castShadow>
            <meshStandardMaterial color={iron} metalness={0.5} roughness={0.45} />
          </RoundedBox>
          <RoundedBox position={[0, 1.42, -0.1]} args={[0.18, 0.16, 1.2]} radius={0.05} smoothness={2}>
            <meshStandardMaterial color={iron} metalness={0.5} roughness={0.45} />
          </RoundedBox>
          <RoundedBox position={[0, 2.18, 0.0]} args={[0.26, 0.14, 1.1]} radius={0.06} smoothness={2} castShadow>
            <meshStandardMaterial color={iron} metalness={0.5} roughness={0.45} />
          </RoundedBox>
          <Cyl p={[0, 1.8, 0.42]} rt={0.07} h={0.75} c={iron} metal={0.5} />
          {/* (c) feet pads + scroll knob */}
          <Box p={[0, 0.06, 0.38]} s={[0.36, 0.12, 0.42]} c="#11181F" metal={0.4} />
          <Box p={[0, 0.06, -0.68]} s={[0.36, 0.12, 0.42]} c="#11181F" metal={0.4} />
          <Ball p={[0, 2.2, 0.56]} rad={0.13} c={iron} />
        </group>
      ))}
      {/* (c) brass bolts on the slats + name plaque on the back */}
      {[-2.0, 2.0].flatMap((x) => [-0.42, 0, 0.42].map((z) => <Ball key={`${x}${z}`} p={[x, 1.62, z]} rad={0.05} c="#C9A227" />))}
      <Panel p={[0, 2.55, -0.62]} r={[-0.14, 0, 0]} w={1.6} h={0.38} map={plaque} />
    </group>
  );
};

// ---------- "cowok dilarang pindah" props ----------

/** Village bus stop (halte): wooden roof, posts, bench, back panel with the stop sign. Front = +Z. */
export const HalteDesa: React.FC = () => {
  const wood = useMemo(() => plankTex('#9A6B3F', 2, 1), []);
  const roof = useMemo(() => plankTex('#B4532A', 3, 1), []);
  const sign = useMemo(
    () => textTex([{ text: 'HALTE', color: '#FEF3C7', size: 90 }, { text: 'DESA SUKAMAJU', color: '#FDE68A', size: 54 }],
      { w: 512, h: 256, bg: '#1E5631', border: '#F5DEB3', borderWidth: 12 }),
    []
  );
  const post = '#5B3A22';
  return (
    <group>
      {/* (a) roof slab + 4 posts + back wall */}
      <RoundedBox position={[0, 5.0, 0]} rotation={[0.08, 0, 0]} args={[7.2, 0.35, 3.4]} radius={0.08} smoothness={2} castShadow>
        <meshStandardMaterial map={roof} roughness={0.8} />
      </RoundedBox>
      {[-3.2, 3.2].flatMap((x) => [-1.2, 1.2].map((z) => (
        <RoundedBox key={`${x}${z}`} position={[x, 2.45, z]} args={[0.32, 4.9, 0.32]} radius={0.06} smoothness={2} castShadow>
          <meshStandardMaterial color={post} roughness={0.8} />
        </RoundedBox>
      )))}
      <Box p={[0, 2.2, -1.3]} s={[6.1, 3.6, 0.16]} map={wood} rough={0.8} />
      {/* (b) bench, roof trim, sign on a post */}
      <RoundedBox position={[0, 1.45, -0.7]} args={[5.2, 0.2, 0.9]} radius={0.05} smoothness={2} castShadow>
        <meshStandardMaterial map={wood} roughness={0.8} />
      </RoundedBox>
      {[-2.2, 2.2].map((x) => <Box key={x} p={[x, 0.72, -0.7]} s={[0.22, 1.44, 0.7]} c={post} />)}
      <Box p={[0, 4.78, 1.72]} s={[7.3, 0.22, 0.12]} c="#7C2D12" />
      <Cyl p={[4.3, 2.8, 1.0]} rt={0.09} h={5.6} c="#64748B" metal={0.5} />
      <Panel p={[4.3, 5.1, 1.1]} w={1.8} h={0.9} map={sign} />
      {/* (c) timetable poster on the back wall + bolts on the posts */}
      <Panel p={[-1.8, 2.7, -1.2]} w={1.3} h={1.6} map={useMemo(() => textTex(
        [{ text: 'JADWAL', color: '#0F172A', size: 60 }, { text: '06.30', color: '#B91C1C', size: 70 }, { text: '07.15', color: '#B91C1C', size: 70 }],
        { w: 256, h: 320, bg: '#FEF9C3', border: '#A16207', borderWidth: 10 }), [])} />
      {[-3.2, 3.2].map((x) => <Ball key={x} p={[x, 4.6, 1.38]} rad={0.07} c="#C9A227" />)}
    </group>
  );
};

/** Big rolling suitcase (koper): body, straps, corner guards, telescopic handle, wheels. Front = +Z, handle top y 3.6. */
export const Suitcase: React.FC<{ color?: string }> = ({ color = '#2F7F86' }) => (
  <group>
    {/* (a) shell */}
    <RoundedBox position={[0, 1.55, 0]} args={[1.9, 2.6, 1.05]} radius={0.16} smoothness={3} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.45} />
    </RoundedBox>
    {/* (b) ribbed lines + two straps with buckles + zipper seam */}
    {[-0.45, 0, 0.45].map((x) => <Box key={x} p={[x, 1.55, 0.54]} s={[0.12, 2.3, 0.04]} c="#236268" />)}
    {[1.0, 2.1].map((y) => (
      <group key={y}>
        <Box p={[0, y, 0.56]} s={[1.95, 0.22, 0.05]} c="#3F2A1D" />
        <Box p={[0, y, 0.6]} s={[0.3, 0.3, 0.05]} c="#D4A72C" metal={0.6} />
      </group>
    ))}
    <Box p={[0, 1.55, 0]} s={[1.96, 0.05, 1.1]} c="#1C4C51" />
    {/* telescopic handle */}
    {[-0.5, 0.5].map((x) => <Cyl key={x} p={[x, 3.1, -0.38]} rt={0.05} h={1.1} c="#94A3B8" metal={0.7} />)}
    <RoundedBox position={[0, 3.62, -0.38]} args={[1.15, 0.16, 0.2]} radius={0.06} smoothness={2}>
      <meshStandardMaterial color="#1F2937" roughness={0.5} />
    </RoundedBox>
    {/* (c) wheels, corner guards, luggage tag + stickers */}
    {[-0.7, 0.7].flatMap((x) => [-0.35, 0.35].map((z) => (
      <Cyl key={`${x}${z}`} p={[x, 0.13, z]} r={[0, 0, Math.PI / 2]} rt={0.13} h={0.14} c="#111827" />
    )))}
    {[-0.86, 0.86].flatMap((x) => [0.35, 2.75].map((y) => <Box key={`${x}${y}`} p={[x, y, 0.4]} s={[0.24, 0.24, 0.3]} c="#1F2937" />))}
    <Box p={[0.6, 2.95, 0.35]} r={[0, 0, 0.3]} s={[0.3, 0.45, 0.03]} c="#FDE68A" />
    <Panel p={[-0.45, 1.6, 0.6]} r={[0, 0, -0.2]} w={0.6} h={0.4} map={useMemo(() => textTex([{ text: 'KOTA', color: '#FFFFFF', size: 80 }], { w: 256, h: 160, bg: '#DC2626', radius: 30 }), [])} />
  </group>
);

/** Protest banner on two wooden poles: "DILARANG PINDAH!". Poles at x = +-2.1, cloth y 2.8-4.6. Front = +Z. */
export const ProtestBanner: React.FC<{ text?: string }> = ({ text = 'DILARANG PINDAH!' }) => {
  const tex = useMemo(() => cached(`banner:${text}`, () => canvasTex(1024, 384, (ctx) => {
    ctx.fillStyle = '#FBF7EC';
    ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 18;
    ctx.strokeRect(14, 14, 996, 356);
    ctx.fillStyle = '#B91C1C';
    ctx.font = '900 132px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(512, 170);
    ctx.rotate(-0.025);
    ctx.fillText(text, 0, 0);
    ctx.restore();
    ctx.fillStyle = '#1F2937';
    ctx.font = '700 40px "Comic Sans MS", sans-serif';
    ctx.fillText('- WARGA KELAS 2 -', 512, 305);
    for (const [x, y] of [[90, 300], [930, 300]]) {
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.arc(x - 14, y, 16, 0, Math.PI * 2);
      ctx.arc(x + 14, y, 16, 0, Math.PI * 2);
      ctx.moveTo(x - 30, y + 6);
      ctx.lineTo(x, y + 40);
      ctx.lineTo(x + 30, y + 6);
      ctx.fill();
    }
  })), [text]);
  return (
    <group>
      {[-2.1, 2.1].map((x) => (
        <group key={x}>
          <Cyl p={[x, 2.6, 0]} rt={0.09} h={5.2} c="#8B5A2B" rough={0.8} seg={8} />
          <Ball p={[x, 5.25, 0]} rad={0.14} c="#DC2626" />
        </group>
      ))}
      {/* cloth with a slight sag: 2 halves angled, printed both sides */}
      <Box p={[0, 3.7, 0]} s={[4.1, 1.75, 0.05]} c="#FBF7EC" rough={0.9} />
      <Panel p={[0, 3.7, 0.06]} w={4.0} h={1.65} map={tex} />
      <Panel p={[0, 3.7, -0.06]} r={[0, Math.PI, 0]} w={4.0} h={1.65} map={tex} />
      <Box p={[0, 4.6, 0]} s={[4.3, 0.08, 0.08]} c="#8B5A2B" />
    </group>
  );
};

function petitionTex(side: 'cover' | 'open' | 'back') {
  return cached(`petition:${side}:v1`, () => canvasTex(512, 640, (ctx) => {
    if (side === 'cover') {
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(0, 0, 512, 640);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 12;
      ctx.strokeRect(24, 24, 464, 592);
      ctx.fillStyle = '#FEF3C7';
      ctx.textAlign = 'center';
      ctx.font = '900 70px "Segoe UI", sans-serif';
      ctx.fillText('PETISI', 256, 200);
      ctx.font = '700 40px "Segoe UI", sans-serif';
      ctx.fillText('SATU SEKOLAH', 256, 270);
      ctx.fillStyle = '#FCA5A5';
      ctx.font = '900 52px "Segoe UI", sans-serif';
      ctx.fillText('JANGAN', 256, 400);
      ctx.fillText('PINDAH!', 256, 465);
      return;
    }
    ctx.fillStyle = '#FBF7EC';
    ctx.fillRect(0, 0, 512, 640);
    if (side === 'open') {
      ctx.strokeStyle = 'rgba(100,116,139,0.35)';
      ctx.lineWidth = 2;
      for (let y = 70; y < 620; y += 44) {
        ctx.beginPath();
        ctx.moveTo(30, y);
        ctx.lineTo(482, y);
        ctx.stroke();
      }
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = 4;
      for (let i = 0; i < 26; i++) {
        const x = 40 + (i % 2) * 230 + ((i * 37) % 40);
        const y = 60 + Math.floor(i / 2) * 44;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 1; k < 7; k++) ctx.lineTo(x + k * 24, y - 14 + ((i * 13 + k * 29) % 22));
        ctx.stroke();
      }
      return;
    }
    // back cover with a pink sticky note in her handwriting
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(0, 0, 512, 640);
    ctx.save();
    ctx.translate(256, 330);
    ctx.rotate(-0.06);
    ctx.fillStyle = '#FBCFE8';
    ctx.fillRect(-200, -210, 400, 420);
    ctx.fillStyle = '#F9A8D4';
    ctx.fillRect(-200, -210, 400, 40);
    ctx.fillStyle = '#831843';
    ctx.textAlign = 'center';
    ctx.font = '700 46px "Comic Sans MS", "Segoe UI", sans-serif';
    ctx.fillText('Desa ini', 0, -100);
    ctx.fillText('sepi kalau', 0, -36);
    ctx.fillText('nggak ada', 0, 28);
    ctx.fillStyle = '#DB2777';
    ctx.font = '900 54px "Comic Sans MS", "Segoe UI", sans-serif';
    ctx.fillText('kamu.', 0, 100);
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 190);
    ctx.bezierCurveTo(-34, 162, -32, 128, 0, 144);
    ctx.bezierCurveTo(32, 128, 34, 162, 0, 190);
    ctx.stroke();
    ctx.restore();
  }));
}

/** Thick petition book, insert size (2.4 x 3.2). side: 'cover' (front), 'open' (signature pages), 'back' (note). Faces +Z. */
export const PetitionBook: React.FC<{ side?: 'cover' | 'open' | 'back' }> = ({ side = 'cover' }) => {
  const tex = useMemo(() => petitionTex(side), [side]);
  const pages = useMemo(() => petitionTex('open'), []);
  if (side === 'open') {
    return (
      <group>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 1.25, 1.6, 0]} rotation={[0, -s * 0.12, 0]}>
            <Box p={[0, 0, -0.18]} s={[2.5, 3.3, 0.12]} c="#1E3A8A" />
            <Box p={[0, 0, 0]} s={[2.36, 3.16, 0.25]} c="#FBF7EC" />
            <Panel p={[0, 0, 0.18]} w={2.26} h={3.06} map={pages} />
          </group>
        ))}
        <Cyl p={[0, 1.6, -0.12]} rt={0.12} h={3.3} c="#172554" />
      </group>
    );
  }
  return (
    <group>
      <RoundedBox position={[0, 1.6, 0]} args={[2.5, 3.3, 0.7]} radius={0.06} smoothness={2} castShadow>
        <meshStandardMaterial color="#1E3A8A" roughness={0.6} />
      </RoundedBox>
      {/* page block edge + cloth spine */}
      <Box p={[0.08, 1.6, 0]} s={[2.42, 3.16, 0.6]} c="#FBF7EC" />
      <Box p={[-1.22, 1.6, 0]} s={[0.12, 3.34, 0.74]} c="#172554" />
      <Panel p={[0, 1.6, 0.41]} w={2.36} h={3.16} map={tex} />
      {/* bookmark ribbon */}
      <Box p={[0.7, -0.1, 0.2]} s={[0.14, 0.5, 0.02]} c="#DC2626" />
    </group>
  );
};

/** School bag hugged against the chest (held prop). */
export const SchoolBag: React.FC = () => (
  <group>
    <RoundedBox args={[1.4, 1.5, 0.7]} radius={0.18} smoothness={3} castShadow>
      <meshStandardMaterial color="#C2410C" roughness={0.6} />
    </RoundedBox>
    <RoundedBox position={[0, 0.25, 0.32]} args={[1.3, 0.9, 0.16]} radius={0.12} smoothness={2}>
      <meshStandardMaterial color="#9A3412" roughness={0.6} />
    </RoundedBox>
    <Box p={[0, -0.05, 0.42]} s={[0.3, 0.2, 0.04]} c="#FACC15" metal={0.5} />
    <RoundedBox position={[0, -0.45, 0.4]} args={[0.9, 0.4, 0.12]} radius={0.06} smoothness={2}>
      <meshStandardMaterial color="#EA580C" roughness={0.6} />
    </RoundedBox>
    <mesh position={[0, 0.85, 0]} rotation={[0, 0, 0]}>
      <torusGeometry args={[0.28, 0.06, 8, 16, Math.PI]} />
      <meshStandardMaterial color="#7C2D12" />
    </mesh>
  </group>
);

/** Rolled-up cardboard banner (held like a baton, axis along the arm). */
export const BannerRoll: React.FC = () => (
  <group>
    <Cyl rt={0.22} h={2.6} c="#FBF7EC" rough={0.85} />
    {[-0.7, 0.5].map((y) => <Cyl key={y} p={[0, y, 0]} rt={0.225} h={0.22} c="#DC2626" />)}
    {[-1, 1].map((s) => <Cyl key={s} p={[0, s * 1.31, 0]} rt={0.16} h={0.03} c="#C9BFA6" />)}
    <Box p={[0.2, -0.1, 0.08]} r={[0, 0.5, 0]} s={[0.04, 0.9, 0.3]} c="#FBF7EC" />
  </group>
);

// ---------- "sahabat bertopi" props ----------

/** Paper fries box (held): red sleeve, yellow fries sticking out, little logo. Base at y 0. */
export const FriesBox: React.FC<{ half?: boolean }> = ({ half = false }) => {
  const all = [[-0.18, 0.1], [-0.06, -0.08], [0.08, 0.06], [0.2, -0.04], [-0.12, -0.02], [0.02, 0.12], [0.14, 0.14]];
  const fries = half ? all.slice(0, 3) : all;
  return (
    <group>
      <mesh position={[0, 0.36, 0]} castShadow>
        <cylinderGeometry args={[0.36, 0.26, 0.72, 4, 1]} />
        <meshStandardMaterial color="#DC2626" roughness={0.6} />
      </mesh>
      <Box p={[0, 0.42, 0.24]} r={[0.12, 0, 0]} s={[0.26, 0.2, 0.02]} c="#FACC15" />
      {fries.map(([x, z], i) => (
        <Box key={i} p={[x, 0.78 + (i % 3) * 0.06, z]} r={[(i % 2 ? 0.12 : -0.1), 0, (i % 3 - 1) * 0.12]} s={[0.07, 0.5, 0.07]} c={i % 2 ? '#F5C542' : '#EAB308'} />
      ))}
    </group>
  );
};

/** Soccer ball (radius 0.5): white with dark patches. Centre at y 0. */
export const SoccerBall: React.FC<{ r?: number }> = ({ r = 0.5 }) => {
  const patches: V3[] = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0.6, 0.6, 0.5], [-0.6, -0.6, -0.5]];
  return (
    <group>
      <Ball rad={r} c="#F8FAFC" rough={0.5} shadow />
      {patches.map((d, i) => {
        const n = Math.hypot(d[0], d[1], d[2]);
        return <Ball key={i} p={[(d[0] / n) * r * 0.86, (d[1] / n) * r * 0.86, (d[2] / n) * r * 0.86]} rad={r * 0.22} c="#1F2937" />;
      })}
    </group>
  );
};

// ---------- "salah nembak" props ----------

/** Flower bouquet: kraft-paper cone, 7 flower heads, leaves, ribbon. Cone tip at y 0, flowers up +Y. */
export const Bouquet: React.FC = () => {
  const heads: [number, number, number, string][] = [
    [0, 1.55, 0, '#E11D48'], [0.28, 1.45, 0.12, '#F472B6'], [-0.28, 1.45, 0.1, '#FB7185'], [0.14, 1.42, -0.26, '#F9A8D4'],
    [-0.16, 1.4, -0.24, '#E11D48'], [0.32, 1.32, -0.08, '#FDE68A'], [-0.32, 1.3, -0.04, '#FDE68A'],
  ];
  return (
    <group>
      {/* (a) paper cone + inner tissue */}
      <mesh position={[0, 0.62, 0]} castShadow>
        <coneGeometry args={[0.5, 1.3, 10, 1, true]} />
        <meshStandardMaterial color="#C8A47A" roughness={0.9} side={2} />
      </mesh>
      <mesh position={[0, 1.18, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.56, 0.3, 10, 1, true]} />
        <meshStandardMaterial color="#FBCFE8" roughness={0.9} side={2} />
      </mesh>
      {/* (b) flower heads (petal ball + darker centre) + leaves */}
      {heads.map(([x, y, z, c], i) => (
        <group key={i} position={[x, y, z]}>
          <Ball rad={0.16} c={c} sc={[1, 0.8, 1]} rough={0.8} />
          <Ball p={[0, 0.1, 0]} rad={0.06} c={c === '#FDE68A' ? '#B45309' : '#9F1239'} />
        </group>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.6) * 0.38, 1.2, Math.sin(i * 1.6) * 0.38]} rotation={[0.6 * Math.sin(i), i * 1.6, 0.7]} scale={[1, 1, 0.25]}>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color="#4D7C0F" roughness={0.85} flatShading />
        </mesh>
      ))}
      {/* (c) ribbon bow */}
      <mesh position={[0, 0.5, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.04, 6, 16]} />
        <meshStandardMaterial color="#DC2626" roughness={0.5} />
      </mesh>
      {[-1, 1].map((s) => <Box key={s} p={[s * 0.12, 0.38, 0.4]} r={[0, 0, s * 0.5]} s={[0.07, 0.3, 0.02]} c="#DC2626" />)}
    </group>
  );
};

/** One french fry (held between fingers). */
export const SingleFry: React.FC = () => <Box p={[0, 0, 0]} s={[0.08, 0.5, 0.08]} c="#EAB308" />;

// ---------- "lift interkom" set ----------

/** Frame-range parser for labels like "bell:300-450,1100-1280;open:90-120;close:400-430". */
function ranges(label: string | undefined, key: string): [number, number][] {
  const m = new RegExp(`${key}:([0-9,\\-]+)`).exec(label ?? '');
  return m ? m[1].split(',').map((r) => r.split('-').map(Number) as [number, number]) : [];
}
const inAny = (f: number, rs: [number, number][]) => rs.some(([a, b]) => f >= a && f <= b);
/** Door opening 0..1: opens over "open" ranges, closes over "close" ranges, else holds the last state (default closed). */
function doorOpen(f: number, label?: string, start = 0): number {
  const ev = [...ranges(label, 'open').map(([a, b]) => ({ a, b, to: 1 })), ...ranges(label, 'close').map(([a, b]) => ({ a, b, to: 0 }))].sort((x, y) => x.a - y.a);
  let v = start;
  for (const e of ev) {
    if (f < e.a) break;
    const u = Math.min(1, (f - e.a) / Math.max(1, e.b - e.a));
    v = v + (e.to - v) * u;
  }
  return v;
}

function liftPanelTex(lit: boolean) {
  return cached(`liftpanel:${lit}`, () =>
    canvasTex(256, 640, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 256, 0);
      g.addColorStop(0, '#9CA3AF'); g.addColorStop(0.5, '#E5E7EB'); g.addColorStop(1, '#9CA3AF');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 640);
      ctx.strokeStyle = '#6B7280'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 250, 634);
      // floor display
      ctx.fillStyle = '#111827'; ctx.fillRect(48, 30, 160, 70);
      ctx.fillStyle = '#F87171'; ctx.font = '700 54px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.fillText('5', 128, 84);
      // speaker grille
      ctx.fillStyle = '#374151';
      for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { ctx.beginPath(); ctx.arc(70 + x * 23, 130 + y * 16, 5, 0, Math.PI * 2); ctx.fill(); }
      // floor buttons
      const labels = ['5', '4', '3', '2', '1', 'G'];
      labels.forEach((l, i) => {
        const x = i % 2 ? 168 : 88, y = 230 + Math.floor(i / 2) * 78;
        ctx.fillStyle = '#F3F4F6'; ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#6B7280'; ctx.lineWidth = 4; ctx.stroke();
        ctx.fillStyle = '#111827'; ctx.font = '700 28px "Segoe UI", sans-serif'; ctx.fillText(l, x, y + 10);
      });
      // emergency bell button (big, yellow; glows when pressed)
      ctx.fillStyle = lit ? '#FDE047' : '#EAB308'; ctx.beginPath(); ctx.arc(128, 520, 46, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#B91C1C'; ctx.lineWidth = 8; ctx.stroke();
      ctx.fillStyle = '#7F1D1D'; ctx.beginPath(); ctx.arc(128, 512, 20, Math.PI, 0); ctx.lineTo(150, 528); ctx.lineTo(106, 528); ctx.fill();
      ctx.beginPath(); ctx.arc(128, 534, 6, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 20px "Segoe UI", sans-serif'; ctx.fillStyle = '#7F1D1D'; ctx.fillText('DARURAT', 128, 600);
    })
  );
}

/** Lift car interior, open toward +Z (camera). Inside x -4.5..4.5, z -3.5..3, ceiling 8.6. Doors on the back wall (-Z).
 *  Button panel on the LEFT wall (x = -4.4) at z 0.6, centre y 3.6, facing +X.
 *  label: "open:a-b;close:c-d;bell:e-f,g-h" (bell = emergency button lit + intercom light). */
export const LiftCar: React.FC<{ frame: number; label?: string }> = ({ frame, label }) => {
  const steel = useMemo(() => stripeTex('#B9C0C8', '#A7AFB8', 14), []);
  const floor = useMemo(() => tileTex('#6B5B4B', '#57493C', 6, 5), []);
  const lit = inAny(frame, ranges(label, 'bell'));
  const panel = useMemo(() => liftPanelTex(lit), [lit]);
  const open = doorOpen(frame, label);
  const W = 9, D = 6.5, H = 8.6, BZ = -3.5;
  return (
    <group>
      {/* (a) shell: floor, back wall (around the door), side walls, ceiling */}
      <Box p={[0, 0.05, BZ + D / 2]} s={[W, 0.1, D]} map={floor} />
      <Box p={[-3.4, H / 2, BZ]} s={[2.2, H, 0.3]} map={steel} rough={0.35} metal={0.5} />
      <Box p={[3.4, H / 2, BZ]} s={[2.2, H, 0.3]} map={steel} rough={0.35} metal={0.5} />
      <Box p={[0, 7.6, BZ]} s={[4.6, 2.0, 0.3]} map={steel} rough={0.35} metal={0.5} />
      {[-1, 1].map((s) => <Box key={s} p={[s * (W / 2), H / 2, BZ + D / 2]} s={[0.3, H, D]} map={steel} rough={0.35} metal={0.5} />)}
      <Box p={[0, H, BZ + D / 2]} s={[W, 0.3, D]} c="#E5E7EB" />
      {/* (b) sliding doors (part to the sides), corridor glimpse behind, ceiling lights, handrail */}
      {[-1, 1].map((s) => (
        <Box key={`d${s}`} p={[s * (1.15 + open * 2.2), 3.3, BZ - 0.05]} s={[2.3, 6.6, 0.12]} c="#CBD5E1" rough={0.25} metal={0.7} />
      ))}
      <Box p={[0, 3.3, BZ - 1.4]} s={[6, 6.6, 0.1]} c="#F5E9D4" />
      <Box p={[0, 0.06, BZ - 0.7]} s={[4.8, 0.12, 1.4]} c="#D6CCB8" />
      {[-2.2, 0, 2.2].map((x) => <Box key={x} p={[x, H - 0.2, BZ + D / 2]} s={[1.6, 0.08, 4.2]} c="#FFFBEB" e="#FFF7D6" ei={0.8} />)}
      <Box p={[W / 2 - 0.3, 3.0, BZ + D / 2]} s={[0.12, 0.14, D - 1.2]} c="#D1D5DB" metal={0.8} rough={0.2} />
      {/* (c) button panel with emergency bell, intercom light; door frame trim */}
      <Box p={[-W / 2 + 0.2, 3.6, 0.6]} s={[0.1, 2.6, 1.1]} c="#9CA3AF" metal={0.6} />
      <Panel p={[-W / 2 + 0.26, 3.6, 0.6]} r={[0, Math.PI / 2, 0]} w={1.0} h={2.5} map={panel} glow={lit ? 0.35 : 0} />
      <Ball p={[-W / 2 + 0.3, 5.1, 0.6]} rad={0.12} c={lit ? '#22C55E' : '#14532D'} e={lit ? '#22C55E' : undefined} ei={1.5} />
      {[-2.35, 2.35].map((x) => <Box key={`f${x}`} p={[x, 3.4, BZ + 0.2]} s={[0.2, 6.8, 0.16]} c="#6B7280" metal={0.6} />)}
      <Box p={[0, 6.8, BZ + 0.2]} s={[4.9, 0.2, 0.16]} c="#6B7280" metal={0.6} />
    </group>
  );
};

/** Ground-floor corridor wall with the lift doors (front = +Z). Doors centred at x 0, 7 tall. label "open:a-b". */
export const LiftFront: React.FC<{ frame: number; label?: string }> = ({ frame, label }) => {
  const wall = useMemo(() => tileTex('#EDE3D1', '#E2D6C0', 8, 5), []);
  const floor = useMemo(() => tileTex('#C9BBA3', '#B9AA90', 10, 8), []);
  const sign = useMemo(() => textTex([{ text: 'G', color: '#F87171', size: 120 }], { w: 256, h: 160, bg: '#111827' }), []);
  const open = doorOpen(frame, label);
  return (
    <group>
      <Box p={[0, 0.05, 4]} s={[22, 0.1, 16]} map={floor} />
      {[-1, 1].map((s) => <Box key={s} p={[s * 6.75, 5, -0.3]} s={[9.5, 10, 0.6]} map={wall} />)}
      <Box p={[0, 8.6, -0.3]} s={[4, 2.8, 0.6]} map={wall} />
      {/* steel frame + doors + dark car inside */}
      <Box p={[0, 3.6, -3.0]} s={[4.2, 7.2, 0.2]} c="#1F2937" />
      {[-1, 1].map((s) => <Box key={`d${s}`} p={[s * (1.0 + open * 1.9), 3.6, -0.1]} s={[2.0, 7.0, 0.14]} c="#CBD5E1" rough={0.25} metal={0.7} />)}
      {[-2.1, 2.1].map((x) => <Box key={x} p={[x, 3.7, 0.08]} s={[0.25, 7.4, 0.2]} c="#9CA3AF" metal={0.6} />)}
      <Box p={[0, 7.45, 0.08]} s={[4.45, 0.25, 0.2]} c="#9CA3AF" metal={0.6} />
      <Panel p={[0, 8.3, 0.06]} w={0.9} h={0.56} map={sign} glow={0.6} />
      {/* call button + small bench + plant pot */}
      <Box p={[3.0, 3.6, 0.04]} s={[0.4, 0.8, 0.08]} c="#9CA3AF" metal={0.6} />
      <Ball p={[3.0, 3.6, 0.12]} rad={0.1} c="#FDE047" e="#FDE047" ei={0.6} />
      <Box p={[7.0, 1.0, 1.0]} s={[1.0, 2.0, 1.0]} c="#7C2D12" />
      <Ball p={[7.0, 2.6, 1.0]} rad={0.9} c="#4D7C0F" />
    </group>
  );
};
