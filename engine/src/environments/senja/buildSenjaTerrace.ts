import * as THREE from 'three';
import {
  buildClocktower,
  buildHeroHouse,
  buildHilltopPavilion,
  buildHilltopWindmill,
  buildParkAndPlayground,
  buildSchool,
  buildShophouses,
  buildWaterfrontMarket,
} from './buildings';
import {
  addBench,
  addBox,
  addCar,
  addCyl,
  addCypressTree,
  addLanternPost,
  addOakTree,
  addPalmTree,
  addR6Character,
  addRowboat,
  createMapContext,
  disposeMap,
  MapContext,
  MapMood,
  V3,
} from './kit';
import { createTextureSet } from './textures';

export type { MapMood } from './kit';

export interface CameraSpot {
  id: string;
  label: string;
  pos: V3;
  target: V3;
  fov?: number;
}

export interface BuiltProceduralMap {
  name: string;
  root: THREE.Group;
  spots: CameraSpot[];
  setMood: (mood: MapMood) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildTerrainAndHills(ctx: MapContext) {
  const grassMat = ctx.texMat('ground-grass', ctx.tex.grassStud, { roughness: 0.94 });
  const hillMatA = ctx.solidMat('#5BA65B', { roughness: 0.95, flatShading: true });
  const hillMatB = ctx.solidMat('#4D9453', { roughness: 0.95, flatShading: true });

  // Split meadow ground around recessed canal (z in [28, 44]) so water sits below street level
  addBox(ctx.root, [260, 4, 143], [0, -2.0, -43.5], grassMat, { cast: false });
  addBox(ctx.root, [260, 4, 54], [0, -2.0, 71.0], grassMat, { cast: false });

  // Stylized low-poly backdrop hills strictly outside playable town footprint (no enclosing sphere!)
  const hills: Array<[number, number, number, number, number, boolean]> = [
    [-165, -140, 62, 26, 48, false],
    [-80, -155, 76, 34, 52, true],
    [15, -162, 82, 38, 56, false],
    [110, -150, 70, 30, 50, true],
    [172, -85, 58, 24, 54, false],
    [176, 25, 64, 22, 62, true],
    [164, 125, 68, 28, 54, false],
    [45, 145, 80, 24, 48, true],
    [-70, 142, 74, 26, 48, false],
    [-172, 95, 64, 25, 58, true],
    [-175, -20, 60, 24, 56, false],
  ];
  for (const [hx, hz, sx, sy, sz, alt] of hills) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), alt ? hillMatB : hillMatA);
    m.scale.set(sx, sy, sz);
    m.position.set(hx, -4, hz);
    m.receiveShadow = true;
    m.castShadow = false;
    ctx.root.add(m);
  }
}

function buildNorthTerraceAndStairs(ctx: MapContext) {
  const darkSand = ctx.solidMat('#9E7352', { roughness: 0.9 });
  const lightSand = ctx.solidMat('#C89B73', { roughness: 0.88 });
  const grassMat = ctx.texMat('terrace-grass', ctx.tex.grassStud, { roughness: 0.94 });
  const stoneMat = ctx.texMat('terrace-stone', ctx.tex.limestone, { color: '#E6DEC8' });

  // Two-tone sandstone terrace cliff (y = 0..8) with overhanging proud grass lip
  addBox(ctx.root, [230, 3.6, 46], [0, 1.8, -87], darkSand);
  addBox(ctx.root, [230, 4.0, 46], [0, 5.6, -87], lightSand);
  addBox(ctx.root, [231.2, 0.5, 47.2], [0, 7.85, -87], grassMat);

  // Terrace stone walkway linking Clocktower, Pavilion, and Windmill (split N-S spur to avoid coplanar overlap)
  addBox(ctx.root, [132, 0.22, 10], [2, 8.11, -71], stoneMat);
  addBox(ctx.root, [22, 0.22, 12], [0, 8.11, -82], stoneMat);

  // Stone balustrade along cliff rim (opening at x in [-9, 9] for Grand Staircase)
  for (const [bx, bw] of [[-61.5, 105], [61.5, 105]]) {
    addBox(ctx.root, [bw, 1.35, 0.7], [bx, 8.75, -64.2], stoneMat);
  }
  for (let px = -112; px <= 112; px += 12) {
    if (Math.abs(px) < 9.5) continue;
    addBox(ctx.root, [1.1, 2.0, 1.1], [px, 9.0, -64.2], stoneMat);
  }

  // Grand Stone Staircase (x in [-9, 9], z in [-64, -46], 16 steps of 0.5 rise)
  const steps = 16;
  const run = 18 / steps;
  for (let i = 0; i < steps; i++) {
    const h = (i + 1) * 0.5;
    const z = -46 - (i + 0.5) * run;
    addBox(ctx.root, [18, h, run + 0.08], [0, h / 2, z], stoneMat);
  }
  // Stepped cheek walls & top lanterns
  for (const sx of [-9.5, 9.5]) {
    addBox(ctx.root, [1.1, 5.2, 18.6], [sx, 2.6, -55], lightSand);
    addLanternPost(ctx.root, ctx, [sx, 8.0, -64.2]);
    addLanternPost(ctx.root, ctx, [sx, 0.25, -46.2]);
  }
}

function buildStreetsAndPlaza(ctx: MapContext) {
  const asphaltMat = ctx.texMat('road-asphalt', ctx.tex.asphalt, { roughness: 0.92 });
  const paveMat = ctx.texMat('pave-stone', ctx.tex.limestone, { roughness: 0.85 });
  const yellowMat = ctx.solidMat('#F5C43D', { roughness: 0.7 });
  const whiteMat = ctx.solidMat('#F8FAFC', { roughness: 0.7 });
  const planterSoil = ctx.solidMat('#5E432C', { roughness: 0.92 });
  const bushMat = ctx.solidMat('#43964D', { roughness: 0.88, flatShading: true });

  // Main Boulevard (z in [-12, 0])
  addBox(ctx.root, [250, 0.08, 12], [0, 0.0, -6], asphaltMat, { cast: false });
  for (let dx = -114; dx <= 114; dx += 12) {
    addBox(ctx.root, [5.4, 0.02, 0.55], [dx, 0.055, -6], yellowMat, { cast: false });
  }
  // Three zebra crossings
  for (const cx of [-34, 0, 34]) {
    for (let z = -10.4; z <= -1.6; z += 1.75) {
      addBox(ctx.root, [4.2, 0.02, 0.85], [cx, 0.06, z], whiteMat, { cast: false });
    }
  }

  // North & South sidewalks (y = 0.25)
  addBox(ctx.root, [250, 0.5, 4.5], [0, 0.0, -14.25], paveMat);
  addBox(ctx.root, [250, 0.5, 4.5], [0, 0.0, 2.25], paveMat);

  // Central Pedestrian Promenade (x in [-7, 7], z in [4.5, 26.6])
  addBox(ctx.root, [14, 0.5, 22.1], [0, 0.0, 15.55], paveMat);
  for (const [px, pz] of [[-5.6, 10], [5.6, 10], [-5.6, 21], [5.6, 21]]) {
    addBox(ctx.root, [2.2, 0.9, 2.2], [px, 0.7, pz], paveMat);
    addBox(ctx.root, [1.8, 0.2, 1.8], [px, 1.25, pz], planterSoil);
    addBox(ctx.root, [1.5, 0.9, 1.5], [px, 1.8, pz], bushMat);
  }

  // Central Plaza (x in [-24, 24], z in [-46, -16.5], stops flush against north sidewalk)
  addBox(ctx.root, [48, 0.5, 29.5], [0, 0.0, -31.25], paveMat);
  const oct = new THREE.Mesh(
    new THREE.CylinderGeometry(11.5, 11.8, 0.16, 8),
    ctx.solidMat('#D8CBB2', { roughness: 0.82 }),
  );
  oct.position.set(0, 0.33, -30);
  oct.receiveShadow = true;
  ctx.root.add(oct);

  // 3-tier Fountain at (0, 0.41, -30) resting atop octagon deck
  const fountain = new THREE.Group();
  fountain.position.set(0, 0.41, -30);
  ctx.root.add(fountain);
  const fStone = ctx.solidMat('#EFE7D6', { roughness: 0.75 });
  const fWater = ctx.texMat('fountain-water', ctx.tex.water, { roughness: 0.2, metalness: 0.05 });
  addCyl(fountain, 6.2, 6.6, 0.9, [0, 0.45, 0], fStone, { segs: 16 });
  addCyl(fountain, 5.5, 5.5, 0.18, [0, 0.99, 0], fWater, { segs: 16, cast: false });
  addCyl(fountain, 1.2, 1.6, 2.22, [0, 2.19, 0], fStone, { segs: 12 });
  addCyl(fountain, 2.6, 1.9, 0.6, [0, 3.6, 0], fStone, { segs: 14 });
  addCyl(fountain, 2.2, 2.2, 0.14, [0, 3.97, 0], fWater, { segs: 14, cast: false });
  addCyl(fountain, 0.45, 0.7, 1.2, [0, 4.64, 0], fStone, { segs: 10 });
  const plumeMat = ctx.mat('fountain-plume', () => {
    const m = new THREE.MeshStandardMaterial({
      color: '#7CE8F5',
      emissive: '#38BDF8',
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    ctx.nightEmissives.push({ mat: m, kind: 'aqua' });
    return m;
  });
  const plume = addCyl(fountain, 0.16, 0.42, 1.25, [0, 5.86, 0], plumeMat, { segs: 10, cast: false });
  const spray = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 8, 24), fWater);
  spray.rotation.x = Math.PI / 2;
  spray.position.set(0, 1.18, 0);
  spray.castShadow = false;
  fountain.add(spray);
  ctx.animators.push((_, t) => {
    const s = 1 + Math.sin(t * 2.6) * 0.14;
    spray.scale.set(s, s, 1);
    plume.scale.set(1, 0.92 + Math.sin(t * 4.0) * 0.12, 1);
  });

  // Plaza benches & lanterns
  for (const [bx, bz, ry] of [
    [-14, -30, Math.PI / 2],
    [14, -30, -Math.PI / 2],
    [-12, -20, Math.PI * 0.75],
    [12, -20, -Math.PI * 0.75],
  ] as Array<[number, number, number]>) {
    addBench(ctx.root, ctx, [bx, 0.25, bz], ry);
  }
  for (const [lx, lz] of [
    [-19, -42], [19, -42], [-19, -18], [19, -18],
    [-40, -13], [-16, -13], [16, -13], [46, -13],
    [-40, 1.5], [-16, 1.5], [16, 1.5], [46, 1.5],
  ]) {
    addLanternPost(ctx.root, ctx, [lx, 0.25, lz]);
  }
}

function buildCanalAndBridges(ctx: MapContext) {
  const stoneMat = ctx.texMat('canal-stone', ctx.tex.limestone, { color: '#DCD2BC' });
  const bedMat = ctx.solidMat('#2C5E68', { roughness: 0.95 });
  const waterMat = ctx.texMat('canal-water', ctx.tex.water, { roughness: 0.18, metalness: 0.08 });
  const woodMat = ctx.texMat('canal-wood', ctx.tex.planks);
  const ironMat = ctx.solidMat('#262B36', { roughness: 0.55, metalness: 0.45 });

  // Recessed canal bed & embankments (z in [28, 44])
  addBox(ctx.root, [260, 0.8, 18], [0, -3.8, 36], bedMat, { cast: false });
  addBox(ctx.root, [260, 4.2, 1.4], [0, -1.6, 27.3], stoneMat);
  addBox(ctx.root, [260, 4.2, 1.4], [0, -1.6, 44.7], stoneMat);

  // Flowing water surface
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(260, 16), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.set(0, -1.2, 36);
  waterPlane.receiveShadow = true;
  ctx.root.add(waterPlane);
  ctx.animators.push((_, t) => {
    ctx.tex.water.offset.x = (t * 0.06) % 1;
  });

  // Canal bank railings leaving openings at central bridge [-6..6], east footbridge [60.5..67.5], dock [-30..-18]
  const railSegs: Array<[number, number, number]> = [
    [-70, 27.3, 120],
    [33.25, 27.3, 54.5],
    [98, 27.3, 61],
    [-80, 44.7, 100],
    [-12, 44.7, 12],
    [33.25, 44.7, 54.5],
    [98, 44.7, 61],
  ];
  for (const [rx, rz, rw] of railSegs) {
    addBox(ctx.root, [rw, 0.14, 0.2], [rx, 1.35, rz], ironMat);
    for (let px = rx - rw / 2 + 2; px <= rx + rw / 2 - 2; px += 8) {
      addBox(ctx.root, [0.22, 0.9, 0.22], [px, 0.95, rz], ironMat);
    }
  }

  // Central Arched Stone Bridge (x = 0, width 12)
  const bridge = new THREE.Group();
  bridge.position.set(0, 0, 36);
  ctx.root.add(bridge);
  for (let i = -3; i <= 3; i++) {
    const z = i * 2.55;
    const archY = 1.15 * Math.cos((i / 3.4) * (Math.PI / 2));
    addBox(bridge, [12, 0.65, 2.7], [0, 0.3 + archY, z], stoneMat);
    for (const sx of [-5.7, 5.7]) {
      addBox(bridge, [0.65, 1.25, 2.7], [sx, 1.2 + archY, z], stoneMat);
    }
  }
  for (const sx of [-5.7, 5.7]) {
    addBox(bridge, [0.8, 3.6, 2.4], [sx, 0.6, -7.8], stoneMat);
    addBox(bridge, [0.8, 3.6, 2.4], [sx, 0.6, 7.8], stoneMat);
    addLanternPost(bridge, ctx, [sx, 2.4, -7.8], 4.8);
    addLanternPost(bridge, ctx, [sx, 2.4, 7.8], 4.8);
  }

  // East Timber Footbridge (x = +64, width 7)
  addBox(ctx.root, [7, 0.45, 19], [64, 0.65, 36], woodMat);
  for (const sx of [60.7, 67.3]) {
    addBox(ctx.root, [0.28, 1.2, 19], [sx, 1.45, 36], woodMat);
  }

  // Wooden boat dock + 3 gently bobbing rowboats
  addBox(ctx.root, [12, 0.4, 5.5], [-24, -0.35, 42], woodMat);
  for (const px of [-29.2, -18.8]) addCyl(ctx.root, 0.25, 0.28, 3.6, [px, -1.6, 39.8], woodMat, { segs: 8 });
  const boats: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
  for (const [bx, bz, ry, col, ph] of [
    [-24, 36.2, Math.PI * 0.48, '#E05A47', 0],
    [-46, 35.0, Math.PI * 0.52, '#F5A623', 2.1],
    [34, 36.5, -Math.PI * 0.5, '#2E7D87', 4.0],
  ] as Array<[number, number, number, string, number]>) {
    const rb = addRowboat(ctx.root, ctx, col, [bx, -1.25, bz], ry);
    boats.push({ mesh: rb, baseY: -1.25, phase: ph });
  }
  ctx.animators.push((_, t) => {
    for (const b of boats) {
      b.mesh.position.y = b.baseY + Math.sin(t * 1.8 + b.phase) * 0.08;
      b.mesh.rotation.z = Math.sin(t * 1.4 + b.phase) * 0.03;
    }
  });

  // South Canal Promenade + Waterfront Amphitheatre Steps (x in [-20, 4], z in [54, 68])
  addBox(ctx.root, [14, 0.5, 22], [0, 0.0, 56], stoneMat);
  for (let tier = 0; tier < 4; tier++) {
    addBox(ctx.root, [24, 0.65, 3.2], [-8, 0.32 + tier * 0.65, 55 + tier * 3.4], stoneMat);
  }
}

function buildAmbientTrafficAndClouds(ctx: MapContext) {
  const cars: Array<{ mesh: THREE.Group; speed: number; dir: 1 | -1 }> = [
    { mesh: addCar(ctx.root, ctx, '#E05A47', [-40, 0.04, -3], Math.PI / 2), speed: 15, dir: 1 },
    { mesh: addCar(ctx.root, ctx, '#3B82F6', [60, 0.04, -3], Math.PI / 2), speed: 13, dir: 1 },
    { mesh: addCar(ctx.root, ctx, '#F59E0B', [25, 0.04, -9], -Math.PI / 2), speed: 16, dir: -1 },
  ];

  const cloudMat = ctx.solidMat('#FFFFFF', { roughness: 0.95, flatShading: true });
  const clouds: Array<{ mesh: THREE.Group; speed: number }> = [];
  const cloudSeeds: Array<[number, number, number, number]> = [
    [-85, 72, -65, 1.3],
    [-25, 78, -95, 1.1],
    [45, 70, -55, 1.4],
    [95, 80, -15, 1.0],
    [-65, 74, 25, 1.2],
    [15, 76, 55, 1.25],
    [88, 72, 65, 1.1],
    [-110, 82, -10, 0.95],
  ];
  for (const [cx, cy, cz, sc] of cloudSeeds) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(sc);
    for (const [ox, oy, oz, r] of [
      [0, 0, 0, 5.2],
      [-4.2, -0.8, 0.5, 3.8],
      [4.5, -0.6, -0.4, 4.0],
      [1.2, 1.2, 1.6, 3.4],
    ]) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), cloudMat);
      puff.position.set(ox, oy, oz);
      puff.castShadow = false;
      cg.add(puff);
    }
    ctx.root.add(cg);
    clouds.push({ mesh: cg, speed: 1.8 + sc * 0.6 });
  }

  const wrap = (v: number, a: number, b: number) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const carBase = cars.map((c) => c.mesh.position.x);
  const cloudBase = clouds.map((c) => c.mesh.position.x);
  ctx.animators.push((_, t) => {
    cars.forEach((c, i) => (c.mesh.position.x = wrap(carBase[i] + c.dir * c.speed * t, -122, 122)));
    clouds.forEach((c, i) => (c.mesh.position.x = wrap(cloudBase[i] + c.speed * t, -165, 165)));
  });
}

function scatterFoliage(ctx: MapContext) {
  const KEEP_OUT: AABB[] = [
    // Boulevard + Sidewalks + Plaza + Grand Stairs + North Terrace Walkway
    { minX: -130, maxX: 130, minZ: -17.5, maxZ: 5.5 },
    { minX: -26, maxX: 26, minZ: -48, maxZ: -12 },
    { minX: -12, maxX: 12, minZ: -66, maxZ: -44 },
    { minX: -66, maxX: 70, minZ: -94, maxZ: -64 },
    // Promenade + Canal + South Promenade + Amphitheatre + Market
    { minX: -10, maxX: 10, minZ: 0, maxZ: 70 },
    { minX: -132, maxX: 132, minZ: 25, maxZ: 47 },
    { minX: -22, maxX: 6, minZ: 50, maxZ: 70 },
    { minX: 4, maxX: 68, minZ: 48, maxZ: 70 },
    // School + Courtyard + Bus
    { minX: 38, maxX: 102, minZ: -48, maxZ: -12 },
    // Shophouses + Patio + Sunken Park
    { minX: -32, maxX: 46, minZ: 4, maxZ: 26 },
    { minX: 50, maxX: 100, minZ: 4, maxZ: 26 },
    // 5 Hero Houses + Yards (expanded 17.6x13.0 footprints)
    { minX: -98, maxX: -70, minZ: -42, maxZ: -18 },
    { minX: -64, maxX: -36, minZ: -42, maxZ: -18 },
    { minX: -98, maxX: -70, minZ: 5, maxZ: 28 },
    { minX: -69, maxX: -39, minZ: 5, maxZ: 28 },
    { minX: -70, maxX: -42, minZ: 52, maxZ: 76 },
  ];

  const isFree = (x: number, z: number, placed: Array<[number, number]>, minSep: number) => {
    for (const b of KEEP_OUT) {
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return false;
    }
    for (const [px, pz] of placed) {
      if (Math.hypot(x - px, z - pz) < minSep) return false;
    }
    return true;
  };

  const rng = seededRng(20261119);
  const placed: Array<[number, number]> = [];

  // Curated avenue & waterfront palms along canal south bank
  for (const [px, pz, sc] of [
    [-40, 48, 1.05], [-23, 48, 0.95], [14, 47.5, 1.1], [48, 47.5, 1.0], [74, 48, 1.15],
  ] as Array<[number, number, number]>) {
    addPalmTree(ctx.root, ctx, [px, 0, pz], sc, rng() * Math.PI * 2);
    placed.push([px, pz]);
  }

  // Curated ridge cypresses framing Clocktower, Pavilion & Windmill (y = 8)
  for (const [cx, cz, sc] of [
    [-22, -78, 1.25], [-17, -86, 1.4], [17, -86, 1.4], [22, -78, 1.25],
    [-72, -78, 1.3], [-68, -92, 1.45], [76, -80, 1.3], [74, -93, 1.5],
    [-95, -75, 1.2], [95, -75, 1.25],
  ] as Array<[number, number, number]>) {
    addCypressTree(ctx.root, ctx, [cx, 8, cz], sc, rng() * Math.PI * 2);
    placed.push([cx, cz]);
  }

  // Seeded rejection scatter for remaining oaks and cypresses across outer lawns
  let attempts = 0;
  let count = 0;
  while (count < 64 && attempts < 1200) {
    attempts++;
    const x = -114 + rng() * 228;
    const z = -104 + rng() * 192;
    if (!isFree(x, z, placed, 9.5)) continue;
    placed.push([x, z]);
    count++;

    const y = z <= -64 ? 8 : 0;
    const longTail = rng();
    const scale = longTail < 0.55 ? 0.78 + rng() * 0.25 : longTail < 0.88 ? 1.05 + rng() * 0.25 : 1.3 + rng() * 0.25;
    const yaw = rng() * Math.PI * 2;
    if (z <= -64 || rng() < 0.28) {
      addCypressTree(ctx.root, ctx, [x, y, z], scale, yaw);
    } else {
      addOakTree(ctx.root, ctx, [x, y, z], scale, yaw, count);
    }
  }
}

export const SENJA_SPOTS: CameraSpot[] = [
  { id: 'town_overview', label: 'Town Overview (Aerial)', pos: [-72, 66, 98], target: [4, 6, -18], fov: 50 },
  { id: 'street', label: 'Main Street', pos: [-66, 8.5, 5.5], target: [-66, 5.5, -28], fov: 50 },
  { id: 'crossroads', label: 'Crossroads & Plaza', pos: [8, 10.5, 7.5], target: [-2, 9.5, -45], fov: 52 },
  { id: 'school_exterior', label: 'Senja Academy (School)', pos: [62, 13.5, 6.5], target: [62, 10.5, -34], fov: 52 },
  { id: 'house', label: 'Hero House (Teal)', pos: [-43, 11.5, 5.5], target: [-50, 10.5, -30], fov: 52 },
  { id: 'house_ochre', label: 'Hero House (Ochre)', pos: [-77, 11.5, 5.5], target: [-84, 10.5, -30], fov: 52 },
  { id: 'house_coral', label: 'Hero House (Coral)', pos: [-84, 10.0, -7], target: [-84, 7.5, 17.5], fov: 52 },
  { id: 'house_ivory', label: 'Hero House (Ivory)', pos: [-52, 11.5, -9], target: [-52, 10.5, 17.5], fov: 52 },
  { id: 'house_lavender', label: 'Hero House (Lavender)', pos: [-56, 11.5, 39], target: [-56, 10.5, 65], fov: 52 },
  { id: 'shop', label: 'Canal Shophouses', pos: [-24, 11.5, 44], target: [-22, 8.5, 14], fov: 52 },
  { id: 'playground', label: 'Sunken Park & Playground', pos: [75, 11.5, -4], target: [75, 3.5, 16], fov: 52 },
  { id: 'clocktower', label: 'Clocktower & Grand Stairs', pos: [24, 22, -26], target: [0, 22, -78], fov: 50 },
  { id: 'plaza', label: 'Central Plaza & Fountain', pos: [-22, 11, -12], target: [0, 5, -34], fov: 52 },
  { id: 'canal_bridge', label: 'Canal Bridge & Promenade', pos: [-30, 14, 58], target: [4, 5, 22], fov: 50 },
  { id: 'market_park', label: 'Pasar Senja (Night Market)', pos: [74, 14, 72], target: [42, 4, 48], fov: 52 },
];

export function buildSenjaTerrace(initialSpot = 'town_overview'): BuiltProceduralMap {
  const root = new THREE.Group();
  root.name = 'SenjaTerrace';
  const tex = createTextureSet();
  const ctx = createMapContext(root, tex);

  buildTerrainAndHills(ctx);
  buildNorthTerraceAndStairs(ctx);
  buildStreetsAndPlaza(ctx);
  buildCanalAndBridges(ctx);

  // Landmarks & Districts
  buildClocktower(ctx);
  buildHilltopPavilion(ctx);
  buildHilltopWindmill(ctx);
  buildSchool(ctx);
  buildShophouses(ctx);
  buildParkAndPlayground(ctx);
  buildWaterfrontMarket(ctx);

  // 5 Distinct Hero Houses (sized for R6 scale with yards clearing sidewalks)
  buildHeroHouse(ctx, 'ochre', [-84, 0.25, -32], 0);
  buildHeroHouse(ctx, 'teal', [-50, 0.25, -32], 0);
  buildHeroHouse(ctx, 'coral', [-84, 0.25, 17.5], Math.PI);
  buildHeroHouse(ctx, 'ivory', [-52, 0.25, 17.5], Math.PI);
  buildHeroHouse(ctx, 'lavender', [-56, 0.25, 65], Math.PI);

  // R6 scale-reference actors on key exterior stages
  addR6Character(ctx.root, ctx, [-50, 0.25, -13], 0);
  addR6Character(ctx.root, ctx, [0, 0.25, -18], 0);
  addR6Character(ctx.root, ctx, [62, 0.25, -13], 0);
  addR6Character(ctx.root, ctx, [-22, 0.36, 24.8], 0);
  addR6Character(ctx.root, ctx, [75, 0.24, 7.0], 0);

  buildAmbientTrafficAndClouds(ctx);
  scatterFoliage(ctx);

  ctx.applyMood('day');
  const orderedSpots = [
    ...SENJA_SPOTS.filter((s) => s.id === initialSpot),
    ...SENJA_SPOTS.filter((s) => s.id !== initialSpot),
  ];

  return {
    name: 'Senja Terrace (Town)',
    root,
    spots: orderedSpots,
    setMood: (mood) => ctx.applyMood(mood),
    update: (dt, elapsed) => {
      for (const fn of ctx.animators) fn(dt, elapsed);
    },
    dispose: () => disposeMap(root, tex),
  };
}
