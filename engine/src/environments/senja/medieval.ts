import * as THREE from 'three';
import { addBox, addCyl, addDoor, addGableRoof, addHipRoof, addLanternPost, addR6Character, addWindow, createMapContext, disposeMap, MapContext, V3 } from './kit';
import { BuiltProceduralMap, CameraSpot } from './buildSenjaTerrace';
import { createTextureSet } from './textures';

/**
 * Medieval fantasy market town (Senja style), 1 unit = 1 stud, stage (0,0,0) on the cobbled high street, camera +Z.
 * High street runs along Z (x -6..6, z +30..-58). Areas (stage coordinates):
 *   arrival wall      left house at z 4 has a blank facade: MC appears at (-6.2, 0, 4), facing +X
 *   market stalls     x = +-6.8, z -4..-16 (awnings sway)
 *   alley (gang)      gap in the left row at z -27..-31, runs to x -24 (laundry lines sway)
 *   warehouse (gudang) right branch lane at z -34; building x 12..28, z -27..-41; front door on its west wall
 *                     (x 12, z -34), side door on its south wall (x 22, z -27); interior floor at y 0
 *   guard post        (-9.5, 0, -46) booth + flag; guards stand around (-5, 0, -44)
 *   bell tower        (0, 0, -64) closing the street vista; bell swings, clock hands turn
 * Living set: awnings + laundry + banners sway, a cart crosses the far end with turning wheels, bell + clock move.
 */
const SPOTS: CameraSpot[] = [
  { id: 'medieval', label: 'High street (stage)', pos: [0, 8, 22], target: [0, 4, -4], fov: 55 },
  { id: 'medieval_aerial', label: 'Town aerial', pos: [-40, 46, 40], target: [0, 0, -24], fov: 50 },
];

const WOOD = '#4A3324';

interface HouseOpts {
  wall: string;
  roof: string;
  door?: boolean;
  floors?: number;
  shutter?: string;
  sign?: string;
}

/** Half-timbered house: stone plinth, stucco + dark beams, jettied upper floor, tiled gable roof, chimney.
 *  pos = centre of the footprint on the ground; the facade faces local +Z (rotY turns it to the street). */
function addTimberHouse(parent: THREE.Object3D, ctx: MapContext, pos: V3, rotY: number, w: number, d: number, o: HouseOpts) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);
  const floors = o.floors ?? 2;
  const fh = 10;
  const stone = ctx.texMat('md-stone', ctx.tex.limestone, { color: '#BDB4A3', roughness: 0.92 });
  const wall = ctx.texMat(`md-wall-${o.wall}`, ctx.tex.stucco(o.wall, 2, 2), { roughness: 0.9 });
  const beam = ctx.solidMat(WOOD, { roughness: 0.85 });
  const roof = ctx.texMat(`md-roof-${o.roof}`, ctx.tex.roofTile(o.roof, 3, 2), { roughness: 0.85 });
  // (a) plinth + floors (upper floor jetties 0.5 out over the street)
  addBox(g, [w + 0.3, 1.0, d + 0.3], [0, 0.5, 0], stone);
  addBox(g, [w, fh - 1.0, d], [0, 1.0 + (fh - 1.0) / 2, 0], wall);
  for (let f = 1; f < floors; f++) {
    const y0 = fh * f;
    addBox(g, [w + 0.4, 0.45, d + 1.0], [0, y0 + 0.22, 0.25], beam);       // jetty floor beam
    addBox(g, [w, fh - 0.45, d], [0, y0 + 0.45 + (fh - 0.45) / 2, 0.5], wall);
  }
  const top = fh * floors;
  // (b) timber framing on the facade: corner posts, floor rails, diagonal braces (0.06 proud of the wall)
  for (let f = 0; f < floors; f++) {
    const y0 = f === 0 ? 1.0 : fh * f + 0.45;
    const h = f === 0 ? fh - 1.0 : fh - 0.45;
    const zf = d / 2 + (f === 0 ? 0 : 0.5) + 0.08;
    for (const x of [-w / 2 + 0.2, w / 2 - 0.2, 0]) addBox(g, [0.32, h, 0.16], [x, y0 + h / 2, zf], beam);
    addBox(g, [w, 0.3, 0.16], [0, y0 + h - 0.15, zf], beam);
    for (const s of [-1, 1]) {
      const len = Math.hypot(w / 2 - 0.4, h - 0.6);
      addBox(g, [0.24, len, 0.14], [s * w / 4, y0 + h / 2, zf + 0.02], beam, { rot: [0, 0, s * Math.atan2(w / 2 - 0.4, h - 0.6)] });
    }
  }
  // windows with shutters on every floor (sill >= 3 above the floor), door or blank wall on the ground floor
  for (let f = 0; f < floors; f++) {
    const y = f === 0 ? 5.2 : fh * f + 4.8;
    const zf = d / 2 + (f === 0 ? 0 : 0.5) + 0.24;
    const xs = f === 0 ? (o.door ? [w / 2 - 1.9] : [-w / 4, w / 4]) : [-w / 4, w / 4];
    for (const x of xs) addWindow(g, ctx, 2.2, 2.8, [x, y, zf], 0, '#E8DCC4', o.shutter ?? '#6E3B2A');
  }
  if (o.door) addDoor(g, ctx, [-w / 4 + 0.2, 1.0, d / 2 + 0.24], 0, '#5A3A22', '#3A2A1E', 4.0, 7.4);
  // (c) hanging shop sign, flower box, chimney, roof
  if (o.sign) {
    const sg = new THREE.Group();
    sg.position.set(w / 2 - 0.6, fh + 1.6, d / 2 + 1.4);
    g.add(sg);
    addBox(sg, [0.14, 0.14, 1.6], [0, 0.9, -0.5], beam);
    addBox(sg, [1.9, 1.2, 0.12], [0, 0, 0.18], ctx.texMat(`md-sign-${o.sign}`, ctx.tex.signText(o.sign, '#3A2A1E', '#F3D9A4')));
    sg.userData.swing = true;
  }
  addBox(g, [1.2, 2.8, 1.2], [w / 2 - 1.4, top + 2.6, -d / 4], ctx.texMat('md-brick', ctx.tex.brick, { roughness: 0.9 }));
  addGableRoof(g, d + 1.0, w, 5.5, 0.6, roof, wall, [0, top, 0.25], Math.PI / 2);
  return g;
}

/** Market stall: 4 posts, counter with goods, striped cloth awning that sways (returned for the animator). */
function addStall(parent: THREE.Object3D, ctx: MapContext, pos: V3, rotY: number, c1: string, goods: string[]) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);
  const wood = ctx.texMat('md-planks', ctx.tex.planks, { roughness: 0.85 });
  const post = ctx.solidMat(WOOD, { roughness: 0.85 });
  for (const [x, z] of [[-2.2, -1.1], [2.2, -1.1], [-2.2, 1.1], [2.2, 1.1]]) addBox(g, [0.24, 5.4, 0.24], [x, 2.7, z], post);
  addBox(g, [4.6, 0.25, 2.2], [0, 2.6, 0.1], wood);
  addBox(g, [4.4, 2.48, 0.12], [0, 1.24, 1.15], wood);
  for (let i = 0; i < goods.length; i++) {
    const x = -1.6 + i * (3.2 / Math.max(1, goods.length - 1));
    addBox(g, [0.9, 0.35, 0.8], [x, 2.9, 0.2], wood);
    for (let k = 0; k < 4; k++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), ctx.solidMat(goods[i], { roughness: 0.6 }));
      b.position.set(x - 0.2 + (k % 2) * 0.4, 3.24 + (k > 1 ? 0.2 : 0), 0.2 + (k % 2 ? 0.1 : -0.1));
      g.add(b);
    }
  }
  const cloth = new THREE.Group();
  cloth.position.set(0, 5.4, -1.1);
  g.add(cloth);
  addBox(cloth, [5.0, 0.1, 2.9], [0, -0.2, 1.4], ctx.texMat(`md-awn-${c1}`, ctx.tex.awningStripe(c1, '#F3E6CC', 5)), { rot: [0.18, 0, 0] });
  for (let k = 0; k < 7; k++) addBox(cloth, [0.62, 0.5, 0.06], [-2.15 + k * 0.72, -0.85, 2.85], ctx.solidMat(k % 2 ? c1 : '#F3E6CC'));
  return cloth;
}

export function buildMedieval(): BuiltProceduralMap {
  const root = new THREE.Group();
  root.name = 'SenjaMedieval';
  const tex = createTextureSet();
  const ctx = createMapContext(root, tex);

  // ---- ground: grass beyond, cobbled high street + lanes (limestone cobbles, 0.05 above the ground)
  addBox(root, [260, 1, 260], [0, -0.5, -20], ctx.texMat('md-grass', tex.grassStud, { color: '#9DB48A', roughness: 0.95 }), { cast: false });
  const cobble = ctx.texMat('md-cobble', tex.limestone, { color: '#A79F92', roughness: 0.95 });
  addBox(root, [26, 0.1, 96], [0, 0.0, -20], cobble, { cast: false });                     // street + house plots
  addBox(root, [32, 0.12, 9], [21, 0.0, -34], cobble, { cast: false });                     // warehouse lane
  addBox(root, [22, 0.12, 14], [18, 0.0, -18], cobble, { cast: false });                    // open square (side door)
  for (const [x, z] of [[24.5, -13.0], [26.0, -14.2], [28.5, -12.6]]) addCyl(root, 0.85, 0.75, 2.3, [x, 1.15, z], ctx.texMat('md-barrel', tex.planks, { color: '#9C6B3F' }), { segs: 12 });
  addBox(root, [18, 0.12, 4.6], [-16, 0.0, -29], cobble, { cast: false });                  // alley floor
  addBox(root, [30, 0.12, 22], [0, 0.0, -60], cobble, { cast: false });                     // tower square
  // gutter stones along the street edges
  const gutter = ctx.solidMat('#7E776C', { roughness: 0.9 });
  for (const x of [-6.2, 6.2]) addBox(root, [0.5, 0.12, 88], [x, 0.07, -16], gutter, { cast: false });

  // ---- house rows (left faces +X, right faces -X)
  const L = Math.PI / 2;
  const R = -Math.PI / 2;
  const left: Array<[number, HouseOpts]> = [
    [16, { wall: '#EFE3C8', roof: '#9A4A36', door: true, sign: 'ROTI' }],
    [4.5, { wall: '#E8D2B0', roof: '#7A5A44', door: false }],           // the blank wall MC appears in front of
    [-6.5, { wall: '#F1E6D0', roof: '#A0553E', door: true, sign: 'KAIN' }],
    [-17.5, { wall: '#E3CFA8', roof: '#6E5240', door: true, floors: 3 }],
    [-40, { wall: '#EADCC0', roof: '#8F4632', door: true }],
  ];
  for (const [z, o] of left) addTimberHouse(root, ctx, [-12.5, 0, z], L, 10, 11, o);
  const right: Array<[number, HouseOpts]> = [
    [16, { wall: '#E6D4B4', roof: '#7A5A44', door: true }],
    [5, { wall: '#F0E2C6', roof: '#9A4A36', door: true, sign: 'BUAH', floors: 3 }],
    [-6, { wall: '#E9D9BC', roof: '#A0553E', door: true }],
    // z -17.5 left open: a small square in front of the warehouse side door so cameras can stand back
    [-48, { wall: '#E3CFA8', roof: '#8F4632', door: true }],
  ];
  for (const [z, o] of right) addTimberHouse(root, ctx, [12.5, 0, z], R, 10, 11, o);

  // ---- market stalls (awnings sway)
  const awnings: THREE.Group[] = [];
  awnings.push(addStall(root, ctx, [-6.9, 0, -2], L, '#B8453A', ['#F28C28', '#D7263D', '#F5D547']));
  awnings.push(addStall(root, ctx, [6.9, 0, -9], R, '#2E6E87', ['#7FB069', '#F28C28', '#8E44AD']));
  awnings.push(addStall(root, ctx, [-6.9, 0, -12], L, '#C9A04A', ['#C49A63', '#E8C98E', '#9C6B3F']));

  // ---- warehouse (gudang): hollow stone + plank shed, front door west (x 12), side door south (z -27)
  const WX = 26;
  const WZ = -34;
  const W2 = 8;   // half width x
  const D2 = 7;   // half depth z
  const H = 12;
  const shed = ctx.texMat('md-shed', tex.planks, { color: '#8C6A4A', roughness: 0.88 });
  const shedIn = ctx.solidMat('#3B2C20', { roughness: 0.95 });
  addBox(root, [W2 * 2, 0.14, D2 * 2], [WX, 0.07, WZ], ctx.texMat('md-floor', tex.planks, { color: '#6B5036', roughness: 0.9 }), { cast: false });
  // walls (west wall split around the 5-wide front door, south wall split around the 3.4-wide side door)
  addBox(root, [0.6, H, D2 - 2.5], [WX - W2, H / 2, WZ - D2 / 2 - 1.25], shed);
  addBox(root, [0.6, H, D2 - 2.5], [WX - W2, H / 2, WZ + D2 / 2 + 1.25], shed);
  addBox(root, [0.6, H - 7.2, 5.0], [WX - W2, 7.2 + (H - 7.2) / 2, WZ], shed);
  addBox(root, [0.6, H, D2 * 2], [WX + W2, H / 2, WZ], shed);
  addBox(root, [W2 * 2, H, 0.6], [WX, H / 2, WZ - D2], shed);
  addBox(root, [W2 + 0.3, H, 0.6], [WX - W2 / 2 - 2.05, H / 2, WZ + D2], shed);
  addBox(root, [W2 - 3.7, H, 0.6], [WX + 1.7 + 4.1 + (W2 - 3.7) / 2 - 2.05, H / 2, WZ + D2], shed);
  addBox(root, [3.4, H - 6.2, 0.6], [WX + 2.0, 6.2 + (H - 6.2) / 2, WZ + D2], shed);
  // inner dark lining (0.06 inside), stone footing, roof, big hanging doors (front one open)
  addBox(root, [W2 * 2 - 1.3, H - 0.3, 0.06], [WX, H / 2, WZ - D2 + 0.36], shedIn, { cast: false });
  addBox(root, [W2 * 2 + 0.8, 0.9, D2 * 2 + 0.8], [WX, 0.45, WZ], ctx.texMat('md-stone', tex.limestone, { color: '#BDB4A3', roughness: 0.92 }), { cast: false });
  addGableRoof(root, W2 * 2 + 0.6, D2 * 2 + 0.6, 4.2, 0.7, ctx.texMat('md-roof-shed', tex.roofTile('#6E5240', 3, 2), { roughness: 0.85 }), shed, [WX, H, WZ], 0);
  const doorMat = ctx.texMat('md-door', tex.planks, { color: '#5A3A22', roughness: 0.85 });
  addBox(root, [3.2, 6.0, 0.18], [WX + 2.0, 3.0, WZ + D2 + 0.4], doorMat);                                // side door (closed)
  addBox(root, [0.3, 0.3, 0.2], [WX + 3.2, 3.2, WZ + D2 + 0.55], ctx.solidMat('#262B36', { metalness: 0.6 }));
  const gsign = ctx.texMat('md-gsign', tex.signText('GUDANG', '#3A2A1E', '#F3D9A4'));
  addBox(root, [4.0, 1.1, 0.12], [WX - W2 - 0.4, 9.4, WZ], gsign, { rot: [0, -Math.PI / 2, 0] });
  // crates + barrels + hay inside (the attacker hides behind the big stack at (24, 0, -36))
  const crate = ctx.texMat('md-crate', tex.planks, { color: '#B08452', roughness: 0.85 });
  for (const [x, y, z, s] of [
    [30.5, 1.25, -37.5, 2.5], [30.5, 3.75, -37.5, 2.5], [32.8, 1.25, -37.5, 2.5], [32.8, 1.25, -35.0, 2.2],
    [23.0, 1.0, -39.5, 2.0], [25.0, 1.0, -39.5, 2.0], [24.0, 3.0, -39.5, 2.0], [32.5, 1.0, -30.0, 2.0],
  ] as Array<[number, number, number, number]>) {
    addBox(root, [s, s, s], [x, y, z], crate);
    addBox(root, [s + 0.06, 0.24, 0.12], [x, y, z + s / 2 + 0.03], ctx.solidMat('#6B4A2C'));
  }
  for (const [x, z] of [[20.6, -39.4], [21.8, -38.2], [33.0, -40.0]]) {
    addCyl(root, 0.85, 0.75, 2.3, [x, 1.15, z], ctx.texMat('md-barrel', tex.planks, { color: '#9C6B3F' }), { segs: 12 });
    addCyl(root, 0.9, 0.9, 0.16, [x, 1.7, z], ctx.solidMat('#3A3F4A', { metalness: 0.5 }), { segs: 12 });
  }
  const wlamp = ctx.mat('md-wlamp', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#FFE6A8', emissive: '#FFB65C', emissiveIntensity: 0.9 });
    ctx.nightEmissives.push({ mat: m, kind: 'lamp' });
    return m;
  });
  addBox(root, [0.5, 0.7, 0.5], [WX + 6, 6.5, WZ - D2 + 0.7], wlamp, { cast: false });
  addBox(root, [0.5, 0.7, 0.5], [WX - 4, 6.5, WZ - D2 + 0.7], wlamp, { cast: false });
  const fill = new THREE.PointLight('#FFD9A0', 30, 26, 1.6); // warm fill so faces read inside the shed
  fill.position.set(WX - 2, 7.5, WZ);
  root.add(fill);

  // ---- alley: laundry lines between the left houses (sway)
  const laundry: THREE.Mesh[] = [];
  const clothCols = ['#E6D4B4', '#B8453A', '#2E6E87', '#C9A04A', '#F3E6CC'];
  for (let k = 0; k < 3; k++) {
    const x = -10 - k * 4.5;
    addCyl(root, 0.03, 0.03, 4.8, [x, 8.4, -29], ctx.solidMat('#E8DCC4'), { rot: [Math.PI / 2, 0, 0], segs: 4 });
    for (let i = 0; i < 3; i++) {
      const m = addBox(root, [1.1, 1.4, 0.06], [x + 0.3 * i, 7.65, -30.6 + i * 1.5], ctx.solidMat(clothCols[(k + i) % 5], { roughness: 0.9 }), { rot: [0, Math.PI / 2, 0] });
      laundry.push(m);
    }
  }
  addBox(root, [0.6, 9, 12], [-24.5, 4.5, -29], ctx.texMat('md-stone2', tex.limestone, { color: '#A9A091' }));   // alley dead end

  // ---- guard post near the tower square
  const gp = new THREE.Group();
  gp.position.set(-10.5, 0, -51);
  gp.scale.setScalar(1.4);
  root.add(gp);
  addBox(gp, [4.4, 6.0, 4.0], [0, 3.0, 0], ctx.texMat('md-stone', tex.limestone, { color: '#BDB4A3', roughness: 0.92 }));
  addBox(gp, [2.4, 3.2, 0.2], [0, 3.4, 2.05], ctx.solidMat('#2A231E'));
  addHipRoof(gp, 4.4, 4.0, 2.2, 0.4, ctx.texMat('md-roof-gp', tex.roofTile('#2E5E73', 2, 2)), [0, 6.0, 0]);
  addCyl(gp, 0.1, 0.1, 9, [2.6, 4.5, 2.2], ctx.solidMat('#3A2A1E'), { segs: 6 });
  const flag = addBox(gp, [2.0, 1.3, 0.06], [3.6, 8.3, 2.2], ctx.solidMat('#2E5E73', { roughness: 0.8 }));
  for (const sx of [-2.8, -3.2]) addCyl(gp, 0.06, 0.06, 5.2, [sx, 2.6, 2.4], ctx.solidMat('#5A3A22'), { segs: 6, rot: [0, 0, 0.12] });

  // ---- bell tower (closes the vista): stone shaft, open belfry with a swinging bell, clock, tiled spire
  const tw = new THREE.Group();
  tw.position.set(0, 0, -66);
  tw.scale.setScalar(1.7); // the bell tower must dominate 2-storey (20+ stud) houses
  root.add(tw);
  const tstone = ctx.texMat('md-tower', tex.limestone, { color: '#C8BFAE', roughness: 0.92 });
  addBox(tw, [8, 20, 8], [0, 10, 0], tstone);
  addBox(tw, [8.8, 0.8, 8.8], [0, 20.4, 0], ctx.solidMat('#9E9583'));
  for (const [x, z] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]]) addBox(tw, [1.0, 6.0, 1.0], [x, 23.8, z], tstone);
  addBox(tw, [8.8, 0.8, 8.8], [0, 27.2, 0], ctx.solidMat('#9E9583'));
  addHipRoof(tw, 8.8, 8.8, 7.0, 0.3, ctx.texMat('md-spire', tex.roofTile('#2E5E73', 2, 2)), [0, 27.6, 0]);
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 26.4, 0);
  tw.add(bellPivot);
  const bronze = ctx.solidMat('#B8862E', { roughness: 0.35, metalness: 0.7 });
  addCyl(bellPivot, 0.9, 1.9, 2.8, [0, -1.8, 0], bronze, { segs: 16 });
  addCyl(bellPivot, 0.2, 0.2, 0.6, [0, -3.3, 0], ctx.solidMat('#5A4A30', { metalness: 0.5 }));
  addBox(tw, [6.4, 0.4, 0.4], [0, 26.6, 0], ctx.solidMat(WOOD));
  // clock face on the street side + hands
  addCyl(tw, 2.4, 2.4, 0.2, [0, 16.0, 4.05], ctx.texMat('md-clock', tex.clockFace), { segs: 32, rot: [Math.PI / 2, 0, 0] });
  const hourHand = new THREE.Group();
  hourHand.position.set(0, 16.0, 4.22);
  tw.add(hourHand);
  addBox(hourHand, [0.18, 1.3, 0.06], [0, 0.65, 0], ctx.solidMat('#1F2937'));
  const minHand = new THREE.Group();
  minHand.position.set(0, 16.0, 4.28);
  tw.add(minHand);
  addBox(minHand, [0.12, 1.9, 0.06], [0, 0.95, 0], ctx.solidMat('#1F2937'));
  addDoor(tw, ctx, [0, 0, 4.0], 0, '#5A3A22', '#9E9583', 3.4, 6.2);

  // ---- lanterns + banners along the street
  // right-side lamps stop before the warehouse lane (z -32 / -44 stood in the lane shots)
  for (const z of [10, -2, -14, -26, -38]) addLanternPost(root, ctx, [-7.4, 0, z], 8.5);
  for (const z of [4, -8, -20]) addLanternPost(root, ctx, [7.4, 0, z], 8.5);
  const banners: THREE.Mesh[] = [];
  for (const [x, z, c] of [[-7.2, 0, '#B8453A'], [7.2, -12, '#2E6E87'], [-7.2, -24, '#C9A04A']] as Array<[number, number, string]>) {
    const b = addBox(root, [0.08, 2.6, 1.2], [x + Math.sign(x) * -0.4, 8.6, z], ctx.solidMat(c, { roughness: 0.8 }));
    banners.push(b);
  }

  // ---- far town ring (simple roofs so every gap shows more town) + rolling hills
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const x = Math.cos(a) * 62;
    const z = -20 + Math.sin(a) * 62;
    if (z > 20) continue;
    addTimberHouse(root, ctx, [x, 0, z], -a - Math.PI / 2, 9, 9, { wall: ['#EFE3C8', '#E3CFA8', '#F1E6D0'][i % 3], roof: ['#9A4A36', '#6E5240', '#A0553E'][i % 3], floors: 2 });
  }

  // ---- crossing cart (moves along X at the far end of the street, wheels turn)
  const cart = new THREE.Group();
  root.add(cart);
  addBox(cart, [4.4, 0.3, 2.6], [0, 1.6, 0], crate);
  addBox(cart, [4.4, 1.2, 0.16], [0, 2.3, 1.25], crate);
  addBox(cart, [4.4, 1.2, 0.16], [0, 2.3, -1.25], crate);
  for (let k = 0; k < 5; k++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), ctx.solidMat(['#F28C28', '#7FB069', '#D7263D'][k % 3], { roughness: 0.6 }));
    b.position.set(-1.4 + k * 0.7, 2.1, 0);
    cart.add(b);
  }
  const wheels: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const w = addCyl(cart, 1.0, 1.0, 0.25, [0, 1.0, s * 1.45], ctx.solidMat('#5A3A22'), { segs: 10, rot: [Math.PI / 2, 0, 0] });
    wheels.push(w);
  }
  addBox(cart, [3.0, 0.16, 0.16], [3.6, 1.6, 0], crate);

  addR6Character(root, ctx, [0, 0, 0], 0);

  const swingers: THREE.Object3D[] = [];
  root.traverse((o) => o.userData.swing && swingers.push(o));
  ctx.animators.push((_, t) => {
    awnings.forEach((a, i) => (a.rotation.x = Math.sin(t * 1.7 + i) * 0.05));
    laundry.forEach((m, i) => (m.rotation.x = Math.sin(t * 2.2 + i * 0.8) * 0.18));
    banners.forEach((b, i) => (b.rotation.x = Math.sin(t * 1.9 + i) * 0.1));
    swingers.forEach((s, i) => (s.rotation.x = Math.sin(t * 1.4 + i) * 0.08));
    flag.rotation.y = Math.sin(t * 2.5) * 0.25;
    bellPivot.rotation.z = Math.sin(t * 2.0) * 0.12;
    minHand.rotation.z = -t * 0.5;
    hourHand.rotation.z = -t * 0.042 - 1.2;
    // cart crosses the tower square every 24 s
    const u = ((t / 24) % 1) * 2 - 1;
    cart.position.set(u * 22, 0, -54);
    wheels.forEach((w) => (w.rotation.y = -(u * 22) / 1.0));
  });

  ctx.applyMood('day');
  return {
    name: 'Medieval Market Town (Senja)',
    root,
    spots: SPOTS,
    setMood: (mood) => ctx.applyMood(mood),
    update: (dt, elapsed) => {
      for (const fn of ctx.animators) fn(dt, elapsed);
    },
    dispose: () => disposeMap(root, tex),
  };
}
