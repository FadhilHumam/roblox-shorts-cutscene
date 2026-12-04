import * as THREE from 'three';
import { addBox, addCyl, addLanternPost, addPalmTree, addR6Character, addRowboat, createMapContext, disposeMap, MapContext, V3 } from './kit';
import { BuiltProceduralMap, CameraSpot } from './buildSenjaTerrace';
import { createTextureSet } from './textures';

/**
 * Tropical island (Senja style), 1 unit = 1 stud, stage = the beach at (0, 0, 0), camera side +Z.
 * Areas (stage coordinates):
 *   beach / palm grove   around (0, 0, 0); hero hiding palm (fat trunk) at (9, 0, -3)
 *   bush patch           around (17, 0, 8)  (leaf disguise)
 *   cave mouth           (27, 0, -12), opening faces +Z, inside to z -19
 *   village field        (0, 0, -26): sandy square, stilt huts behind (z -38..-44), lantern posts, bunting
 *   sea                  everything beyond the sand ring (shore x ~ -18 on the left, z ~ +30 in front)
 * Living set: scrolling water, surf foam breathing on the shore, palm crowns swaying, rowboat bobbing,
 * bunting flags fluttering, a gull pair circling.
 */
const ISLAND_SPOTS: CameraSpot[] = [
  { id: 'island', label: 'Beach (Stage)', pos: [0, 8, 22], target: [0, 4, -4], fov: 55 },
  { id: 'island_aerial', label: 'Island aerial', pos: [-40, 40, 50], target: [6, 0, -14], fov: 50 },
];

const SAND = '#E9CF9B';
const SAND_DARK = '#D4B47A';

function addFatPalm(parent: THREE.Object3D, ctx: MapContext, pos: V3, lean = 0.12, yaw = 0) {
  // hero palm: trunk thick enough for an R6 actor to hide behind (radius ~1.2 at the base)
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = yaw;
  parent.add(g);
  const trunk = ctx.solidMat('#8A6343', { roughness: 0.9, flatShading: true });
  const ring = ctx.solidMat('#6F4E33', { roughness: 0.92, flatShading: true });
  const frond = ctx.solidMat('#3F9A4A', { roughness: 0.84, flatShading: true });
  const coconut = ctx.solidMat('#5B3A22', { roughness: 0.8 });
  let x = 0;
  let y = 0;
  for (let i = 0; i < 7; i++) {
    const r0 = 1.25 - i * 0.07;
    addCyl(g, r0 - 0.05, r0, 1.8, [x, y + 0.9, 0], trunk, { segs: 9, rot: [0, 0, -lean * i * 0.4] });
    addCyl(g, r0 + 0.06, r0 + 0.06, 0.22, [x, y + 1.72, 0], ring, { segs: 9, rot: [0, 0, -lean * i * 0.4] });
    y += 1.75;
    x += lean * i * 0.7;
  }
  const crown = new THREE.Group();
  crown.position.set(x, y, 0);
  g.add(crown);
  for (let i = 0; i < 8; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i / 8) * Math.PI * 2;
    crown.add(arm);
    addBox(arm, [1.5, 0.18, 4.2], [0, 0.15, 2.0], frond, { rot: [0.3, 0, 0] });
    addBox(arm, [1.0, 0.16, 2.6], [0, -0.85, 4.8], frond, { rot: [0.85, 0, 0] });
  }
  for (const [cx, cz] of [[0.45, 0.4], [-0.45, 0.3], [0.1, -0.5]]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), coconut);
    b.position.set(cx, -0.5, cz);
    crown.add(b);
  }
  return crown;
}

function addBush(parent: THREE.Object3D, ctx: MapContext, pos: V3, r = 1.6, tint = 0) {
  const greens = ['#4E9F4F', '#3E8A45', '#5DB25A', '#47944C'];
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);
  const blobs: V3[] = [[0, r * 0.75, 0], [r * 0.75, r * 0.55, 0.2], [-r * 0.7, r * 0.5, -0.1], [0.2, r * 1.25, -0.2], [-0.3, r * 0.55, r * 0.6]];
  blobs.forEach((b, i) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r * (i === 3 ? 0.7 : 0.85), 1), ctx.solidMat(greens[(i + tint) % 4], { roughness: 0.9, flatShading: true }));
    m.position.set(b[0], b[1], b[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });
  // a few hibiscus flowers on the outside (level c)
  const petal = ctx.solidMat(tint % 2 ? '#F2A7B8' : '#E05A47', { roughness: 0.6 });
  for (let k = 0; k < 4; k++) {
    const a = k * 1.6 + tint;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), petal);
    f.position.set(Math.cos(a) * r * 1.05, r * (0.6 + 0.25 * (k % 2)), Math.sin(a) * r * 0.9 + 0.3);
    g.add(f);
  }
  return g;
}

function addRock(parent: THREE.Object3D, ctx: MapContext, pos: V3, s: V3, rot = 0, col = '#8C8072') {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), ctx.solidMat(col, { roughness: 0.95, flatShading: true }));
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(s[0], s[1], s[2]);
  m.rotation.set(rot * 0.3, rot, rot * 0.2);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addStiltHut(parent: THREE.Object3D, ctx: MapContext, pos: V3, yaw: number, wall: string) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = yaw;
  parent.add(g);
  const wood = ctx.texMat('isl-planks', ctx.tex.planks, { roughness: 0.82 });
  const post = ctx.solidMat('#6F4E33', { roughness: 0.9 });
  const thatch = ctx.solidMat('#C9A35E', { roughness: 0.95, flatShading: true });
  const thatchDark = ctx.solidMat('#A88345', { roughness: 0.95, flatShading: true });
  const wallMat = ctx.texMat(`isl-wall-${wall}`, ctx.tex.stucco(wall, 2, 1), { roughness: 0.88 });
  const win = ctx.mat(`isl-win-${wall}`, () => {
    const m = new THREE.MeshStandardMaterial({ color: '#8EC5E8', roughness: 0.3 });
    ctx.nightEmissives.push({ mat: m, kind: 'window' });
    return m;
  });
  // stilts (a) -> floor deck at y 2.4 -> walls 2.4..8.4 -> thatch roof
  for (const [x, z] of [[-4, -3.5], [4, -3.5], [-4, 3.5], [4, 3.5]]) addCyl(g, 0.3, 0.34, 2.4, [x, 1.2, z], post, { segs: 8 });
  addBox(g, [9.6, 0.4, 8.6], [0, 2.6, 0], wood);
  addBox(g, [8.4, 6.0, 7.2], [0, 5.8, -0.4], wallMat);
  // (b) door, windows with shutters, porch rail, ladder
  addBox(g, [2.4, 4.4, 0.12], [0, 5.0, 3.26], ctx.solidMat('#7C3E26', { roughness: 0.8 }));
  for (const sx of [-2.8, 2.8]) {
    addBox(g, [1.8, 1.6, 0.1], [sx, 6.4, 3.24], win, { cast: false });
    addBox(g, [2.2, 0.22, 0.3], [sx, 5.5, 3.3], wood);
  }
  for (const sx of [-4.6, -2.3, 2.3, 4.6]) addBox(g, [0.2, 1.2, 0.2], [sx, 3.4, 4.1], post);
  addBox(g, [9.4, 0.18, 0.22], [0, 4.0, 4.1], wood);
  for (let k = 0; k < 4; k++) addBox(g, [2.0, 0.16, 0.5], [0, 0.55 + k * 0.55, 5.0 + k * 0.05 - k * 0.0], wood, { rot: [0, 0, 0] });
  addBox(g, [0.2, 2.6, 0.2], [-1.05, 1.3, 5.0], post);
  addBox(g, [0.2, 2.6, 0.2], [1.05, 1.3, 5.0], post);
  // (c) thatch roof: two pitched slabs + ridge + fringe
  const roof = new THREE.Group();
  roof.position.set(0, 8.4, -0.4);
  g.add(roof);
  for (const s of [-1, 1]) {
    addBox(roof, [10.4, 0.45, 5.6], [0, 1.55, s * 2.35], thatch, { rot: [s * 0.62, 0, 0] });
    addBox(roof, [10.6, 0.3, 0.6], [0, 0.12, s * 4.5], thatchDark);
  }
  addBox(roof, [10.6, 0.5, 0.7], [0, 3.15, 0], thatchDark);
  return g;
}

export function buildIsland(): BuiltProceduralMap {
  const root = new THREE.Group();
  root.name = 'SenjaIsland';
  const tex = createTextureSet();
  const ctx = createMapContext(root, tex);

  // ---- sea + island body (level a)
  const water = ctx.texMat('isl-water', tex.water, { color: '#33B5C8', roughness: 0.18, metalness: 0.1 });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), water);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.45, 0);
  sea.receiveShadow = true;
  root.add(sea);
  // shallow turquoise lagoon band around the island
  const lagoon = new THREE.Mesh(new THREE.CircleGeometry(66, 48), ctx.solidMat('#5ED0D0', { roughness: 0.25 }));
  lagoon.rotation.x = -Math.PI / 2;
  lagoon.position.set(14, -0.42, -14);
  root.add(lagoon);
  const sandMat = ctx.solidMat(SAND, { roughness: 0.95 });
  const island = addCyl(root, 47, 50, 1.2, [14, -0.6, -14], sandMat, { segs: 48 });
  island.receiveShadow = true;
  // wet sand ring at the waterline + breathing surf foam (animated)
  addCyl(root, 50.6, 51.2, 0.5, [14, -0.62, -14], ctx.solidMat(SAND_DARK, { roughness: 0.6 }), { segs: 48, cast: false });
  const foam = new THREE.Mesh(new THREE.TorusGeometry(52, 0.55, 6, 64), ctx.solidMat('#F0FAFF', { roughness: 0.6 }));
  foam.rotation.x = Math.PI / 2;
  foam.position.set(14, -0.4, -14);
  root.add(foam);
  // grass field in the village (painted stud grass, sits 0.05 above the sand)
  const grass = new THREE.Mesh(new THREE.CircleGeometry(15, 32), ctx.texMat('isl-grass', tex.grassStud, { roughness: 0.94 }));
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(0, 0.05, -29);
  grass.receiveShadow = true;
  root.add(grass);
  // footpath from the beach to the village (stepping planks)
  const plank = ctx.texMat('isl-path', tex.planks, { roughness: 0.85 });
  for (let k = 0; k < 6; k++) addBox(root, [3.0, 0.12, 1.1], [-2.0 + k * 0.1, 0.06, -9 - k * 2.2], plank, { cast: false });

  // ---- palms (beach + grove), hero hiding palm
  const crowns: THREE.Object3D[] = [];
  crowns.push(addFatPalm(root, ctx, [9, 0, -3], 0.1, 0.4));
  for (const [x, z, s, yaw] of [
    [-9, -6, 1.25, 0.3], [-13, 4, 1.1, 1.2], [-6, -15, 1.3, 2.0], [14, -6, 1.2, 0.8], [19, -2, 1.05, 2.4],
    [-15, -20, 1.2, 0.5], [16, -24, 1.3, 1.7], [-20, -10, 1.0, 2.9], [24, 2, 1.15, 0.2], [6, -18, 1.1, 1.1],
    [34, -2, 1.25, 2.2], [-24, -32, 1.2, 0.9], [22, -40, 1.3, 2.6],
  ] as Array<[number, number, number, number]>) {
    crowns.push(addPalmTree(root, ctx, [x, 0, z], s, yaw));
  }

  // ---- bush patch for the leaf disguise (around (17, 0, 8))
  addBush(root, ctx, [19.5, 0, 6.5], 1.9, 0);
  addBush(root, ctx, [15.0, 0, 5.2], 1.5, 1);
  addBush(root, ctx, [21.5, 0, 10.5], 1.4, 2);
  addBush(root, ctx, [12.0, 0, 2.6], 1.2, 3);
  for (const [x, z, r, t] of [[-11, -2, 1.1, 1], [5, -10, 1.0, 2], [-17, -14, 1.3, 3], [11, -14, 1.2, 0], [-4, 6, 0.9, 1]] as Array<[number, number, number, number]>) {
    addBush(root, ctx, [x, 0, z], r, t);
  }

  // ---- cave: rock hill with a dark opening facing +Z at (27, 0, -12)
  const CX = 27;
  const CZ = -12;
  const rock = '#8C8072';
  const dark = ctx.solidMat('#2A231E', { roughness: 1 });
  addBox(root, [7.0, 0.1, 9.0], [CX, 0.02, CZ - 4.5], ctx.solidMat('#BFA57A', { roughness: 0.95 }), { cast: false });
  addBox(root, [6.6, 7.4, 0.6], [CX, 3.7, CZ - 9.2], dark);                       // back wall (inside dark)
  addBox(root, [0.6, 7.4, 9.0], [CX - 3.4, 3.7, CZ - 4.6], dark);                 // inner walls
  addBox(root, [0.6, 7.4, 9.0], [CX + 3.4, 3.7, CZ - 4.6], dark);
  addBox(root, [7.4, 0.6, 9.6], [CX, 7.6, CZ - 4.6], dark);                       // inner ceiling
  for (const [x, y, z, sx, sy, sz, r] of [
    [CX - 6.5, 4.5, CZ - 4, 4.2, 5.5, 6.5, 0.4], [CX + 6.5, 4.2, CZ - 4.5, 4.4, 5.2, 6.8, 1.1],
    [CX, 10.2, CZ - 4.5, 7.5, 3.6, 7.2, 0.7], [CX - 3.5, 8.8, CZ - 1.2, 3.4, 2.6, 2.4, 2.1],
    [CX + 3.8, 8.6, CZ - 1.0, 3.2, 2.4, 2.4, 0.2], [CX, 7.4, CZ - 11, 9.5, 7.6, 4.6, 1.5],
    [CX - 9.5, 2.0, CZ - 7, 3.0, 2.4, 3.2, 2.7], [CX + 10, 2.4, CZ - 2, 3.4, 2.6, 3.0, 0.9],
  ] as Array<[number, number, number, number, number, number, number]>) {
    addRock(root, ctx, [x, y, z], [sx, sy, sz], r, rock);
  }
  // mouth frame: two boulders + lintel, vines (level b/c)
  addRock(root, ctx, [CX - 3.6, 3.2, CZ + 0.2], [1.4, 3.6, 1.4], 0.6, '#7A6F62');
  addRock(root, ctx, [CX + 3.6, 3.2, CZ + 0.2], [1.4, 3.6, 1.4], 1.9, '#7A6F62');
  addBox(root, [8.4, 1.2, 1.6], [CX, 7.6, CZ + 0.1], ctx.solidMat('#7A6F62', { roughness: 0.95, flatShading: true }));
  const vine = ctx.solidMat('#3E8A45', { roughness: 0.9 });
  for (const vx of [-2.2, -0.6, 1.4, 2.6]) addBox(root, [0.16, 2.4 + Math.abs(vx) * 0.3, 0.1], [CX + vx, 6.0 - Math.abs(vx) * 0.15, CZ + 0.95], vine, { cast: false });
  // a torch by the mouth (glows at night)
  addLanternPost(root, ctx, [CX + 5.6, 0, CZ + 2.2], 6.0);

  // ---- village field: stilt huts, lantern posts, bunting between poles (z -26 square)
  addStiltHut(root, ctx, [-16, 0, -42], 0.35, '#F2D7B6');
  addStiltHut(root, ctx, [0, 0, -46], 0, '#E8C9A8');
  addStiltHut(root, ctx, [16, 0, -42], -0.35, '#F5E1C8');
  for (const [x, z] of [[-10, -18], [10, -18], [-13, -32], [13, -32]]) addLanternPost(root, ctx, [x, 0, z], 9.0);
  const flagCols = ['#E05A47', '#F5B82E', '#2E7D87', '#F2A7B8', '#FFF8EE'];
  const flags: THREE.Mesh[] = [];
  // side lines only: a line across the front would hang over the rule board text
  for (const [a, b] of [[[-13, 8.4, -32], [-10, 8.4, -18]], [[13, 8.4, -32], [10, 8.4, -18]]] as Array<[V3, V3]>) {
    const n = 12;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const sag = -1.2 * Math.sin(u * Math.PI);
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 3), ctx.solidMat(flagCols[i % 5], { roughness: 0.8 }));
      f.position.set(a[0] + (b[0] - a[0]) * u, a[1] + sag - 0.5, a[2] + (b[2] - a[2]) * u);
      f.rotation.z = Math.PI;
      f.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2;
      root.add(f);
      flags.push(f);
    }
  }
  // drying fish rack + canoe on the sand near the huts (level c props)
  const wood = ctx.texMat('isl-planks', tex.planks, { roughness: 0.82 });
  for (const sx of [-1.8, 1.8]) addBox(root, [0.2, 3.2, 0.2], [23 + sx, 1.6, -30], wood);
  addBox(root, [4.0, 0.16, 0.16], [23, 3.1, -30], wood);
  for (let k = 0; k < 4; k++) addBox(root, [0.3, 0.9, 0.1], [21.7 + k * 0.85, 2.5, -30], ctx.solidMat('#9FB3C0', { roughness: 0.5 }));

  // ---- shore life: rowboats bobbing in the lagoon, beach umbrella-less loungers (mats), starfish
  const boat1 = addRowboat(root, ctx, '#E05A47', [-24, -0.55, 8], 0.6);
  const boat2 = addRowboat(root, ctx, '#2E7D87', [-30, -0.55, -12], 1.9);
  for (const [x, z, c] of [[-4, 9, '#F5B82E'], [3, 12, '#E05A47'], [-9, 14, '#F2A7B8']] as Array<[number, number, string]>) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 5), ctx.solidMat(c, { roughness: 0.7 }));
    s.position.set(x, 0.05, z);
    root.add(s);
  }
  // shells & driftwood
  addBox(root, [3.4, 0.4, 0.5], [-12, 0.2, 12], wood, { rot: [0, 0.6, 0.05] });

  // gulls (two white chevrons circling high over the beach)
  const gullMat = ctx.solidMat('#F8FAFC', { roughness: 0.6 });
  const gulls: THREE.Group[] = [];
  for (let i = 0; i < 2; i++) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) addBox(g, [1.4, 0.08, 0.4], [s * 0.6, 0, 0], gullMat, { rot: [0, 0, s * 0.35], cast: false });
    root.add(g);
    gulls.push(g);
  }

  addR6Character(root, ctx, [0, 0, 0], 0);

  ctx.animators.push((_, t) => {
    tex.water.offset.x = (t * 0.03) % 1;
    tex.water.offset.y = (t * 0.012) % 1;
    const s = 1 + Math.sin(t * 1.6) * 0.012;
    foam.scale.set(s, s, 1);
    crowns.forEach((c, i) => {
      c.rotation.z = Math.sin(t * 1.3 + i) * (i ? 0.025 : 0.05);
      c.rotation.x = Math.cos(t * 1.1 + i * 0.7) * (i ? 0.02 : 0.04);
    });
    boat1.position.y = -0.55 + Math.sin(t * 1.8) * 0.12;
    boat1.rotation.z = Math.sin(t * 1.5) * 0.05;
    boat2.position.y = -0.55 + Math.sin(t * 1.6 + 1) * 0.12;
    flags.forEach((f, i) => (f.rotation.x = Math.sin(t * 3 + i * 0.6) * 0.25));
    gulls.forEach((g, i) => {
      const a = t * 0.35 + i * Math.PI;
      g.position.set(Math.cos(a) * 26 + 4, 24 + i * 3 + Math.sin(t * 2 + i) * 0.6, Math.sin(a) * 18 - 12);
      g.rotation.y = -a;
      g.children.forEach((w, k) => (w.rotation.z = (k ? 1 : -1) * (0.35 + Math.sin(t * 6 + i) * 0.3)));
    });
  });

  ctx.applyMood('day');
  return {
    name: 'Tropical Island (Senja)',
    root,
    spots: ISLAND_SPOTS,
    setMood: (mood) => ctx.applyMood(mood),
    update: (dt, elapsed) => {
      for (const fn of ctx.animators) fn(dt, elapsed);
    },
    dispose: () => disposeMap(root, tex),
  };
}
