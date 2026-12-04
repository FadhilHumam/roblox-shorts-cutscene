import React, { useMemo } from 'react';
import * as THREE from 'three';
import { lookForActor } from '../../characters/look';
import { R6Character } from '../../components/R6Character';
import { useStoryFrame } from '../../storyTime';
import { AnimationMode } from '../../types/schema';
import { asphaltTex, Box, cached, canvasTex, Cyl, pavingTex, stripeTex, textTex, V3 } from '../kit';
import { Bench, Bush, Car, Hydrant, RoundTree, SchoolBus, TrashCan } from '../town/props';
import { StudioModel } from '../v4/StudioModel';

/**
 * v5 "Downtown" — a big, busy city avenue that keeps going: an unbroken wall of pastel 3-8 storey blocks with shops
 * and awnings on both sides, glass towers closing the far end, live traffic in four lanes, people walking on the far
 * sidewalk and standing around on the near one, and a festival plaza halfway down for crowd scenes.
 * World: the avenue runs along Z (camera looks down it toward -Z), road x = -8..8, sidewalks to x = +-20, facades at
 * x = +-20. Side streets cross at z = -110 and -230; the plaza opens the west side at z = -150..-190.
 * Locations: downtown (east sidewalk, road on the left), plaza (inside the plaza), downtown_overview (aerial).
 */

type DowntownLocation = 'downtown' | 'plaza' | 'downtown_overview';

const ROAD = 10;
const FACADE = ROAD + 12;
const CROSS = [-120, -300]; // side-street centres
const CROSS_W = 16;
const PLAZA: [number, number] = [-210, -166]; // west side, z range
const Z0 = 90;
const Z1 = -470;

/** Stage of each location in world space + yaw (local -Z = the way the default camera looks). */
export function anchorForV5(location: DowntownLocation): { p: V3; yaw: number } {
  if (location === 'plaza') return { p: [-56, 0.3, (PLAZA[0] + PLAZA[1]) / 2], yaw: Math.PI / 2 };
  if (location === 'downtown_overview') return { p: [0, 0, 0], yaw: 0 };
  return { p: [ROAD + 6, 0.3, 0], yaw: 0 };
}

const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const WALLS = ['#F5EEDF', '#F4C9D2', '#CFE2F3', '#F6E2B3', '#D7ECD2', '#E5D6F0', '#FFFFFF', '#F8D9C4'];
const SHOPS = [
  ['CAFE', '#7C2D12'], ['BAKERY', '#B45309'], ['BOOKS', '#1D4ED8'], ['PIZZA', '#B91C1C'], ['TOYS', '#7C3AED'],
  ['FLOWERS', '#BE185D'], ['SUSHI', '#0F766E'], ['GAMES', '#4338CA'], ['DONUTS', '#DB2777'], ['MUSIC', '#111827'],
  ['SHOES', '#9A3412'], ['ICE CREAM', '#0891B2'], ['PETS', '#15803D'], ['PHONE', '#334155'], ['GYM', '#DC2626'],
];
const AWNINGS = ['#EF4444', '#22C55E', '#3B82F6', '#F59E0B', '#EC4899', '#14B8A6'];

/** One window bay x one floor: frame, sky reflection, sill and a flower box. Seamless when tiled. */
function facadeTex(wall: string, cols: number, floors: number) {
  const base = cached(`dt-facade:${wall}`, () =>
    canvasTex(256, 256, (c) => {
      const r = rng(wall.length * 97 + wall.charCodeAt(2));
      c.fillStyle = wall;
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 260; i++) {
        c.fillStyle = `rgba(0,0,0,${0.015 + r() * 0.025})`;
        c.fillRect(r() * 256, r() * 256, 2 + r() * 6, 2 + r() * 6);
      }
      // floor band
      c.fillStyle = 'rgba(0,0,0,0.08)';
      c.fillRect(0, 244, 256, 12);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.fillRect(0, 240, 256, 4);
      // window
      const x = 62;
      const y = 40;
      const w = 132;
      const h = 150;
      c.fillStyle = '#FFFFFF';
      c.fillRect(x - 10, y - 10, w + 20, h + 20);
      const g = c.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, '#9FD3F7');
      g.addColorStop(0.5, '#5BA8E8');
      g.addColorStop(1, '#2F6FB8');
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(255,255,255,0.45)';
      c.beginPath();
      c.moveTo(x + 20, y + h);
      c.lineTo(x + 70, y);
      c.lineTo(x + 95, y);
      c.lineTo(x + 45, y + h);
      c.fill();
      c.fillStyle = '#FFFFFF';
      c.fillRect(x + w / 2 - 4, y, 8, h);
      c.fillRect(x, y + h * 0.38, w, 7);
      // sill + flower box
      c.fillStyle = '#E5E7EB';
      c.fillRect(x - 16, y + h + 8, w + 32, 10);
      c.fillStyle = '#8B5A2B';
      c.fillRect(x - 6, y + h + 18, w + 12, 20);
      for (let i = 0; i < 9; i++) {
        c.fillStyle = i % 3 === 0 ? '#F472B6' : i % 3 === 1 ? '#22C55E' : '#16A34A';
        c.beginPath();
        c.arc(x + i * 16 + 2, y + h + 16, 9, 0, Math.PI * 2);
        c.fill();
      }
    })
  );
  return cached(`dt-facade:${wall}:${cols}:${floors}`, () => {
    const t = base.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(cols, floors);
    t.needsUpdate = true;
    return t;
  });
}

function glassTex(tint: string, cols: number, rows: number) {
  const base = cached(`dt-glass:${tint}`, () =>
    canvasTex(128, 128, (c) => {
      const g = c.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#BFE3FF');
      g.addColorStop(0.45, tint);
      g.addColorStop(1, '#1E5FB4');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = 'rgba(255,255,255,0.85)';
      c.fillRect(0, 0, 128, 7);
      c.fillRect(0, 0, 5, 128);
      c.fillStyle = 'rgba(255,255,255,0.18)';
      c.fillRect(70, 7, 20, 121);
    })
  );
  return cached(`dt-glass:${tint}:${cols}:${rows}`, () => {
    const t = base.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(cols, rows);
    t.needsUpdate = true;
    return t;
  });
}

function shopTex() {
  return cached('dt-shopfront', () =>
    canvasTex(512, 256, (c) => {
      c.fillStyle = '#F8FAFC';
      c.fillRect(0, 0, 512, 256);
      const g = c.createLinearGradient(0, 40, 0, 256);
      g.addColorStop(0, '#7CC4F2');
      g.addColorStop(1, '#2B6CB0');
      c.fillStyle = g;
      c.fillRect(24, 40, 300, 200);
      c.fillRect(350, 40, 138, 216);
      c.fillStyle = 'rgba(255,255,255,0.4)';
      c.beginPath();
      c.moveTo(60, 240);
      c.lineTo(150, 40);
      c.lineTo(190, 40);
      c.lineTo(100, 240);
      c.fill();
      c.fillStyle = '#F8FAFC';
      c.fillRect(170, 40, 8, 200);
      c.fillStyle = '#E2E8F0';
      c.fillRect(410, 150, 16, 6);
    })
  );
}

interface Block {
  z: number; // centre along the avenue
  w: number; // width along the avenue
  d: number; // depth away from the road
  floors: number;
  wall: string;
  shop: number;
  awning: string;
  roof: boolean;
}

/** The unbroken building rows: widths 12-22, 3-8 floors, never in a crossing or the plaza. */
function makeRow(seed: number, west: boolean): Block[] {
  const r = rng(seed);
  const out: Block[] = [];
  let z = Z0;
  while (z > Z1) {
    const w = 16 + Math.floor(r() * 12);
    const zc = z - w / 2;
    const gap = CROSS.some((c) => Math.abs(zc - c) < CROSS_W / 2 + w / 2) || (west && zc > PLAZA[0] - w / 2 && zc < PLAZA[1] + w / 2);
    if (!gap)
      out.push({
        z: zc,
        w: w - 0.4,
        d: 20 + r() * 8,
        floors: 5 + Math.floor(r() * 6),
        wall: WALLS[Math.floor(r() * WALLS.length)],
        shop: Math.floor(r() * SHOPS.length),
        awning: AWNINGS[Math.floor(r() * AWNINGS.length)],
        roof: r() < 0.5,
      });
    z -= gap ? 4 : w;
  }
  return out;
}

const GROUND = 7.5;
const FLOOR = 6;

const Building: React.FC<{ b: Block; west: boolean; night: boolean }> = ({ b, west, night }) => {
  const s = west ? -1 : 1; // facade faces the road: east row faces -X, west row +X
  const h = b.floors * FLOOR;
  const cols = Math.max(2, Math.round(b.w / 5));
  const mats = useMemo(() => {
    const f = new THREE.MeshStandardMaterial({ map: facadeTex(b.wall, cols, b.floors), roughness: 0.75 });
    const side = new THREE.MeshStandardMaterial({ map: facadeTex(b.wall, Math.max(2, Math.round(b.d / 5)), b.floors), roughness: 0.75 });
    const top = new THREE.MeshStandardMaterial({ color: '#9CA3AF', roughness: 0.9 });
    // box faces: +x, -x, +y, -y, +z, -z; the road-facing side is x = -s
    return s > 0 ? [side, f, top, top, side, side] : [f, side, top, top, side, side];
  }, [b.wall, b.d, b.floors, cols, s]);
  const [name, signC] = SHOPS[b.shop];
  const sign = textTex([{ text: name, color: '#FFFFFF', size: 120 }], { w: 1024, h: 220, bg: signC, radius: 40 });
  const fx = s * (FACADE + b.d / 2);
  const front = s * FACADE; // facade plane
  const rot: V3 = [0, -s * Math.PI / 2, 0]; // local +Z (shopfront) toward the road
  return (
    <group>
      <mesh position={[fx, GROUND + h / 2, b.z]} material={mats} castShadow receiveShadow>
        <boxGeometry args={[b.d, h, b.w]} />
      </mesh>
      {/* cornice + roof furniture */}
      <Box p={[fx - s * 0.3, GROUND + h + 0.4, b.z]} s={[b.d + 0.8, 0.8, b.w + 0.6]} c="#E5E7EB" />
      {b.roof && <Box p={[fx + s * 2, GROUND + h + 1.6, b.z - b.w * 0.2]} s={[4, 2, 3]} c="#94A3B8" />}
      {/* ground floor: shop with glass front, awning and sign */}
      <Box p={[fx, GROUND / 2, b.z]} s={[b.d, GROUND, b.w]} c={b.wall} />
      <group position={[front - s * 0.05, 0, b.z]} rotation={rot}>
        <mesh position={[0, 2.6, 0.06]}>
          <planeGeometry args={[b.w - 1.6, 4.6]} />
          <meshStandardMaterial map={shopTex()} roughness={0.3} emissive={night ? '#FDE68A' : '#000000'} emissiveIntensity={night ? 0.35 : 0} />
        </mesh>
        <Box p={[0, 5.6, 1.6]} r={[0.32, 0, 0]} s={[b.w - 1, 0.18, 3.2]} map={stripeTex(b.awning, '#FFFFFF', 12)} />
        <mesh position={[0, 7.1, 0.12]}>
          <planeGeometry args={[Math.min(b.w - 3, 9), 1.9]} />
          <meshStandardMaterial map={sign} roughness={0.5} emissive={night ? '#FFFFFF' : '#000000'} emissiveIntensity={night ? 0.4 : 0} />
        </mesh>
      </group>
    </group>
  );
};

const Tower: React.FC<{ p: V3; w: number; h: number; tint: string }> = ({ p, w, h, tint }) => {
  const map = glassTex(tint, Math.round(w / 3), Math.round(h / 4));
  return (
    <group position={p}>
      <Box p={[0, h / 2, 0]} s={[w, h, w]} map={map} rough={0.25} metal={0.1} />
      <Box p={[0, h + 0.6, 0]} s={[w + 0.6, 1.2, w + 0.6]} c="#E2E8F0" />
    </group>
  );
};

const Lamp: React.FC<{ p: V3; west: boolean; night: boolean }> = ({ p, west, night }) => (
  <group position={p} rotation={[0, west ? 0 : Math.PI, 0]}>
    <Cyl p={[0, 4, 0]} rt={0.18} h={8} c="#1F2937" />
    <Box p={[1.4, 7.9, 0]} s={[2.8, 0.22, 0.22]} c="#1F2937" />
    <Box p={[2.6, 7.7, 0]} s={[1.1, 0.3, 0.6]} c="#FEF3C7" e="#FDE68A" ei={night ? 2.2 : 0.15} />
  </group>
);

// ---- traffic: deterministic loops in four lanes (x = -6 / -2 come toward the camera, +2 / +6 drive away) ----
const LANES: Array<{ x: number; dir: 1 | -1; v: number; n: number }> = [
  { x: -7.4, dir: 1, v: 16, n: 8 },
  { x: -2.6, dir: 1, v: 22, n: 6 },
  { x: 2.6, dir: -1, v: 20, n: 6 },
  { x: 7.4, dir: -1, v: 15, n: 8 },
];
const CAR_COLORS = ['#EF4444', '#F8FAFC', '#FACC15', '#3B82F6', '#111827', '#22C55E', '#F97316', '#A855F7', '#94A3B8', '#EC4899'];
const wrap = (v: number, a: number, b: number) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));

const Traffic: React.FC<{ t: number; night: boolean }> = ({ t, night }) => (
  <>
    {LANES.flatMap((l, li) =>
      Array.from({ length: l.n }, (_, i) => {
        const span = Z0 - Z1 + 40;
        const z = wrap((i / l.n) * span + li * 23 + l.dir * l.v * t, Z1 - 20, Z0 + 20);
        const bus = li === 1 && i === 2;
        return bus ? (
          <SchoolBus key={`${li}-${i}`} p={[l.x, 0, z]} r={[0, l.dir > 0 ? 0 : Math.PI, 0]} />
        ) : (
          <Car key={`${li}-${i}`} p={[l.x, 0, z]} r={[0, l.dir > 0 ? 0 : Math.PI, 0]} c={CAR_COLORS[(li * 7 + i * 3) % CAR_COLORS.length]} night={night} />
        );
      })
    )}
  </>
);

// ---- people: walkers on the far (west) sidewalk loop the whole avenue; the near (east) sidewalk has people standing
// around in front of the shops beyond the stage, so nobody walks through the actors or pops into the shot ----
const PEOPLE = ['schoolboy', 'schoolgirl', 'kid_boy', 'kid_girl', 'nerd', 'cool_kid', 'teen_girl', 'noob', 'guest', 'mom', 'teacher', 'builderman', 'bacon'];
const WALKERS = Array.from({ length: 16 }, (_, i) => ({
  x: -ROAD - 3 - (i % 3) * 3,
  dir: (i % 2 ? 1 : -1) as 1 | -1,
  v: 4.2 + (i % 4) * 0.5,
  z0: (i / 16) * (Z0 - Z1),
  look: PEOPLE[(i * 5) % PEOPLE.length],
}));
const STANDERS: Array<{ p: V3; ry: number; anim: AnimationMode; look: string }> = [
  { p: [ROAD + 9.5, 0.3, -34], ry: -1.2, anim: 'talk', look: 'teen_girl' },
  { p: [ROAD + 7, 0.3, -36.5], ry: 0.9, anim: 'idle', look: 'cool_kid' },
  { p: [ROAD + 10, 0.3, -58], ry: -Math.PI / 2, anim: 'idle', look: 'mom' },
  { p: [ROAD + 8, 0.3, -80], ry: Math.PI, anim: 'wave', look: 'kid_boy' },
  { p: [ROAD + 7, 0.3, -100], ry: 0.4, anim: 'talk', look: 'nerd' },
  { p: [ROAD + 9.6, 0.3, -102], ry: -2.4, anim: 'idle', look: 'schoolgirl' },
];

const People: React.FC<{ t: number }> = ({ t }) => {
  const looks = useMemo(() => Object.fromEntries(PEOPLE.map((p) => [p, lookForActor(p)])), []);
  return (
    <>
      {WALKERS.map((w, i) => {
        const dist = w.v * t;
        const z = wrap(w.z0 + w.dir * dist, Z1, Z0);
        return (
          <R6Character
            key={`w${i}`}
            actorId={`walker${i}`}
            look={looks[w.look]}
            position={[w.x, 0.3, z]}
            rotationY={w.dir > 0 ? 0 : Math.PI}
            anim="walk"
            gaitDistance={dist}
            expression="smile"
          />
        );
      })}
      {STANDERS.map((s, i) => (
        <R6Character key={`s${i}`} actorId={`stander${i}`} look={looks[s.look]} position={s.p} rotationY={s.ry} anim={s.anim} expression="smile" />
      ))}
    </>
  );
};

const Plaza: React.FC<{ night: boolean }> = ({ night }) => {
  const zc = (PLAZA[0] + PLAZA[1]) / 2;
  const tiles = useMemo(() => pavingTex('#E7E2D6', 18, 14), []);
  const banner = textTex([{ text: 'CITY FESTIVAL', color: '#FFFFFF', size: 130 }], { w: 1024, h: 220, bg: '#2563EB', radius: 30 });
  return (
    <group>
      <Box p={[-FACADE - 36, 0.16, zc]} s={[72, 0.3, PLAZA[1] - PLAZA[0]]} c="#FFFFFF" map={tiles} />
      {/* fountain */}
      <Cyl p={[-59.5, 0.8, zc]} rt={7} h={1.0} c="#CBD5E1" />
      <Cyl p={[-59.5, 0.95, zc]} rt={6.3} h={1.0} c="#38BDF8" e="#7DD3FC" ei={0.2} />
      <Cyl p={[-59.5, 2.6, zc]} rt={0.9} h={3.4} c="#E2E8F0" />
      <Cyl p={[-59.5, 4.4, zc]} rt={2.6} h={0.5} c="#CBD5E1" />
      {/* stage + banner at the back of the plaza */}
      <Box p={[-89.5, 1.0, zc]} s={[8, 2, 22]} c="#F8FAFC" />
      <Box p={[-93.875, 7, zc]} s={[0.6, 12, 24]} c="#1E293B" />
      <mesh position={[-93.375, 10.5, zc]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[18, 3.9]} />
        <meshStandardMaterial map={banner} emissive={night ? '#FFFFFF' : '#000000'} emissiveIntensity={night ? 0.3 : 0} />
      </mesh>
      {[-1, 1].map((k) => (
        <React.Fragment key={k}>
          <RoundTree p={[-37, 0.3, zc + k * 15]} scale={1.3} />
          <RoundTree p={[-79.5, 0.3, zc + k * 15]} scale={1.4} leaf="#16A34A" />
          <Bench p={[-59.5, 0.3, zc + k * 10]} r={[0, k > 0 ? Math.PI : 0, 0]} />
          <StudioModel name="kenney/stall-red" position={[-74.5, 0.3, zc + k * 12]} rotationY={Math.PI / 2} scale={2.5} />
          <StudioModel name="kenney/banner-green" position={[-47, 0.3, zc + k * 18]} rotationY={Math.PI / 2} scale={2.5} />
        </React.Fragment>
      ))}
      {/* the plaza is backed by buildings, so it stays a closed square */}
      <Box p={[-114.5, 30, zc]} s={[24, 60, PLAZA[1] - PLAZA[0] + 20]} map={facadeTex('#F4C9D2', 8, 9)} />
    </group>
  );
};

export const DowntownMap: React.FC<{ night?: boolean; t: number }> = ({ night = false, t }) => {
  const east = useMemo(() => makeRow(11, false), []);
  const west = useMemo(() => makeRow(29, true), []);
  const road = useMemo(() => asphaltTex('#3B414B', 2, 60), []);
  const crossRoad = useMemo(() => asphaltTex('#3B414B', 30, 2), []);
  const walk = useMemo(() => pavingTex('#ECEAE4', 3, 60), []);
  const len = Z0 - Z1 + 60;
  const zm = (Z0 + Z1) / 2;
  const dashes = useMemo(() => Array.from({ length: 80 }, (_, i) => Z0 - i * 8), []);
  const furniture = useMemo(() => Array.from({ length: 26 }, (_, i) => Z0 - 6 - i * 22).filter((z) => !CROSS.some((c) => Math.abs(z - c) < 12)), []);
  // the downtown stage (east sidewalk, z = -30..40) keeps its curb clear so no tree or lamp stands in front of a camera
  const clear = (z: number) => z > -30 && z < 40;
  const towers = useMemo(() => {
    const r = rng(7);
    const out: Array<{ p: V3; w: number; h: number; tint: string }> = [];
    // a skyline wall closing the avenue + towers rising behind both rows
    for (let i = 0; i < 9; i++) out.push({ p: [-110 + i * 27 + r() * 4, 0, Z1 - 30 - r() * 40], w: 24 + r() * 12, h: 120 + r() * 110, tint: r() < 0.5 ? '#3B82F6' : '#2563EB' });
    for (let i = 0; i < 20; i++) {
      const side = i % 2 ? 1 : -1;
      const tw = { p: [side * (75 + r() * 35), 0, Z0 - 40 - i * 28] as V3, w: 20 + r() * 12, h: 80 + r() * 100, tint: r() < 0.5 ? '#60A5FA' : '#3B82F6' };
      // the plaza's back wall stands there; a tower would crowd the square
      if (!(side < 0 && tw.p[2] > PLAZA[0] - 30 && tw.p[2] < PLAZA[1] + 30)) out.push(tw);
    }
    return out;
  }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, zm]} receiveShadow>
        <planeGeometry args={[400, len + 200]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.9} />
      </mesh>
      {/* avenue, curbs, sidewalks, lane paint */}
      <Box p={[0, 0.02, zm]} s={[ROAD * 2, 0.1, len]} c="#FFFFFF" map={road} />
      {[-1, 1].map((s) => (
        <React.Fragment key={s}>
          <Box p={[s * (ROAD + 6), 0.15, zm]} s={[12, 0.3, len]} c="#FFFFFF" map={walk} />
          <Box p={[s * (ROAD + 0.2), 0.17, zm]} s={[0.4, 0.34, len]} c="#F1F5F9" />
        </React.Fragment>
      ))}
      <Box p={[-0.25, 0.08, zm]} s={[0.22, 0.02, len]} c="#FACC15" />
      <Box p={[0.25, 0.08, zm]} s={[0.22, 0.02, len]} c="#FACC15" />
      {dashes.map((z) => (
        <React.Fragment key={z}>
          <Box p={[-5, 0.08, z]} s={[0.25, 0.02, 3.6]} c="#F8FAFC" />
          <Box p={[5, 0.08, z]} s={[0.25, 0.02, 3.6]} c="#F8FAFC" />
        </React.Fragment>
      ))}
      {/* side streets + zebra crossings */}
      {CROSS.map((c) => (
        <React.Fragment key={c}>
          <Box p={[0, 0.03, c]} s={[300, 0.1, CROSS_W]} c="#FFFFFF" map={crossRoad} />
          {[-1, 1].map((k) =>
            Array.from({ length: 9 }, (_, i) => (
              <Box key={`${k}${i}`} p={[-8 + i * 2, 0.09, c + k * (CROSS_W / 2 + 2)]} s={[1.1, 0.02, 3]} c="#F8FAFC" />
            ))
          )}
        </React.Fragment>
      ))}

      {east.map((b, i) => <Building key={`e${i}`} b={b} west={false} night={night} />)}
      {west.map((b, i) => <Building key={`w${i}`} b={b} west night={night} />)}
      {towers.map((tw, i) => <Tower key={i} {...tw} />)}

      {/* street furniture on both curbs: lamps over the road, trees between them, bins / hydrants / benches */}
      {furniture.map((z, i) => (
        <React.Fragment key={z}>
          {!clear(z) && <Lamp p={[ROAD + 1.2, 0.3, z]} west={false} night={night} />}
          <Lamp p={[-ROAD - 1.2, 0.3, z - 11]} west night={night} />
          {!clear(z - 11) && <RoundTree p={[ROAD + 1.8, 0.3, z - 11]} scale={1.05} leaf={i % 2 ? '#22C55E' : '#16A34A'} />}
          <RoundTree p={[-ROAD - 1.8, 0.3, z]} scale={1.05} leaf={i % 2 ? '#16A34A' : '#22C55E'} />
          {i % 3 === 0 && !clear(z - 5) && <Hydrant p={[ROAD + 1.4, 0.3, z - 5]} />}
          {i % 3 === 1 && <TrashCan p={[-ROAD - 1.4, 0.3, z + 5]} c="#1D4ED8" />}
          {i % 4 === 2 && !clear(z - 4) && <Bench p={[FACADE - 1.6, 0.3, z - 4]} r={[0, -Math.PI / 2, 0]} c="#0F766E" />}
          {i % 4 === 0 && <Bush p={[-FACADE + 1.4, 0.3, z - 6]} scale={0.8} flowers="#F472B6" />}
        </React.Fragment>
      ))}

      <Plaza night={night} />
      <Traffic t={t} night={night} />
      <People t={t} />
    </group>
  );
};

export const DowntownV5: React.FC<{ location: DowntownLocation; night?: boolean }> = ({ location, night = false }) => {
  const frame = useStoryFrame();
  const { rot, pos } = useMemo(() => {
    const a = anchorForV5(location);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a.yaw);
    const p = new THREE.Vector3(...a.p).applyQuaternion(q).multiplyScalar(-1);
    return { rot: -a.yaw, pos: [p.x, p.y, p.z] as V3 };
  }, [location]);
  return (
    <group rotation={[0, rot, 0]} position={pos}>
      <DowntownMap night={night} t={frame / 30} />
    </group>
  );
};
