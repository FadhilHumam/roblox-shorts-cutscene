import * as THREE from 'three';
import { buildHeroHouse } from './buildings';
import {
  addBench,
  addBox,
  addCyl,
  addCypressTree,
  addLanternPost,
  addPalmTree,
  addR6Character,
  createMapContext,
  disposeMap,
  V3,
} from './kit';
import { BuiltProceduralMap, CameraSpot } from './buildSenjaTerrace';
import { createTextureSet } from './textures';

const SEA_CLIFF_SPOTS: CameraSpot[] = [
  { id: 'sea_cliff', label: 'Cliff Brink (Stage)', pos: [21, 10.2, 24], target: [2, 1.8, -10], fov: 52 },
  { id: 'cliff_aerial', label: 'Aerial Coast & Lighthouse', pos: [40, 26, 40], target: [0, -3, -8], fov: 50 },
];

export function buildSeaCliff(): BuiltProceduralMap {
  const root = new THREE.Group();
  root.name = 'SenjaSeaCliff';
  const tex = createTextureSet();
  const ctx = createMapContext(root, tex);

  const waterMat = ctx.texMat('sc-water', ctx.tex.water, { color: '#299EB8', roughness: 0.2, metalness: 0.1 });
  const waveMat = ctx.solidMat('#38BDF8', { roughness: 0.3 });
  const foamMat = ctx.solidMat('#F0F9FF', { roughness: 0.7 });
  const basaltMat = ctx.solidMat('#475569', { roughness: 0.94, flatShading: true });
  const midSandMat = ctx.solidMat('#9E7352', { roughness: 0.9 });
  const topSandMat = ctx.solidMat('#C89B73', { roughness: 0.88 });
  const grassMat = ctx.texMat('sc-grass', ctx.tex.grassStud, { roughness: 0.94 });
  const roadMat = ctx.texMat('sc-road', ctx.tex.asphalt, { roughness: 0.92 });
  const walkMat = ctx.texMat('sc-walk', ctx.tex.limestone, { roughness: 0.86 });
  const woodMat = ctx.texMat('sc-wood', ctx.tex.planks);

  // Ocean surface at y = -20
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), waterMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(20, -20, 10);
  ocean.receiveShadow = true;
  root.add(ocean);

  // 6 animated wave swells & surf foam bars pulsing against the cliff base
  const swells: Array<{ g: THREE.Group; baseX: number; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const wg = new THREE.Group();
    const wz = -22 + i * 7.5;
    addBox(wg, [16, 0.4, 3.2], [0, -19.8, wz], waveMat, { cast: false });
    addBox(wg, [4.5, 0.3, 2.6], [-4.8, -19.72, wz + 1.8], foamMat, { cast: false });
    root.add(wg);
    swells.push({ g: wg, baseX: 13 + (i % 2) * 3, phase: i * 1.05 });
  }
  const southFoam = addBox(root, [14, 0.32, 3.4], [-4, -19.7, 10.2], foamMat, { cast: false });

  // Two-tone sandstone & dark basalt cliff promontory (x in [-28, 7.5], z in [-30, 7.5], y = -20..0)
  addBox(root, [35.5, 8.0, 37.5], [-10.25, -16.0, -11.25], basaltMat);
  addBox(root, [35.5, 6.4, 37.5], [-10.25, -8.8, -11.25], midSandMat);
  addBox(root, [35.5, 5.1, 37.5], [-10.25, -3.05, -11.25], topSandMat);
  addBox(root, [36.2, 0.55, 38.2], [-10.25, -0.25, -11.25], grassMat);

  // Natural stepped basalt buttresses rooted in the sea floor (-20 up to rock shelf)
  for (const [rx, ry, rz, sx, sy, sz] of [
    [6.6, -12.5, -20, 3.2, 15.0, 8.0],
    [6.8, -13.5, -6, 3.4, 13.0, 7.5],
    [6.4, -14.5, 4.5, 3.0, 11.0, 6.0],
    [-4.0, -14.0, 6.8, 14.0, 12.0, 3.2],
    [-18.0, -13.0, 6.6, 10.0, 14.0, 3.0],
  ] as Array<[number, number, number, number, number, number]>) {
    addBox(root, [sx, sy, sz], [rx, ry, rz], basaltMat);
  }

  // Offshore sea stack islet (23, -20, -13) with coral-and-cream striped lighthouse
  addBox(root, [11.5, 14.5, 11.5], [23, -13.0, -13], basaltMat);
  addBox(root, [10.2, 1.4, 10.2], [23, -5.8, -13], topSandMat);
  const lh = new THREE.Group();
  lh.position.set(23, -5.1, -13);
  root.add(lh);
  const creamMat = ctx.solidMat('#FFF8EE', { roughness: 0.78 });
  const coralMat = ctx.solidMat('#E05A47', { roughness: 0.78 });
  const roofMat = ctx.solidMat('#2E7D87', { roughness: 0.72 });
  const beaconMat = ctx.mat('lh-beacon', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#FFE89E', emissive: '#F5A623', emissiveIntensity: 1.4 });
    ctx.nightEmissives.push({ mat: m, kind: 'lamp' });
    return m;
  });
  addCyl(lh, 2.9, 3.3, 3.6, [0, 1.8, 0], creamMat, { segs: 12 });
  addCyl(lh, 2.5, 2.9, 3.6, [0, 5.4, 0], coralMat, { segs: 12 });
  addCyl(lh, 2.1, 2.5, 3.6, [0, 9.0, 0], creamMat, { segs: 12 });
  addCyl(lh, 2.5, 2.5, 0.5, [0, 11.0, 0], basaltMat, { segs: 12 });
  addCyl(lh, 1.6, 1.6, 2.2, [0, 12.3, 0], beaconMat, { segs: 10, cast: false });
  addCyl(lh, 0.15, 2.6, 2.2, [0, 14.5, 0], roofMat, { segs: 12 });

  // Hero House (Coral) perched cleanly north of the road stub
  buildHeroHouse(ctx, 'coral', [-7, 0.05, -13], 0);

  // Broken sidewalk & asphalt road stub ending abruptly at cliff brink x = 7.2
  addBox(root, [34.5, 0.35, 2.5], [-10.0, 0.16, -0.75], walkMat);
  addBox(root, [34.5, 0.14, 5.2], [-10.0, 0.06, 3.1], roadMat);
  for (let dx = -22; dx <= 4; dx += 8) {
    addBox(root, [3.6, 0.03, 0.35], [dx, 0.14, 3.1], ctx.solidMat('#F5C43D'), { cast: false });
  }

  // Broken timber barricade + tilted warning sign + leaning streetlamp + 2 coastal palms
  addBox(root, [0.35, 2.0, 0.35], [6.6, 1.0, 0.2], woodMat, { rot: [0.06, 0, -0.1] });
  addBox(root, [0.35, 2.0, 0.35], [6.6, 1.0, 5.6], woodMat, { rot: [-0.08, 0, -0.06] });
  addBox(root, [0.22, 0.45, 6.2], [6.6, 1.45, 2.9], ctx.solidMat('#F5A623'), { rot: [0.04, 0, 0.08] });

  const warn = new THREE.Group();
  warn.position.set(2.4, 0.25, -1.6);
  warn.rotation.set(0.05, -0.32, -0.09);
  root.add(warn);
  addBox(warn, [0.24, 3.4, 0.24], [0, 1.7, 0], woodMat);
  const warnTex = ctx.tex.boardText(['AWAS TEBING', 'JALAN PUTUS'], '#B91C1C', '#FACC15', '#FFFFFF');
  addBox(warn, [3.4, 1.7, 0.2], [0, 3.2, 0], ctx.texMat('sc-warn', warnTex, { roughness: 0.5 }));

  const lamp = addLanternPost(root, ctx, [-15, 0.25, -1.2], 10.0);
  lamp.rotation.z = -0.08;
  addPalmTree(root, ctx, [-20, 0, -8], 1.1, 0.4);
  addPalmTree(root, ctx, [-19, 0, 3], 0.95, 2.1);
  addR6Character(root, ctx, [-2.6, 0.335, -0.75], -0.4);

  ctx.animators.push((_, t) => {
    tex.water.offset.x = (t * 0.04) % 1;
    for (const s of swells) {
      s.g.position.x = s.baseX + Math.sin(t * 2.0 + s.phase) * 1.1;
    }
    southFoam.position.z = 10.2 + Math.sin(t * 2.4) * 0.7;
  });

  ctx.applyMood('day');
  return {
    name: 'Sea Cliff (Senja Coast)',
    root,
    spots: SEA_CLIFF_SPOTS,
    setMood: (mood) => ctx.applyMood(mood),
    update: (dt, elapsed) => {
      for (const fn of ctx.animators) fn(dt, elapsed);
    },
    dispose: () => disposeMap(root, tex),
  };
}

const EMPTY_TOWN_SPOTS: CameraSpot[] = [
  { id: 'empty_town', label: 'Ghost Street (Stage)', pos: [-8, 8.2, 18], target: [4, 3.8, -20], fov: 52 },
  { id: 'ghost_aerial', label: 'Aerial Vacant Lots', pos: [-48, 36, 48], target: [0, 2, -8], fov: 50 },
];

export function buildEmptyTown(): BuiltProceduralMap {
  const root = new THREE.Group();
  root.name = 'SenjaEmptyTown';
  const tex = createTextureSet();
  const ctx = createMapContext(root, tex);

  const groundMat = ctx.texMat('et-grass', tex.grassStud, { color: '#5A6B62', roughness: 0.96 });
  const roadMat = ctx.texMat('et-road', tex.asphalt, { color: '#9CA3AF', roughness: 0.94 });
  const walkMat = ctx.texMat('et-walk', tex.limestone, { color: '#B5B0A4', roughness: 0.9 });
  const dirtMat = ctx.solidMat('#4B4640', { roughness: 0.96 });
  const stoneMat = ctx.solidMat('#78716C', { roughness: 0.92 });
  const hillMat = ctx.solidMat('#3E4C46', { roughness: 0.95, flatShading: true });
  const dashMat = ctx.solidMat('#94A3B8', { roughness: 0.85 });

  // Desaturated sage meadow + dark horizon hills
  addBox(root, [260, 4, 220], [0, -2.0, -10], groundMat, { cast: false });
  for (const [hx, hz, sx, sy, sz] of [
    [-125, -110, 62, 26, 44],
    [0, -125, 80, 32, 48],
    [125, -110, 64, 24, 44],
    [-130, 50, 56, 22, 50],
    [130, 55, 58, 22, 50],
  ] as Array<[number, number, number, number, number]>) {
    const h = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), hillMat);
    h.scale.set(sx, sy, sz);
    h.position.set(hx, -4, hz);
    root.add(h);
  }

  // Cracked Main Boulevard + sidewalks
  addBox(root, [240, 0.08, 12], [0, 0.0, -6], roadMat, { cast: false });
  for (let dx = -108; dx <= 108; dx += 12) {
    addBox(root, [4.6, 0.02, 0.5], [dx, 0.055, -6], dashMat, { cast: false });
  }
  addBox(root, [240, 0.5, 4.5], [0, 0.0, -14.25], walkMat);
  addBox(root, [240, 0.5, 4.5], [0, 0.0, 2.25], walkMat);

  // 7 Vanished building foundation plots with glowing cyan/amber outlines
  const cyanRim = ctx.mat('et-rim-cyan', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#38BDF8', emissiveIntensity: 0.7 });
    ctx.nightEmissives.push({ mat: m, kind: 'aqua' });
    return m;
  });
  const amberRim = ctx.mat('et-rim-amber', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#F59E0B', emissiveIntensity: 0.55 });
    ctx.nightEmissives.push({ mat: m, kind: 'lamp' });
    return m;
  });

  const plots: Array<[number, number, number, number, boolean, boolean]> = [
    [-68, -27, 20, 15, true, false],
    [-36, -27, 18, 14, false, true],
    [-4, -27, 22, 16, true, false],
    [32, -27, 20, 15, false, true],
    [-54, 16, 20, 15, false, false],
    [-18, 16, 18, 14, true, false],
    [20, 16, 22, 16, false, false],
  ];
  for (const [px, pz, pw, pd, cyan, south] of plots) {
    addBox(root, [pw, 0.1, pd], [px, 0.05, pz], dirtMat, { cast: false });
    const rimMat = cyan ? cyanRim : amberRim;
    addBox(root, [pw - 1.2, 0.14, 0.3], [px, 0.17, pz - pd / 2], rimMat, { cast: false });
    addBox(root, [pw - 1.2, 0.14, 0.3], [px, 0.17, pz + pd / 2], rimMat, { cast: false });
    addBox(root, [0.3, 0.14, pd - 1.2], [px - pw / 2, 0.17, pz], rimMat, { cast: false });
    addBox(root, [0.3, 0.14, pd - 1.2], [px + pw / 2, 0.17, pz], rimMat, { cast: false });

    // Broken foundation corner blocks & lone stone front step
    for (const [cx, cz] of [[-pw / 2, -pd / 2], [pw / 2, -pd / 2], [-pw / 2, pd / 2], [pw / 2, pd / 2]]) {
      addBox(root, [1.2, 0.55, 1.2], [px + cx, 0.28, pz + cz], stoneMat);
    }
    const stepZ = pz + (south ? -pd / 2 - 1.2 : pd / 2 + 1.2);
    addBox(root, [3.4, 0.35, 1.8], [px, 0.18, stepZ], stoneMat);
  }

  // Tilted notice board + overturned bench + stone rubble cubes
  const signGrp = new THREE.Group();
  signGrp.position.set(-9, 0.25, -14.2);
  signGrp.rotation.set(0.05, 0.22, -0.09);
  root.add(signGrp);
  addBox(signGrp, [0.28, 3.8, 0.28], [0, 1.9, 0], stoneMat);
  const noteTex = tex.boardText(['KOTA KOSONG', '0 BANGUNAN'], '#1E293B', '#38BDF8', '#E0F2FE');
  addBox(signGrp, [4.2, 2.0, 0.22], [0, 3.6, 0], ctx.texMat('et-sign', noteTex, { roughness: 0.5 }));

  const fallenBench = addBench(root, ctx, [-4, 0.45, -22], 0.72);
  fallenBench.rotation.x = 1.35;
  for (const [rx, rz] of [[-12, -23], [6, -24], [-22, 12], [18, 13]]) {
    addBox(root, [0.9, 0.65, 0.8], [rx, 0.32, rz], stoneMat, { rot: [0.1, rx, 0.2] });
  }

  // Sparse dark cypresses on far perimeter + 8 curb streetlamps with subtle flicker
  for (const [tx, tz, sc] of [
    [-88, -42, 1.2], [-44, -46, 1.35], [12, -45, 1.25], [64, -42, 1.3], [-76, 30, 1.15], [46, 32, 1.25],
  ] as Array<[number, number, number]>) {
    addCypressTree(root, ctx, [tx, 0, tz], sc, tx * 0.4);
  }

  for (const [lx, lz] of [
    [-60, -13], [-24, -13], [12, -13], [48, -13],
    [-48, 1.5], [-12, 1.5], [24, 1.5], [60, 1.5],
  ]) {
    addLanternPost(root, ctx, [lx, 0.25, lz]);
  }
  const flickerMat = ctx.mat('et-flicker-bulb', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#FFF5D6', emissive: '#7DD3FC', emissiveIntensity: 0.4 });
    ctx.nightEmissives.push({ mat: m, kind: 'aqua' });
    return m;
  });
  addBox(root, [0.68, 0.76, 0.68], [-24, 10.14, -13], flickerMat, { cast: false });
  addBox(root, [0.68, 0.76, 0.68], [24, 10.14, 1.5], flickerMat, { cast: false });
  addR6Character(root, ctx, [0, 0.25, 1.5], 0);

  ctx.animators.push((_, t) => {
    const on = Math.sin(t * 7.5) > -0.65;
    flickerMat.emissiveIntensity = on ? 1.45 : 0.1;
  });

  ctx.applyMood('day');
  return {
    name: 'Empty Town (Ghost Street)',
    root,
    spots: EMPTY_TOWN_SPOTS,
    setMood: (mood) => ctx.applyMood(mood),
    update: (dt, elapsed) => {
      for (const fn of ctx.animators) fn(dt, elapsed);
    },
    dispose: () => disposeMap(root, tex),
  };
}
