import * as THREE from 'three';
import {
  addBench,
  addBox,
  addCar,
  addCyl,
  addDoor,
  addLanternPost,
  addOakTree,
  addR6Character,
  addSchoolBus,
  addWindow,
  createMapContext,
  disposeMap,
  MapContext,
  V3,
} from './kit';
import { BuiltProceduralMap, CameraSpot } from './buildSenjaTerrace';
import { createTextureSet } from './textures';

export const DOWNTOWN_SPOTS: CameraSpot[] = [
  { id: 'downtown', label: 'Senja Metro Avenue', pos: [15.5, 6.8, 26], target: [0, 8.0, -52], fov: 50 },
  { id: 'plaza', label: 'Festival Senja Plaza', pos: [-42, 8.8, -36], target: [-42, 5.5, -86], fov: 52 },
  { id: 'downtown_overview', label: 'Downtown Overview (Aerial)', pos: [0, 68, 72], target: [-10, 10, -95], fov: 50 },
];

interface UrbanBlockSpec {
  z: number;
  x: number;
  rotY: number;
  w: number;
  h: number;
  wall: string;
  trim: string;
  shop: string;
  awning: [string, string];
  signBg: string;
  signFg: string;
  bladeColor: string;
}

function buildUrbanBlock(ctx: MapContext, s: UrbanBlockSpec, idx: number) {
  const g = new THREE.Group();
  g.position.set(s.x, 0.25, s.z);
  g.rotation.y = s.rotY;
  ctx.root.add(g);

  const d = 15;
  const wallMat = ctx.texMat(`dt-w:${idx}`, ctx.tex.stucco(s.wall, 2, 3), { roughness: 0.82 });
  const trimMat = ctx.solidMat(s.trim, { roughness: 0.72 });
  const roofMat = ctx.solidMat('#334155', { roughness: 0.85 });
  const awnMat = ctx.texMat(`dt-a:${idx}`, ctx.tex.awningStripe(s.awning[0], s.awning[1], 4));
  const signMat = ctx.texMat(`dt-s:${idx}`, ctx.tex.signText(s.shop, s.signBg, s.signFg), { roughness: 0.45 });
  const bladeMat = ctx.mat(`dt-b:${idx}`, () => {
    const m = new THREE.MeshStandardMaterial({
      color: s.bladeColor,
      emissive: s.bladeColor,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });
    ctx.nightEmissives.push({ mat: m, kind: 'aqua' });
    return m;
  });

  // Ground plinth + main multi-story mass + cornice + parapet (1F=11.4, upper=6.5)
  addBox(g, [s.w, s.h, d], [0, s.h / 2, 0], wallMat);
  addBox(g, [s.w + 0.5, 0.65, d + 0.5], [0, 11.4, 0], trimMat);
  addBox(g, [s.w + 0.6, 0.8, d + 0.6], [0, s.h, 0], trimMat);
  addBox(g, [s.w - 0.8, 0.7, d - 0.8], [0, s.h + 0.75, 0], roofMat);

  // Storefront facing +Z local (toward the Avenue, door 4.0 x 7.4, sill at 3.0)
  addDoor(g, ctx, [-s.w * 0.25, 0, d / 2 + 0.04], 0, s.signBg, '#F8FAFC', 4.0, 7.4);
  addWindow(g, ctx, Math.min(6.4, s.w * 0.36), 3.6, [s.w * 0.2, 4.8, d / 2 + 0.04], 0, '#F8FAFC');
  addBox(g, [s.w - 1.4, 0.38, 2.7], [0, 8.2, d / 2 + 1.3], awnMat, { rot: [0.32, 0, 0] });
  addBox(g, [Math.min(10.5, s.w - 2.4), 1.45, 0.24], [0, 9.85, d / 2 + 0.18], signMat);

  // Framed vertical glowing neon blade sign projecting toward avenue
  const steelMat = ctx.solidMat('#1E293B', { roughness: 0.5, metalness: 0.5 });
  addBox(g, [0.3, 0.25, 0.9], [s.w * 0.42, 16.8, d / 2 + 0.45], steelMat);
  addBox(g, [0.3, 0.25, 0.9], [s.w * 0.42, 12.8, d / 2 + 0.45], steelMat);
  addBox(g, [0.46, 5.0, 1.3], [s.w * 0.42, 14.8, d / 2 + 1.05], steelMat);
  addBox(g, [0.54, 4.4, 0.96], [s.w * 0.42, 14.8, d / 2 + 1.05], bladeMat, { cast: false });

  // Upper floor windows (every 6.5 studs above 1F)
  const floors = Math.max(1, Math.floor((s.h - 12.6) / 6.5));
  const cols = s.w >= 18 ? [-5.4, 0, 5.4] : [-4.0, 0, 4.0];
  for (let f = 0; f < floors; f++) {
    const wy = 15.2 + f * 6.5;
    for (const wx of cols) {
      addWindow(g, ctx, 2.5, 3.0, [wx, wy, d / 2 + 0.04], 0, s.trim);
    }
    if (s.x < 0 && (s.z === -20 || s.z === -122)) {
      const sideSign = s.z === -20 ? -1 : 1;
      for (const sz of [-3.4, 3.4]) {
        addWindow(g, ctx, 2.4, 2.8, [sideSign * (s.w / 2 + 0.04), wy, sz], sideSign * (Math.PI / 2), s.trim);
      }
    }
  }
}

function buildSkylineTowers(ctx: MapContext) {
  const glassMat = ctx.mat('dt-tower-glass', () => {
    const m = new THREE.MeshStandardMaterial({
      color: '#3B82A6',
      emissive: '#38BDF8',
      emissiveIntensity: 0.15,
      roughness: 0.22,
      metalness: 0.45,
    });
    ctx.nightEmissives.push({ mat: m, kind: 'window' });
    return m;
  });
  const brassMat = ctx.solidMat('#D4A359', { roughness: 0.4, metalness: 0.55 });
  const baseMat = ctx.solidMat('#334155', { roughness: 0.78 });

  const towers: Array<[number, number, number, number, number]> = [
    [-48, -196, 18, 18, 40],
    [-22, -204, 20, 20, 48],
    [0, -210, 22, 22, 56],
    [24, -202, 19, 19, 45],
    [50, -195, 18, 18, 38],
  ];
  for (const [tx, tz, w, d, h] of towers) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    ctx.root.add(tg);
    addBox(tg, [w + 2, 7.5, d + 2], [0, 3.75, 0], baseMat);
    addBox(tg, [w, h - 7.5, d], [0, 7.5 + (h - 7.5) / 2, 0], glassMat);
    // Brass corner mullions + horizontal floor bands
    for (const sx of [-w / 2, w / 2]) {
      for (const sz of [-d / 2, d / 2]) {
        addBox(tg, [0.9, h, 0.9], [sx, h / 2, sz], brassMat);
      }
    }
    for (let y = 12; y < h; y += 6.5) {
      addBox(tg, [w + 0.5, 0.45, d + 0.5], [0, y, 0], brassMat);
    }
    // Crown setback + spire
    addBox(tg, [w * 0.62, 5.5, d * 0.62], [0, h + 2.75, 0], baseMat);
    addCyl(tg, 0.12, 0.45, 7.0, [0, h + 9.0, 0], brassMat, { segs: 8 });
  }
}

function buildFestivalPlaza(ctx: MapContext) {
  const g = new THREE.Group();
  ctx.root.add(g);

  const stoneMat = ctx.texMat('plz-stone', ctx.tex.limestone, { color: '#EBE2D0' });
  const stageMat = ctx.solidMat('#262B36', { roughness: 0.65 });
  const woodMat = ctx.texMat('plz-wood', ctx.tex.planks);
  const fWater = ctx.texMat('plz-water', ctx.tex.water, { roughness: 0.2 });
  const bannerMat = ctx.texMat('plz-banner', ctx.tex.signText('FESTIVAL SENJA', '#7C2D12', '#FFE6BA'));
  const spotMat = ctx.mat('plz-spot', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#FFF4C2', emissive: '#F5A623', emissiveIntensity: 1.2 });
    ctx.nightEmissives.push({ mat: m, kind: 'lamp' });
    return m;
  });

  // Plaza paved square (x in [-67, -19], z in [-102, -52], y = 0.25)
  addBox(g, [48, 0.5, 50], [-43, 0.0, -77], stoneMat);

  // Central Plaza Fountain at (-42, 0.25, -77)
  const ftn = new THREE.Group();
  ftn.position.set(-42, 0.25, -77);
  g.add(ftn);
  const fStone = ctx.solidMat('#F5EFE4', { roughness: 0.75 });
  addCyl(ftn, 6.2, 6.6, 0.9, [0, 0.45, 0], fStone, { segs: 16 });
  addCyl(ftn, 5.5, 5.5, 0.18, [0, 0.99, 0], fWater, { segs: 16, cast: false });
  addCyl(ftn, 1.1, 1.5, 2.22, [0, 2.19, 0], fStone, { segs: 12 });
  addCyl(ftn, 2.4, 1.8, 0.6, [0, 3.6, 0], fStone, { segs: 14 });
  addCyl(ftn, 2.0, 2.0, 0.14, [0, 3.97, 0], fWater, { segs: 14, cast: false });
  const spray = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 8, 24), fWater);
  spray.rotation.x = Math.PI / 2;
  spray.position.set(0, 1.18, 0);
  spray.castShadow = false;
  ftn.add(spray);
  ctx.animators.push((_, t) => {
    const s = 1 + Math.sin(t * 2.4) * 0.14;
    spray.scale.set(s, s, 1);
  });

  // Concert stage at (-42, 0.25, -96)
  const stg = new THREE.Group();
  stg.position.set(-42, 0.25, -96);
  g.add(stg);
  addBox(stg, [22, 1.4, 9], [0, 0.7, 0], stageMat);
  addBox(stg, [21, 0.2, 8.2], [0, 1.5, 0], woodMat);
  for (const sx of [-10, 10]) {
    addBox(stg, [0.9, 8.4, 0.9], [sx, 5.8, -3.4], stageMat);
    addBox(stg, [2.2, 3.4, 1.8], [sx * 0.85, 3.3, 2.2], stageMat);
  }
  addBox(stg, [21.2, 1.2, 0.9], [0, 10.2, -3.4], stageMat);
  addBox(stg, [15.5, 3.0, 0.35], [0, 7.8, -3.2], bannerMat);
  for (const lx of [-6, -2, 2, 6]) {
    addBox(stg, [0.8, 0.6, 0.8], [lx, 9.3, -2.8], spotMat, { cast: false });
  }

  // 4 festival market stalls + warm festoon lights + benches + trees
  const stallCols: Array<[string, string]> = [
    ['#E05A47', '#FFF8EE'],
    ['#2E7D87', '#FFF8EE'],
    ['#F5A623', '#FFFDF7'],
    ['#6B4E9B', '#FFF8EE'],
  ];
  const stallPos: Array<[number, number, number]> = [
    [-62, -84, Math.PI / 2],
    [-62, -68, Math.PI / 2],
    [-24, -84, -Math.PI / 2],
    [-24, -68, -Math.PI / 2],
  ];
  stallPos.forEach(([sx, sz, ry], i) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 0.25, sz);
    sg.rotation.y = ry;
    g.add(sg);
    addBox(sg, [6.2, 2.4, 1.8], [0, 1.2, -0.1], woodMat);
    for (const [px, pz] of [[-3.4, -1.3], [3.4, -1.3], [-3.4, 1.7], [3.4, 1.7]]) {
      addBox(sg, [0.3, 5.4, 0.3], [px, 2.7, pz], woodMat);
    }
    const awn = ctx.texMat(`plz-st:${i}`, ctx.tex.awningStripe(stallCols[i][0], stallCols[i][1], 3));
    addBox(sg, [8.2, 0.3, 4.6], [0, 5.55, 0.2], awn, { rot: [0.2, 0, 0] });
  });

  // Festoon poles & connected catenary string-light cables across plaza
  for (const [px, pz] of [[-58, -56], [-26, -56], [-58, -90], [-26, -90]]) {
    addLanternPost(g, ctx, [px, 0.25, pz], 10.0);
  }
  const wireMat = ctx.solidMat('#1E293B', { roughness: 0.6 });
  for (const z of [-56, -90]) {
    const pts: THREE.Vector3[] = [];
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = -58 + u * 32;
      const sag = Math.sin(u * Math.PI) * 1.35;
      const y = 9.75 - sag;
      pts.push(new THREE.Vector3(x, y, z));
      if (i > 0 && i < steps) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), spotMat);
        b.position.set(x, y - 0.16, z);
        b.castShadow = false;
        g.add(b);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const len = a.distanceTo(b);
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 6), wireMat);
      seg.position.copy(mid);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      g.add(seg);
    }
  }

  addBench(g, ctx, [-51, 0.25, -77], Math.PI / 2);
  addBench(g, ctx, [-33, 0.25, -77], -Math.PI / 2);
  addOakTree(g, ctx, [-63, 0.25, -56], 1.15, 0.5, 0);
  addOakTree(g, ctx, [-63, 0.25, -96], 1.2, 1.4, 1);
  addOakTree(g, ctx, [-23, 0.25, -56], 1.05, 2.3, 2);
}

export function buildSenjaDowntown(
  initialSpot: 'downtown' | 'plaza' | 'downtown_overview' = 'downtown',
): BuiltProceduralMap {
  const root = new THREE.Group();
  root.name = 'SenjaDowntown';
  const tex = createTextureSet();
  const ctx = createMapContext(root, tex);

  const grassMat = ctx.texMat('dt-grass', tex.grassStud, { roughness: 0.94 });
  const asphaltMat = ctx.texMat('dt-road', tex.asphalt, { roughness: 0.92 });
  const walkMat = ctx.texMat('dt-walk', tex.limestone, { roughness: 0.85 });
  const whiteMat = ctx.solidMat('#F8FAFC', { roughness: 0.7 });
  const yellowMat = ctx.solidMat('#F5C43D', { roughness: 0.7 });
  const bushMat = ctx.solidMat('#43964D', { roughness: 0.88, flatShading: true });
  const planterMat = ctx.solidMat('#DCD2BD', { roughness: 0.85 });

  // City ground baseplate
  addBox(root, [240, 4, 340], [0, -2.0, -75], grassMat, { cast: false });

  // Grand 4-lane avenue (x in [-11, 11], z in [-220, 70])
  addBox(root, [22, 0.08, 290], [0, 0.0, -75], asphaltMat, { cast: false });

  // Sidewalks (x in [-19, -11] and [11, 19])
  addBox(root, [8, 0.5, 290], [-15, 0.0, -75], walkMat);
  addBox(root, [8, 0.5, 290], [15, 0.0, -75], walkMat);

  // Central planted stone median segments with breaks at 4 crosswalks (z = 12, -45, -105, -165)
  const medianSegs: Array<[number, number]> = [
    [22, 65],
    [-38, 5],
    [-98, -52],
    [-158, -112],
    [-212, -172],
  ];
  for (const [z0, z1] of medianSegs) {
    const len = z1 - z0;
    const zc = (z0 + z1) / 2;
    addBox(root, [2.6, 0.65, len], [0, 0.32, zc], planterMat);
    addBox(root, [1.8, 0.8, len - 1.2], [0, 0.9, zc], bushMat);
    for (let lz = z0 + 10; lz <= z1 - 8; lz += 22) {
      addLanternPost(root, ctx, [0, 0.65, lz], 10.2);
    }
  }

  // Zebra crosswalks & dashed lane markers
  for (const cz of [12, -45, -105, -165]) {
    for (let x = -9.5; x <= 9.5; x += 1.9) {
      if (Math.abs(x) < 1.8) continue;
      addBox(root, [1.0, 0.02, 4.4], [x, 0.06, cz], whiteMat, { cast: false });
    }
  }
  for (let dz = -210; dz <= 60; dz += 12) {
    if ([12, -45, -105, -165].some((cz) => Math.abs(dz - cz) < 5)) continue;
    for (const lx of [-6.0, 6.0]) {
      addBox(root, [0.45, 0.02, 4.8], [lx, 0.055, dz], yellowMat, { cast: false });
    }
  }

  // 14 Mid-Rise Shophouse Blocks flanking East (x = 27) and West (x = -27)
  const blocks: UrbanBlockSpec[] = [
    { x: 27, z: 30, rotY: -Math.PI / 2, w: 18, h: 20, wall: '#F5EEDF', trim: '#FFFFFF', shop: 'KOPI METRO', awning: ['#E05A47', '#FFF8EE'], signBg: '#1F3A3D', signFg: '#FFE6BA', bladeColor: '#F5A623' },
    { x: 27, z: 6, rotY: -Math.PI / 2, w: 17, h: 24, wall: '#CBE5F6', trim: '#F8FAFC', shop: 'BIOSKOP', awning: ['#2E7D87', '#FFFFFF'], signBg: '#1E3A8A', signFg: '#FFFFFF', bladeColor: '#38BDF8' },
    { x: 27, z: -20, rotY: -Math.PI / 2, w: 19, h: 21, wall: '#F6DCA8', trim: '#FFF8EE', shop: 'ROTI KOTA', awning: ['#F5A623', '#FFFDF7'], signBg: '#7C2D12', signFg: '#FFF7E6', bladeColor: '#FBBF24' },
    { x: 27, z: -48, rotY: -Math.PI / 2, w: 17, h: 26, wall: '#E8C5B8', trim: '#FFFFFF', shop: 'RAMEN SENJA', awning: ['#B91C1C', '#FFF8EE'], signBg: '#7F1D1D', signFg: '#FEF08A', bladeColor: '#FB7185' },
    { x: 27, z: -74, rotY: -Math.PI / 2, w: 18, h: 22, wall: '#D7ECD2', trim: '#F8FAFC', shop: 'TOKO BUKU', awning: ['#15803D', '#FFFFFF'], signBg: '#14532D', signFg: '#FFFFFF', bladeColor: '#4ADE80' },
    { x: 27, z: -100, rotY: -Math.PI / 2, w: 18, h: 27, wall: '#E5D6F0', trim: '#FFFFFF', shop: 'ARCADE 88', awning: ['#6D28D9', '#FFF8EE'], signBg: '#312E81', signFg: '#38BDF8', bladeColor: '#A78BFA' },
    { x: 27, z: -128, rotY: -Math.PI / 2, w: 19, h: 24, wall: '#F4C9D2', trim: '#FFF8EE', shop: 'ES KRIM', awning: ['#DB2777', '#FFFFFF'], signBg: '#831843', signFg: '#FFFFFF', bladeColor: '#F472B6' },
    { x: 27, z: -156, rotY: -Math.PI / 2, w: 19, h: 28, wall: '#F5EEDF', trim: '#334155', shop: 'METRO MART', awning: ['#0284C7', '#FFFFFF'], signBg: '#0F172A', signFg: '#38BDF8', bladeColor: '#38BDF8' },

    { x: -27, z: 30, rotY: Math.PI / 2, w: 18, h: 20, wall: '#D7ECD2', trim: '#FFFFFF', shop: 'FLORIST', awning: ['#16A34A', '#FFF8EE'], signBg: '#14532D', signFg: '#FEF3C7', bladeColor: '#4ADE80' },
    { x: -27, z: 6, rotY: Math.PI / 2, w: 18, h: 24, wall: '#F8D9C4', trim: '#FFF8EE', shop: 'MUSIK', awning: ['#D97706', '#FFFDF7'], signBg: '#1E293B', signFg: '#FDE047', bladeColor: '#F5A623' },
    { x: -27, z: -20, rotY: Math.PI / 2, w: 19, h: 21, wall: '#CBE5F6', trim: '#FFFFFF', shop: 'CAFE BIRU', awning: ['#2563EB', '#FFFFFF'], signBg: '#1E3A8A', signFg: '#FFFFFF', bladeColor: '#60A5FA' },
    { x: -27, z: -122, rotY: Math.PI / 2, w: 18, h: 25, wall: '#F6E2B3', trim: '#FFF8EE', shop: 'SUSHI BAR', awning: ['#0F766E', '#FFF8EE'], signBg: '#134E4A', signFg: '#CCFBF1', bladeColor: '#2DD4BF' },
    { x: -27, z: -148, rotY: Math.PI / 2, w: 18, h: 27, wall: '#E5D6F0', trim: '#FFFFFF', shop: 'GALERI', awning: ['#4338CA', '#FFFFFF'], signBg: '#1E1B4B', signFg: '#FFFFFF', bladeColor: '#818CF8' },
    { x: -27, z: -174, rotY: Math.PI / 2, w: 18, h: 29, wall: '#F5EEDF', trim: '#334155', shop: 'HOTEL SENJA', awning: ['#B45309', '#FFF8EE'], signBg: '#451A03', signFg: '#FDE68A', bladeColor: '#F5A623' },
  ];
  blocks.forEach((b, idx) => buildUrbanBlock(ctx, b, idx));

  // Bus stop shelter + sidewalk benches + planters + R6 stage characters
  const shelter = new THREE.Group();
  shelter.position.set(14.5, 0.25, -8);
  root.add(shelter);
  const ironMat = ctx.solidMat('#262B36', { roughness: 0.5, metalness: 0.5 });
  const glassRoof = ctx.solidMat('#93C5FD', { roughness: 0.2, metalness: 0.2 });
  for (const sz of [-3.2, 3.2]) addBox(shelter, [0.22, 6.2, 0.22], [1.2, 3.1, sz], ironMat);
  addBox(shelter, [2.8, 0.16, 7.2], [0.2, 6.28, 0], glassRoof);
  addBox(shelter, [0.16, 4.6, 6.6], [1.3, 3.1, 0], glassRoof, { cast: false });
  addBench(shelter, ctx, [0.2, 0, 0], -Math.PI / 2);

  addR6Character(root, ctx, [14.5, 0.25, 6], 0);
  addR6Character(root, ctx, [-42, 0.25, -62], 0);

  for (const lz of [40, -2, -32, -62, -92, -135, -165]) {
    addLanternPost(root, ctx, [12.0, 0.25, lz], 10.0);
    addLanternPost(root, ctx, [-12.0, 0.25, lz], 10.0);
  }
  for (const [tx, tz] of [
    [12.4, 46], [12.4, -34], [12.4, -86], [12.4, -142],
    [-12.4, 46], [-12.4, -34], [-12.4, -136],
  ] as Array<[number, number]>) {
    addBox(root, [2.2, 0.65, 2.2], [tx, 0.575, tz], planterMat);
    addOakTree(root, ctx, [tx, 0.9, tz], 0.82, tx + tz, Math.abs(tz));
  }

  buildSkylineTowers(ctx);
  buildFestivalPlaza(ctx);

  // Live 4-lane avenue traffic (6 cars + 1 bus)
  const traffic: Array<{ mesh: THREE.Group; speed: number; dir: 1 | -1 }> = [
    { mesh: addCar(root, ctx, '#E05A47', [4.5, 0.04, 18], Math.PI), speed: 18, dir: -1 },
    { mesh: addCar(root, ctx, '#3B82F6', [8.0, 0.04, -30], Math.PI), speed: 14, dir: -1 },
    { mesh: addCar(root, ctx, '#F59E0B', [4.5, 0.04, -120], Math.PI), speed: 20, dir: -1 },
    { mesh: addCar(root, ctx, '#10B981', [-4.5, 0.04, -145], 0), speed: 17, dir: 1 },
    { mesh: addCar(root, ctx, '#8B5CF6', [-8.0, 0.04, -75], 0), speed: 15, dir: 1 },
    { mesh: addCar(root, ctx, '#EC4899', [-4.5, 0.04, 15], 0), speed: 19, dir: 1 },
    { mesh: addSchoolBus(root, ctx, [-8.0, 0.04, -18], 0), speed: 12, dir: 1 },
  ];
  const trafficBase = traffic.map((v) => v.mesh.position.z);
  ctx.animators.push((_, t) => {
    traffic.forEach((v, i) => {
      const z = trafficBase[i] + v.dir * v.speed * t;
      v.mesh.position.z = -185 + ((((z + 185) % 250) + 250) % 250);
    });
  });

  ctx.applyMood('day');
  const orderedSpots = [
    ...DOWNTOWN_SPOTS.filter((s) => s.id === initialSpot),
    ...DOWNTOWN_SPOTS.filter((s) => s.id !== initialSpot),
  ];

  return {
    name: 'Senja Metro (Downtown)',
    root,
    spots: orderedSpots,
    setMood: (mood) => ctx.applyMood(mood),
    update: (dt, elapsed) => {
      for (const fn of ctx.animators) fn(dt, elapsed);
    },
    dispose: () => disposeMap(root, tex),
  };
}
