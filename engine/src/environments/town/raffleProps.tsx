// Props for "Every Win Makes You Grow an Inch" (Seat Twelve):
// RaffleBox, PrizeTicket, TicketRollStation, GiantChair, PrizeApron, PrizeSlippers,
// BoardGame, StarBackpack, DeskPhoto, FoldingMat, CeilingHole, Dollhouse, LooseShoes.
// All built to R6 scale (1 unit = 1 stud), base at y = 0, front +Z, >= 0.05 layer offsets.
import React from 'react';
import { RoundedBox } from '@react-three/drei';
import { Ball, Box, cached, canvasTex, Cyl, Panel, plankTex, stripeTex, textTex, V3 } from '../kit';

const ease = (u: number) => {
  const c = Math.min(1, Math.max(0, u));
  return c * c * (3 - 2 * c);
};

function parseSpan(label: string | undefined, prefix: string, frame: number): number | null {
  if (!label) return null;
  const re = new RegExp(`^${prefix}:(\\d+):(\\d+)$`);
  const m = re.exec(label);
  if (!m) return null;
  const a = Number(m[1]);
  const b = Math.max(a + 1, Number(m[2]));
  return ease((frame - a) / (b - a));
}

// ---------------------------------------------------------------------------
// Shared procedural textures (canvasTex, high contrast for 9:16 phone screens)
// ---------------------------------------------------------------------------
const ticketFaceTex = (mainTitle: string, subTitle: string, stubNo: string, accent = '#C95D48') =>
  cached(`ticket:${mainTitle}:${subTitle}:${stubNo}:${accent}`, () =>
    canvasTex(768, 360, (c) => {
      c.fillStyle = '#FBF0D6';
      c.fillRect(0, 0, 768, 360);
      // Outer decorative border
      c.strokeStyle = accent;
      c.lineWidth = 18;
      c.strokeRect(14, 14, 740, 332);
      c.strokeStyle = '#C99A3B';
      c.lineWidth = 6;
      c.strokeRect(32, 32, 704, 296);

      // Left main body
      c.fillStyle = accent;
      c.font = '900 54px "Segoe UI", Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(mainTitle, 270, 128);

      c.fillStyle = '#24303C';
      c.font = '900 76px "Segoe UI", Arial, sans-serif';
      c.fillText(subTitle, 270, 232);

      // Bold dashed perforation line (the visual clue linking Grandma's ticket & the roll!)
      c.strokeStyle = '#1E293B';
      c.lineWidth = 10;
      c.setLineDash([20, 16]);
      c.beginPath();
      c.moveTo(516, 20);
      c.lineTo(516, 340);
      c.stroke();
      c.setLineDash([]);

      // Semi-circle punch notches at top & bottom of perforation
      c.fillStyle = '#8B5A2B';
      c.beginPath();
      c.arc(516, 16, 18, 0, Math.PI * 2);
      c.arc(516, 344, 18, 0, Math.PI * 2);
      c.fill();

      // Right numbered stub
      c.fillStyle = '#F3DFB5';
      c.fillRect(528, 38, 202, 284);
      c.fillStyle = accent;
      c.font = '900 38px "Segoe UI", Arial, sans-serif';
      c.fillText('STUB', 630, 110);
      c.fillStyle = '#1E293B';
      c.font = '900 66px "Segoe UI", Arial, sans-serif';
      c.fillText(stubNo, 630, 210);
    }),
  );

const ticketHalfTex = (part: 'main' | 'stub', mainTitle: string, subTitle: string, stubNo: string, accent = '#C95D48') =>
  cached(`ticket-half:${part}:${mainTitle}:${subTitle}:${stubNo}`, () =>
    canvasTex(part === 'main' ? 512 : 256, 360, (c) => {
      c.fillStyle = part === 'main' ? '#FBF0D6' : '#F3DFB5';
      c.fillRect(0, 0, c.canvas.width, 360);
      c.strokeStyle = accent;
      c.lineWidth = 16;
      c.strokeRect(12, 12, c.canvas.width - 24, 336);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      if (part === 'main') {
        c.fillStyle = accent;
        c.font = '900 50px "Segoe UI", Arial, sans-serif';
        c.fillText(mainTitle, 248, 126);
        c.fillStyle = '#24303C';
        c.font = '900 72px "Segoe UI", Arial, sans-serif';
        c.fillText(subTitle, 248, 234);
        // Perforated right edge
        c.strokeStyle = '#1E293B';
        c.lineWidth = 10;
        c.setLineDash([18, 14]);
        c.beginPath();
        c.moveTo(504, 14);
        c.lineTo(504, 346);
        c.stroke();
      } else {
        c.fillStyle = accent;
        c.font = '900 38px "Segoe UI", Arial, sans-serif';
        c.fillText('STUB', 132, 112);
        c.fillStyle = '#1E293B';
        c.font = '900 66px "Segoe UI", Arial, sans-serif';
        c.fillText(stubNo, 132, 214);
        c.strokeStyle = '#1E293B';
        c.lineWidth = 10;
        c.setLineDash([18, 14]);
        c.beginPath();
        c.moveTo(8, 14);
        c.lineTo(8, 346);
        c.stroke();
      }
    }),
  );

const rollStripTex = () =>
  cached('ticket-roll-strip-v1', () =>
    canvasTex(1024, 320, (c) => {
      c.fillStyle = '#FBF0D6';
      c.fillRect(0, 0, 1024, 320);
      const seats = ['SEAT 09', 'SEAT 10', 'SEAT 11'];
      seats.forEach((s, i) => {
        const x0 = i * 340;
        c.strokeStyle = '#C95D48';
        c.lineWidth = 12;
        c.strokeRect(x0 + 14, 18, 312, 284);
        c.fillStyle = '#C95D48';
        c.font = '900 34px "Segoe UI", Arial, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('PRIZE TICKET', x0 + 170, 96);
        c.fillStyle = '#1E293B';
        c.font = '900 62px "Segoe UI", Arial, sans-serif';
        c.fillText(s, x0 + 170, 198);
        // Perforated tear line between every ticket!
        if (i < 2) {
          c.strokeStyle = '#1E293B';
          c.lineWidth = 10;
          c.setLineDash([18, 14]);
          c.beginPath();
          c.moveTo(x0 + 340, 10);
          c.lineTo(x0 + 340, 310);
          c.stroke();
          c.setLineDash([]);
        }
      });
    }),
  );

const deskPhotoTex = () =>
  cached('desk-photo-v1', () =>
    canvasTex(420, 320, (c) => {
      // Warm sunlit schoolyard backdrop
      c.fillStyle = '#CBE7F5';
      c.fillRect(0, 0, 420, 210);
      c.fillStyle = '#74B26C';
      c.fillRect(0, 210, 420, 110);
      // Hero (blue shirt, left)
      c.fillStyle = '#2563EB';
      c.fillRect(92, 162, 86, 105);
      c.fillStyle = '#F3F4F6';
      c.fillRect(102, 88, 66, 66);
      c.fillStyle = '#1E293B';
      c.fillRect(98, 76, 74, 24);
      // Best friend (olive top, brown hair, right)
      c.fillStyle = '#556B2F';
      c.fillRect(236, 166, 86, 102);
      c.fillStyle = '#CC8E69';
      c.fillRect(246, 92, 66, 66);
      c.fillStyle = '#8C6C54';
      c.fillRect(236, 82, 86, 30);
      c.fillRect(236, 106, 16, 64);
      c.fillRect(306, 106, 16, 64);
      // Tiny yellow star pin on her shoulder
      c.fillStyle = '#FACC15';
      c.beginPath();
      c.arc(312, 198, 16, 0, Math.PI * 2);
      c.fill();
      // Smiles
      c.fillStyle = '#111827';
      for (const ex of [122, 148, 266, 292]) {
        c.beginPath();
        c.arc(ex, 118, 5, 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = '#111827';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(135, 130, 12, 0.1 * Math.PI, 0.9 * Math.PI);
      c.stroke();
      c.beginPath();
      c.arc(279, 134, 12, 0.1 * Math.PI, 0.9 * Math.PI);
      c.stroke();
    }),
  );

const boardGameTex = () =>
  cached('board-game-v1', () =>
    canvasTex(512, 512, (c) => {
      c.fillStyle = '#EFE3C6';
      c.fillRect(0, 0, 512, 512);
      c.strokeStyle = '#6D4325';
      c.lineWidth = 22;
      c.strokeRect(11, 11, 490, 490);
      const cols = ['#C95D48', '#2E7D87', '#E9BE6B', '#6B9E78'];
      // Perimeter game path tiles
      for (let i = 0; i < 6; i++) {
        c.fillStyle = cols[i % 4];
        c.fillRect(40 + i * 72, 40, 64, 64);
        c.fillStyle = cols[(i + 2) % 4];
        c.fillRect(40 + i * 72, 408, 64, 64);
        c.fillStyle = cols[(i + 1) % 4];
        c.fillRect(40, 40 + i * 72, 64, 64);
        c.fillStyle = cols[(i + 3) % 4];
        c.fillRect(408, 40 + i * 72, 64, 64);
      }
      c.fillStyle = '#C95D48';
      c.font = '900 58px "Segoe UI", Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('WIN!', 256, 256);
    }),
  );

// ---------------------------------------------------------------------------
// 1. Yellow 5-point star charm helper (used on StarBackpack + DeskPhoto)
// ---------------------------------------------------------------------------
const YellowStarCharm: React.FC<{ p?: V3; scale?: number }> = ({ p = [0, 0, 0], scale = 1 }) => (
  <group position={p} scale={scale}>
    {/* Brass keyring + lanyard strap */}
    <Cyl p={[0, 0.24, 0]} rt={0.07} rb={0.07} h={0.08} r={[Math.PI / 2, 0, 0]} c="#C99A3B" metal={0.65} rough={0.3} />
    {/* Chunky bright yellow 5-point star built from 2 overlapping rotated triangles + center boss */}
    <mesh position={[0, 0, 0]} castShadow>
      <cylinderGeometry args={[0.26, 0.26, 0.1, 5]} />
      <meshStandardMaterial color="#F5C43D" emissive="#D99B16" emissiveIntensity={0.22} roughness={0.35} />
    </mesh>
    {[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0]} rotation={[0, 0, a - Math.PI / 2]} castShadow>
          <coneGeometry args={[0.14, 0.28, 4]} />
          <meshStandardMaterial color="#FACC15" emissive="#EAB308" emissiveIntensity={0.25} roughness={0.32} />
        </mesh>
      );
    })}
  </group>
);

// ---------------------------------------------------------------------------
// 2. RaffleBox (normal OR tipped spilling 3 tickets all with MC's name "LEO")
// ---------------------------------------------------------------------------
export const RaffleBox: React.FC<{ label?: string }> = ({ label = 'upright' }) => {
  const tipped = label === 'tipped';
  const sign = textTex(
    [{ text: 'CLASS RAFFLE', color: '#FFF7E4', size: 78 }],
    { w: 640, h: 180, bg: '#225963', border: '#E9BE6B', borderWidth: 14 },
  );
  const leoTex = ticketFaceTex('LEO', 'WINNER', '#12', '#C95D48');

  return (
    <group>
      <group position={[0, tipped ? 1.48 : 0.78, 0]} rotation={tipped ? [0.78, 0.08, -0.14] : [0, 0, 0]}>
        {/* Main rounded teal wooden raffle box */}
        <RoundedBox args={[1.9, 1.5, 1.45]} radius={0.1} smoothness={3} castShadow receiveShadow>
          <meshStandardMaterial color="#2E7D87" roughness={0.55} />
        </RoundedBox>
        {/* Top gold-trimmed lid + recessed draw slot */}
        <RoundedBox position={[0, 0.78, 0]} args={[2.04, 0.18, 1.58]} radius={0.05} smoothness={2} castShadow>
          <meshStandardMaterial color="#D9A84E" roughness={0.42} metalness={0.35} />
        </RoundedBox>
        <Box p={[0, 0.89, 0]} s={[1.1, 0.06, 0.26]} c="#141C24" />
        {/* Brass corner posts */}
        {[-0.92, 0.92].map((cx) =>
          [-0.7, 0.7].map((cz) => (
            <Box key={`${cx}:${cz}`} p={[cx, 0, cz]} s={[0.14, 1.52, 0.14]} c="#C99A3B" metal={0.55} rough={0.35} />
          )),
        )}
        {/* Front sign panel (+0.06 clear of +0.725 face) */}
        <Panel p={[0, 0.04, 0.79]} w={1.48} h={0.44} map={sign} />
      </group>

      {/* Tipped mode: 3 big readable raffle tickets spilling right out toward camera, ALL reading "LEO" */}
      {tipped && (
        <group position={[0, 0.72, 1.15]}>
          {[
            { p: [-1.08, 0.12, 0.16] as V3, r: [-0.22, 0.18, 0.15] as V3 },
            { p: [0.02, 0.56, 0.52] as V3, r: [-0.15, -0.04, -0.05] as V3 },
            { p: [1.1, 0.15, 0.14] as V3, r: [-0.24, -0.2, -0.14] as V3 },
          ].map((tk, i) => (
            <group key={i} position={tk.p} rotation={tk.r}>
              <RoundedBox args={[1.42, 0.72, 0.07]} radius={0.02} smoothness={2} castShadow>
                <meshStandardMaterial color="#FBF0D6" roughness={0.75} />
              </RoundedBox>
              <Panel p={[0, 0, 0.065]} w={1.34} h={0.64} map={leoTex} />
            </group>
          ))}
        </group>
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------
// 3. PrizeTicket (stage insert prop OR held prop; supports animated tearing!)
// ---------------------------------------------------------------------------
export const PrizeTicket: React.FC<{ label?: string; frame: number; held?: boolean }> = ({ label = 'seat12', frame, held }) => {
  const tearU = parseSpan(label, 'grandma_tear', frame);
  const isTorn = label === 'grandma_torn' || tearU !== null;
  const u = label === 'grandma_torn' ? 1 : (tearU ?? 0);

  if (label === 'perforated') {
    // Macro insert of connected tickets on the roll showing the EXACT same perforated tear line
    return (
      <group position={[0, 1.2, 0]}>
        <RoundedBox args={[4.4, 1.55, 0.1]} radius={0.03} smoothness={2} castShadow>
          <meshStandardMaterial color="#FBF0D6" roughness={0.78} />
        </RoundedBox>
        <Panel p={[0, 0, 0.08]} w={4.3} h={1.45} map={rollStripTex()} />
      </group>
    );
  }

  if (isTorn || label === 'grandma') {
    const mainTex = ticketHalfTex('main', 'PRIZE:', 'SLIPPERS', '#042', '#C95D48');
    const stubTex = ticketHalfTex('stub', 'PRIZE:', 'SLIPPERS', '#042', '#C95D48');
    const sc = held ? 0.55 : 1.1;
    return (
      <group position={[0, held ? 0 : 1.0, 0]} scale={sc}>
        {/* Left main ticket body */}
        <group position={[-0.44 - u * 0.28, u * 0.04, 0]} rotation={[0, 0, u * 0.14]}>
          <RoundedBox args={[1.55, 1.05, 0.08]} radius={0.025} smoothness={2} castShadow>
            <meshStandardMaterial color="#FBF0D6" roughness={0.76} />
          </RoundedBox>
          <Panel p={[0, 0, 0.068]} w={1.48} h={0.98} map={mainTex} />
          <Panel p={[0, 0, -0.068]} r={[0, Math.PI, 0]} w={1.48} h={0.98} map={mainTex} />
        </group>
        {/* Right numbered stub tearing cleanly off along the dashed line */}
        <group position={[0.74 + u * 0.62, -u * 0.34, u * 0.14]} rotation={[u * 0.25, -u * 0.2, -u * 0.48]}>
          <RoundedBox args={[0.78, 1.05, 0.08]} radius={0.025} smoothness={2} castShadow>
            <meshStandardMaterial color="#F3DFB5" roughness={0.76} />
          </RoundedBox>
          <Panel p={[0, 0, 0.068]} w={0.74} h={0.98} map={stubTex} />
          <Panel p={[0, 0, -0.068]} r={[0, Math.PI, 0]} w={0.74} h={0.98} map={stubTex} />
        </group>
      </group>
    );
  }

  const tex =
    label === 'leo'
      ? ticketFaceTex('NAME: LEO', 'RAFFLE', '#12', '#C95D48')
      : ticketFaceTex('WINNER: LEO', 'SEAT 12', '#12', '#B91C1C');
  const sc = held ? 0.52 : 1.05;
  return (
    <group position={[0, held ? 0 : 1.0, 0]} scale={sc}>
      <RoundedBox args={[2.2, 1.05, 0.08]} radius={0.025} smoothness={2} castShadow>
        <meshStandardMaterial color="#FBF0D6" roughness={0.75} />
      </RoundedBox>
      <Panel p={[0, 0, 0.068]} w={2.12} h={0.98} map={tex} />
      <Panel p={[0, 0, -0.068]} r={[0, Math.PI, 0]} w={2.12} h={0.98} map={tex} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// 4. TicketRollStation (giant industrial ticket roll + serrated steel tear-bar)
//    label: 'intact' | 'torn' | 'tear:A:B'
// ---------------------------------------------------------------------------
export const TicketRollStation: React.FC<{ label?: string; frame: number }> = ({ label = 'intact', frame }) => {
  const tearU = parseSpan(label, 'tear', frame);
  const u = label === 'torn' ? 1 : (tearU ?? 0);
  const stripTex = rollStripTex();
  const signTex = textTex([{ text: 'MASTER ROLL', color: '#F8FAFC', size: 64 }], { w: 512, h: 140, bg: '#263845', border: '#C99A3B', borderWidth: 10 });

  return (
    <group>
      {/* Heavy cast-iron pedestal base (y = 0..0.7) */}
      <RoundedBox position={[0, 0.35, 0]} args={[4.4, 0.7, 3.2]} radius={0.12} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color="#2C3542" roughness={0.5} metalness={0.55} />
      </RoundedBox>
      {/* Twin upright steel A-frame stanchions (y = 0.7..6.8) */}
      {[-1.7, 1.7].map((sx) => (
        <group key={sx}>
          <RoundedBox position={[sx, 3.75, -0.25]} args={[0.45, 6.1, 0.75]} radius={0.08} smoothness={2} castShadow>
            <meshStandardMaterial color="#3B4758" roughness={0.45} metalness={0.6} />
          </RoundedBox>
          {/* Brass axle bearing caps */}
          <Cyl p={[sx, 5.4, -0.25]} r={[0, 0, Math.PI / 2]} rt={0.45} rb={0.45} h={0.62} c="#C99A3B" metal={0.7} rough={0.3} />
        </group>
      ))}
      {/* Front crossbar + label plate + sturdy side brackets to stanchions */}
      <Box p={[0, 2.3, 0.45]} s={[3.6, 0.9, 0.45]} c="#334155" metal={0.5} shadow />
      <Panel p={[0, 2.3, 0.74]} w={2.9} h={0.72} map={signTex} />
      {[-1.7, 1.7].map((sx) => (
        <React.Fragment key={`br:${sx}`}>
          <Box p={[sx, 2.3, 0.1]} s={[0.32, 0.5, 0.85]} c="#3B4758" metal={0.55} />
          <Box p={[sx, 4.6, 0.72]} s={[0.32, 0.34, 1.95]} c="#3B4758" metal={0.55} shadow />
        </React.Fragment>
      ))}

      {/* Massive wound ticket roll cylinder (rotates slightly as MC pulls it!) */}
      <group position={[0, 5.4, -0.25]} rotation={[u * 1.1, 0, 0]}>
        <Cyl r={[0, 0, Math.PI / 2]} rt={1.55} rb={1.55} h={2.95} c="#F5E4BE" rough={0.78} shadow />
        {/* Inner red-stripe band rings showing layers of wound tickets */}
        {[-1.1, -0.35, 0.35, 1.1].map((rx) => (
          <Cyl key={rx} p={[rx, 0, 0]} r={[0, 0, Math.PI / 2]} rt={1.58} rb={1.58} h={0.14} c="#C95D48" rough={0.72} />
        ))}
        {/* Brass flange discs on each side of roll */}
        {[-1.52, 1.52].map((fx) => (
          <Cyl key={fx} p={[fx, 0, 0]} r={[0, 0, Math.PI / 2]} rt={1.72} rb={1.72} h={0.09} c="#C99A3B" metal={0.65} rough={0.3} />
        ))}
      </group>

      {/* SERRATED STEEL TEAR-BAR (bilah sobek) mounted cleanly on brackets at y = 4.6, z = 1.65 */}
      <group position={[0, 4.6, 1.65]}>
        <Box p={[0, 0, 0]} s={[3.8, 0.24, 0.42]} c="#94A3B8" metal={0.75} rough={0.25} shadow />
        {/* Sharp triangular metallic teeth along the front tear edge */}
        {Array.from({ length: 13 }, (_, i) => (
          <mesh key={i} position={[-1.68 + i * 0.28, -0.04, 0.25]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.11, 0.22, 4]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.85} roughness={0.2} />
          </mesh>
        ))}
      </group>

      {/* Continuous ticket strip feeding over the tear-bar: snaps cleanly in half when u > 0.2 */}
      {/* Upper portion attached to roll */}
      <group position={[0, 4.92, 0.85]} rotation={[0.32, 0, 0]}>
        <Box p={[0, 0, 0]} s={[2.8, 0.08, 1.9]} c="#FBF0D6" rough={0.75} />
        <Panel p={[0, 0.065, 0]} r={[-Math.PI / 2, 0, 0]} w={2.74} h={1.82} map={stripTex} />
      </group>

      {/* Detached / outgoing tail of tickets feeding smoothly from z = 1.65 tear-bar; rips loose on TEAR! */}
      <group
        position={[0, 4.16 - u * 1.45, 2.68 + u * 2.15]}
        rotation={[0.42 + u * 0.65, u * 0.16, u * 0.2]}
      >
        <Box p={[0, 0, 0]} s={[2.8, 0.08, 2.3]} c="#FBF0D6" rough={0.75} shadow />
        <Panel p={[0, 0.065, 0]} r={[-Math.PI / 2, 0, 0]} w={2.74} h={2.2} map={stripTex} />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------------------
// 5. GiantChair (giant numbered prize chair; Seat 12 has clamping ticket slot!)
//    label: '9' | '10' | '11' | '12:open' | '12:clamp:A:B' | '12:closed'
// ---------------------------------------------------------------------------
export const GiantChair: React.FC<{ label?: string; frame: number }> = ({ label = '12:open', frame }) => {
  const seatNum = label.split(':')[0] || '12';
  const isSeat12 = seatNum === '12';
  const clampU = parseSpan(label, '12:clamp', frame);
  const clamped = label === '12:closed' ? 1 : (clampU ?? 0);

  const wood = plankTex('#8C5A34', 2, 2);
  const plaque = textTex(
    [{ text: `SEAT ${seatNum}`, color: '#FFF6D8', size: 120 }],
    { w: 640, h: 240, bg: '#263845', border: '#D9A84E', borderWidth: 16 },
  );
  const tkTex = ticketFaceTex('WINNER: LEO', 'SEAT 12', '#12', '#B91C1C');

  return (
    <group>
      {/* 4 heavy bolted dark-steel legs (y = 0..4.2) with rubber foot pads */}
      {[[-1.95, -1.85], [1.95, -1.85], [-1.95, 1.85], [1.95, 1.85]].map(([lx, lz], i) => (
        <group key={i} position={[lx, 0, lz]}>
          <Box p={[0, 2.1, 0]} s={[0.48, 4.2, 0.48]} c="#2E3745" metal={0.5} rough={0.45} shadow />
          <Box p={[0, 0.14, 0]} s={[0.66, 0.28, 0.66]} c="#1A202B" />
        </group>
      ))}
      {/* Cross stretchers between legs */}
      <Box p={[0, 1.35, -1.85]} s={[3.6, 0.28, 0.28]} c="#2E3745" metal={0.5} />
      <Box p={[-1.95, 1.35, 0]} s={[0.28, 0.28, 3.4]} c="#2E3745" metal={0.5} />
      <Box p={[1.95, 1.35, 0]} s={[0.28, 0.28, 3.4]} c="#2E3745" metal={0.5} />

      {/* Thick plank-wood seat base (y = 4.2..4.65) + teal padded cushion (top y = 4.9) */}
      <RoundedBox position={[0, 4.42, 0]} args={[4.6, 0.45, 4.4]} radius={0.08} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial map={wood} roughness={0.75} />
      </RoundedBox>
      <RoundedBox position={[0, 4.78, 0.05]} args={[4.1, 0.3, 3.9]} radius={0.1} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color="#2E7D87" roughness={0.82} />
      </RoundedBox>

      {/* Tall ornate backrest posts + plank panel (y = 4.65..11.2) */}
      {[-2.05, 2.05].map((bx) => (
        <Box key={bx} p={[bx, 7.9, -2.0]} s={[0.44, 6.6, 0.44]} map={wood} shadow />
      ))}
      <RoundedBox position={[0, 8.2, -2.0]} args={[4.1, 5.2, 0.34]} radius={0.08} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial map={wood} roughness={0.76} />
      </RoundedBox>
      {/* Top brass crown rail */}
      <RoundedBox position={[0, 11.1, -2.0]} args={[4.8, 0.42, 0.52]} radius={0.08} smoothness={2} castShadow>
        <meshStandardMaterial color="#C99A3B" metalness={0.6} roughness={0.35} />
      </RoundedBox>
      {/* Bold SEAT # plaque on both front and back of backrest (+0.07 clear of wood) */}
      <Panel p={[0, 9.2, -1.76]} w={3.2} h={1.2} map={plaque} />
      <Panel p={[0, 9.2, -2.24]} r={[0, Math.PI, 0]} w={3.2} h={1.2} map={plaque} />

      {/* Sturdy wooden armrests (y = 6.2) */}
      {[-2.25, 2.25].map((ax) => (
        <group key={ax}>
          <Box p={[ax, 5.3, 1.55]} s={[0.38, 1.75, 0.38]} c="#2E3745" metal={0.5} />
          <RoundedBox position={[ax, 6.25, 0.05]} args={[0.56, 0.34, 4.1]} radius={0.07} smoothness={2} castShadow>
            <meshStandardMaterial map={wood} roughness={0.72} />
          </RoundedBox>
        </group>
      ))}

      {/* SEAT 12 EXCLUSIVE: Brass Ticket Clamp Slot on the right armrest (x = -2.25) */}
      {isSeat12 && (
        <group position={[-2.25, 6.72, 1.25]}>
          {/* Heavy brass housing */}
          <RoundedBox args={[0.82, 0.62, 1.35]} radius={0.07} smoothness={2} castShadow>
            <meshStandardMaterial color="#B8892D" metalness={0.68} roughness={0.32} />
          </RoundedBox>
          {/* Dark slot cavity */}
          <Box p={[0, 0.29, 0]} s={[0.52, 0.08, 0.96]} c="#0F172A" />
          {/* MC's intact SEAT 12 ticket slipping into the slot & getting trapped! */}
          <group position={[0, 0.88 - clamped * 0.62, 0]} rotation={[0, Math.PI / 2, 0]}>
            <Box p={[0, 0, 0]} s={[1.1, 0.64, 0.06]} c="#FBF0D6" />
            <Panel p={[0, 0, 0.05]} w={1.02} h={0.56} map={tkTex} />
            <Panel p={[0, 0, -0.05]} r={[0, Math.PI, 0]} w={1.02} h={0.56} map={tkTex} />
          </group>
          {/* Sliding steel shutter lid that snaps closed over the slot */}
          <Box p={[0, 0.34, -0.45 + clamped * 0.45]} s={[0.66, 0.1, 0.98 * Math.max(0.15, clamped)]} c="#475569" metal={0.75} rough={0.28} />
          {/* Red/amber lock indicator LED */}
          <Ball
            p={[0, 0.08, 0.71]}
            rad={0.11}
            c={clamped > 0.7 ? '#DC2626' : '#22C55E'}
            e={clamped > 0.7 ? '#EF4444' : '#22C55E'}
            ei={1.2}
          />
        </group>
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------
// 6. PrizeApron (worn on cashier torso in R6Character, shows long -> snug fit)
// ---------------------------------------------------------------------------
export const PrizeApron: React.FC = () => {
  const badge = textTex([{ text: 'PRIZE', color: '#FFF8EC', size: 80 }], { w: 320, h: 120, bg: '#C95D48', border: '#F5C43D', borderWidth: 10 });
  return (
    <group position={[0, -0.35, 0.56]}>
      {/* Main canvas apron bib + long skirt */}
      <RoundedBox position={[0, -0.22, 0]} args={[1.92, 2.85, 0.12]} radius={0.04} smoothness={2} castShadow>
        <meshStandardMaterial color="#2E7D87" roughness={0.82} />
      </RoundedBox>
      {/* Cream front utility pocket (+0.08 in front) */}
      <RoundedBox position={[0, -0.68, 0.09]} args={[1.22, 0.72, 0.09]} radius={0.03} smoothness={2}>
        <meshStandardMaterial color="#F6E9CE" roughness={0.85} />
      </RoundedBox>
      {/* Gold trim band & PRIZE patch */}
      <Box p={[0, 1.15, 0.05]} s={[1.88, 0.14, 0.06]} c="#E9BE6B" />
      <Panel p={[0, 0.55, 0.12]} w={0.92} h={0.34} map={badge} />
      {/* Waist ties wrapping sides */}
      <Box p={[0, 0.15, -0.58]} s={[2.12, 0.16, 1.18]} c="#F6E9CE" />
    </group>
  );
};

// ---------------------------------------------------------------------------
// 7. PrizeSlippers (coral plush house slippers; slide off feet on tear!)
//    label: 'fit' | 'slid' | 'slid:A:B'
// ---------------------------------------------------------------------------
export const PrizeSlippers: React.FC<{ label?: string; frame: number }> = ({ label = 'fit', frame }) => {
  const u = label === 'slid' ? 1 : (parseSpan(label, 'slid', frame) ?? 0);
  return (
    <group>
      {[-0.52, 0.52].map((sx, i) => (
        <group key={i} position={[sx + (i === 0 ? -0.18 : 0.18) * u, 0, 0.25 + u * 1.15]} rotation={[0, (i === 0 ? -0.25 : 0.25) * u, 0]}>
          {/* Cushioned rubber sole */}
          <RoundedBox position={[0, 0.12, 0]} args={[0.92, 0.22, 1.52]} radius={0.08} smoothness={2} castShadow receiveShadow>
            <meshStandardMaterial color="#475569" roughness={0.85} />
          </RoundedBox>
          {/* Plush coral slipper body */}
          <RoundedBox position={[0, 0.36, 0.12]} args={[0.88, 0.38, 1.25]} radius={0.14} smoothness={2} castShadow>
            <meshStandardMaterial color="#D95D48" roughness={0.9} />
          </RoundedBox>
          {/* Soft cream fleece collar */}
          <RoundedBox position={[0, 0.54, -0.26]} args={[0.96, 0.22, 0.42]} radius={0.09} smoothness={2} castShadow>
            <meshStandardMaterial color="#FFF6E5" roughness={0.95} />
          </RoundedBox>
        </group>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------------------
// 8. BoardGame (tabletop game for Grandma in living room b5)
// ---------------------------------------------------------------------------
export const BoardGame: React.FC = () => (
  <group>
    <RoundedBox position={[0, 0.08, 0]} args={[2.2, 0.16, 2.2]} radius={0.03} smoothness={2} castShadow receiveShadow>
      <meshStandardMaterial color="#6D4325" roughness={0.75} />
    </RoundedBox>
    <Panel p={[0, 0.21, 0]} r={[-Math.PI / 2, 0, 0]} w={2.05} h={2.05} map={boardGameTex()} />
    {/* 3 colorful pawns + chunky white die */}
    <Cyl p={[-0.55, 0.42, 0.55]} rt={0.09} rb={0.18} h={0.44} c="#C95D48" shadow />
    <Ball p={[-0.55, 0.68, 0.55]} rad={0.13} c="#C95D48" />
    <Cyl p={[0.52, 0.42, -0.45]} rt={0.09} rb={0.18} h={0.44} c="#2E7D87" shadow />
    <Ball p={[0.52, 0.68, -0.45]} rad={0.13} c="#2E7D87" />
    <RoundedBox position={[0.1, 0.32, 0.18]} args={[0.32, 0.32, 0.32]} radius={0.05} smoothness={2} castShadow>
      <meshStandardMaterial color="#FFFDF7" roughness={0.4} />
    </RoundedBox>
  </group>
);

// ---------------------------------------------------------------------------
// 9. StarBackpack (worn by best friend; unmistakably displays yellow star charm!)
// ---------------------------------------------------------------------------
export const StarBackpack: React.FC = () => (
  <group position={[0, 0.05, -0.74]}>
    <RoundedBox args={[1.55, 1.72, 0.62]} radius={0.14} smoothness={3} castShadow>
      <meshStandardMaterial color="#B85C6F" roughness={0.65} />
    </RoundedBox>
    <RoundedBox position={[0, -0.32, -0.26]} args={[1.18, 0.78, 0.24]} radius={0.09} smoothness={2} castShadow>
      <meshStandardMaterial color="#F3E5CE" roughness={0.72} />
    </RoundedBox>
    {/* Top carry handle + brass zipper stripe */}
    <Box p={[0, 0.94, 0]} s={[0.55, 0.14, 0.14]} c="#7A3646" />
    <Box p={[0, 0.08, -0.38]} s={[1.05, 0.07, 0.05]} c="#C99A3B" metal={0.6} />
    {/* Signature YELLOW STAR CHARM hanging prominently on right side & back corner */}
    <YellowStarCharm p={[0.78, -0.32, -0.34]} scale={1.15} />
  </group>
);

// ---------------------------------------------------------------------------
// 10. DeskPhoto (empty desk prop in b7: photo of MC + friend + yellow star charm)
// ---------------------------------------------------------------------------
export const DeskPhoto: React.FC = () => (
  <group>
    {/* Standing wooden photo frame slightly angled toward camera */}
    <group position={[-0.28, 0.56, 0]} rotation={[-0.18, 0.22, 0]}>
      <RoundedBox args={[1.28, 1.02, 0.12]} radius={0.04} smoothness={2} castShadow>
        <meshStandardMaterial color="#78472A" roughness={0.72} />
      </RoundedBox>
      <Panel p={[0, 0, 0.115]} w={1.1} h={0.84} map={deskPhotoTex()} />
      <Box p={[0, -0.1, -0.28]} r={[0.45, 0, 0]} s={[0.35, 0.75, 0.08]} c="#5E341C" />
    </group>
    {/* Matching Yellow Star Charm resting right beside the photo! */}
    <group position={[0.74, 0.12, 0.34]} rotation={[-Math.PI / 2, 0, 0.3]}>
      <YellowStarCharm scale={1.18} />
    </group>
  </group>
);

// ---------------------------------------------------------------------------
// 11. FoldingMat (3-panel royal-blue gym landing mat under classroom ceiling)
// ---------------------------------------------------------------------------
export const FoldingMat: React.FC = () => (
  <group>
    {[-2.45, 0, 2.45].map((mx, i) => (
      <RoundedBox key={i} position={[mx, 0.34, 0]} args={[2.4, 0.68, 5.2]} radius={0.09} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color={i === 1 ? '#2957A4' : '#3164B8'} roughness={0.78} />
      </RoundedBox>
    ))}
    {/* Cream stitched seam lines & side carry straps */}
    <Box p={[-1.22, 0.69, 0]} s={[0.08, 0.05, 5.1]} c="#E2E8F0" />
    <Box p={[1.22, 0.69, 0]} s={[0.08, 0.05, 5.1]} c="#E2E8F0" />
    <Box p={[0, 0.34, 2.66]} s={[1.1, 0.14, 0.12]} c="#1E3A5F" />
  </group>
);

// ---------------------------------------------------------------------------
// 12. CeilingHole (classroom drop-ceiling panel frame + cracked hanging tiles)
//     label: 'intact' | 'broken'
// ---------------------------------------------------------------------------
export const CeilingHole: React.FC<{ label?: string }> = ({ label = 'broken' }) => {
  const broken = label !== 'intact';
  const gridMat = '#CBD5E1';
  const tileMat = '#F4EFE6';
  return (
    <group>
      {/* Suspended ceiling aluminum T-bar frame around a 4.2 x 4.2 opening */}
      <Box p={[0, 0, -2.2]} s={[6.2, 0.22, 0.3]} c={gridMat} metal={0.4} />
      <Box p={[0, 0, 2.2]} s={[6.2, 0.22, 0.3]} c={gridMat} metal={0.4} />
      <Box p={[-2.2, 0, 0]} s={[0.3, 0.22, 4.4]} c={gridMat} metal={0.4} />
      <Box p={[2.2, 0, 0]} s={[0.3, 0.22, 4.4]} c={gridMat} metal={0.4} />
      {broken ? (
        <>
          {/* Dark recessed opening into the upper hall */}
          <Box p={[0, 0.18, 0]} s={[4.15, 0.12, 4.15]} c="#1A1512" />
          {/* Two snapped ceiling panels hanging down sharply from the hole edges */}
          <Box p={[-2.0, -0.78, -0.2]} r={[0.12, 0.08, 0.92]} s={[2.1, 0.14, 3.6]} c={tileMat} shadow />
          <Box p={[2.05, -0.68, 0.35]} r={[-0.1, -0.12, -1.05]} s={[1.95, 0.14, 3.3]} c="#EAE2D3" shadow />
        </>
      ) : (
        <Box p={[0, -0.02, 0]} s={[4.15, 0.16, 4.15]} c={tileMat} />
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------
// 13. Dollhouse (next prize in b19-b20; hinged front door opens by itself!)
//     label: 'closed' | 'open' | 'open:A:B'
// ---------------------------------------------------------------------------
export const Dollhouse: React.FC<{ label?: string; frame: number }> = ({ label = 'closed', frame }) => {
  const openU = label === 'open' ? 1 : (parseSpan(label, 'open', frame) ?? 0);
  const roof = stripeTex('#C95D48', '#B14A37', 6);
  const tag = textTex([{ text: 'NEXT PRIZE', color: '#FFF8EC', size: 62 }], { w: 460, h: 120, bg: '#C95D48', border: '#F5C43D', borderWidth: 10 });

  return (
    <group>
      {/* Plinth base */}
      <RoundedBox position={[0, 0.12, 0]} args={[3.1, 0.24, 2.25]} radius={0.05} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color="#8B5A2B" roughness={0.78} />
      </RoundedBox>
      {/* Main pastel-rose & cream 2-storey house body */}
      <RoundedBox position={[0, 1.38, -0.06]} args={[2.72, 2.3, 1.82]} radius={0.06} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color="#F2CFD2" roughness={0.76} />
      </RoundedBox>
      {/* Cream corner trims & middle storey band */}
      <Box p={[0, 1.4, -0.06]} s={[2.8, 0.16, 1.9]} c="#FFF8EE" />
      {[-1.34, 1.34].map((cx) => (
        <Box key={cx} p={[cx, 1.38, 0.85]} s={[0.14, 2.3, 0.12]} c="#FFF8EE" />
      ))}

      {/* Gable terracotta roof slabs + clean triangular gable fill + chimney */}
      <Box p={[-0.78, 2.98, -0.06]} r={[0, 0, 0.56]} s={[1.86, 0.18, 2.15]} map={roof} shadow />
      <Box p={[0.78, 2.98, -0.06]} r={[0, 0, -0.56]} s={[1.86, 0.18, 2.15]} map={roof} shadow />
      <Box p={[0, 2.72, -0.06]} s={[1.85, 0.42, 1.72]} c="#F2CFD2" />
      <Box p={[0, 3.05, -0.06]} s={[0.92, 0.34, 1.72]} c="#F2CFD2" />
      <Box p={[0, 3.38, -0.06]} s={[0.24, 0.14, 2.16]} c="#A84735" />
      <Box p={[0.82, 3.42, -0.45]} s={[0.42, 0.88, 0.42]} c="#9E4A3B" shadow />

      {/* Warm glowing miniature upstairs windows (+0.06 clear of +0.85 front face) */}
      {[-0.72, 0.72].map((wx) => (
        <group key={wx} position={[wx, 1.96, 0.91]}>
          <Box p={[0, 0, 0]} s={[0.62, 0.62, 0.08]} c="#FFF8EE" />
          <Box p={[0, 0, 0.05]} s={[0.48, 0.48, 0.04]} c="#FFE49E" e="#F59E0B" ei={0.85} />
          <Box p={[0, 0, 0.08]} s={[0.06, 0.48, 0.03]} c="#FFF8EE" />
          <Box p={[0, 0, 0.08]} s={[0.48, 0.06, 0.03]} c="#FFF8EE" />
        </group>
      ))}
      {/* Downstairs flanking window */}
      <group position={[0.78, 0.86, 0.91]}>
        <Box p={[0, 0, 0]} s={[0.56, 0.56, 0.08]} c="#FFF8EE" />
        <Box p={[0, 0, 0.05]} s={[0.42, 0.42, 0.04]} c="#FFE49E" e="#F59E0B" ei={0.85} />
      </group>

      {/* Dark eerie interior doorway recess + HINGED FRONT DOOR that swings open by itself! */}
      <group position={[-0.36, 0.78, 0.90]}>
        <Box p={[0, 0, -0.02]} s={[0.74, 1.18, 0.08]} c="#FFF8EE" />
        {/* Dark doorway opening behind the door */}
        <Box p={[0, -0.03, 0.01]} s={[0.58, 1.04, 0.04]} c="#120E10" />
        {/* Hinged door leaf pivoted on left edge (-0.29) swinging OUTWARD (+Y rotation) */}
        <group position={[-0.29, -0.03, 0.05]} rotation={[0, -openU * 1.95, 0]}>
          <Box p={[0.29, 0, 0]} s={[0.58, 1.04, 0.08]} c="#2E7D87" shadow />
          <Ball p={[0.48, -0.04, 0.06]} rad={0.055} c="#F5C43D" rough={0.3} />
        </group>
      </group>

      {/* Small "NEXT PRIZE" ribbon tag resting against front corner */}
      <Panel p={[0.85, 0.42, 1.18]} r={[-0.22, -0.18, 0]} w={1.08} h={0.3} map={tag} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// 14. LooseShoes (bully's normal-sized sneakers left loose as he shrinks in b20!)
// ---------------------------------------------------------------------------
export const LooseShoes: React.FC = () => (
  <group>
    {[-0.56, 0.56].map((sx, i) => (
      <group key={i} position={[sx, 0, 0.12]} rotation={[0, i === 0 ? 0.14 : -0.16, 0]}>
        {/* Chunky dark-slate sneaker with white rubber sole & empty ankle opening */}
        <RoundedBox position={[0, 0.14, 0]} args={[1.02, 0.26, 1.56]} radius={0.06} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#F1F5F9" roughness={0.6} />
        </RoundedBox>
        <RoundedBox position={[0, 0.44, 0.04]} args={[0.98, 0.46, 1.44]} radius={0.09} smoothness={2} castShadow>
          <meshStandardMaterial color="#334155" roughness={0.7} />
        </RoundedBox>
        <Box p={[0, 0.69, -0.12]} s={[0.74, 0.08, 0.86]} c="#0F172A" />
        {/* White laces */}
        <Box p={[0, 0.62, 0.36]} s={[0.52, 0.07, 0.34]} c="#F8FAFC" />
      </group>
    ))}
  </group>
);
