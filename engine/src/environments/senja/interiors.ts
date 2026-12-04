import * as THREE from 'three';
import {
  addBox,
  addCyl,
  addDoor,
  addR6Character,
  createMapContext,
  disposeMap,
  MapContext,
  MapMood,
  V3,
} from './kit';
import { BuiltProceduralMap, CameraSpot } from './buildSenjaTerrace';
import { createTextureSet } from './textures';

export type InteriorKind = 'classroom' | 'hallway' | 'living_room' | 'kitchen' | 'bedroom';

const INTERIOR_LABELS: Record<InteriorKind, string> = {
  classroom: 'Senja Academy Classroom',
  hallway: 'Senja Academy Hallway',
  living_room: 'Senja Living Room',
  kitchen: 'Senja Kitchen & Dining',
  bedroom: 'Senja Hero Bedroom',
};

const INTERIOR_SPOTS: CameraSpot[] = [
  { id: 'main', label: 'Stage Front', pos: [0, 7.2, 16.8], target: [0, 4.2, -3.5], fov: 52 },
  { id: 'wide', label: 'High Corner Wide', pos: [-9.8, 9.8, 17.5], target: [1.0, 3.8, -3.5], fov: 54 },
  { id: 'detail', label: 'Close-Up R6 & Stage', pos: [5.8, 5.2, 11.2], target: [-0.5, 3.8, -3.0], fov: 48 },
];

// ===========================================================================
// SHARED STAGE SHELL & INTERIOR PROPS
// ===========================================================================

function buildRoomShell(
  ctx: MapContext,
  opts: {
    wall: string;
    wainscot?: string;
    floorMap: THREE.Texture;
    baseboard?: string;
    height?: number;
    backZ?: number;
  },
) {
  const h = opts.height ?? 12.5;
  const backZ = opts.backZ ?? -8.0;
  const depth = 10.0 - backZ;
  const midZ = (backZ + 10.0) / 2;
  const wallMat = ctx.texMat('rm-wall', ctx.tex.stucco(opts.wall, 3, 2), { roughness: 0.88 });
  const floorMat = ctx.texMat('rm-floor', opts.floorMap, { roughness: 0.65 });
  const trimMat = ctx.solidMat(opts.baseboard ?? '#F8FAFC', { roughness: 0.72 });
  const ceilMat = ctx.solidMat('#F4EFE6', { roughness: 0.9 });

  // Floor (y = 0, z in [backZ, 10])
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(27, depth + 2), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, midZ);
  floor.receiveShadow = true;
  ctx.root.add(floor);

  // Back and side walls (castShadow = false so directional light illuminates furniture cleanly)
  addBox(ctx.root, [27.4, h, 0.6], [0, h / 2, backZ - 0.3], wallMat, { cast: false });
  for (const sx of [-13.3, 13.3]) {
    addBox(ctx.root, [0.6, h, depth + 0.6], [sx, h / 2, midZ - 0.3], wallMat, { cast: false });
  }
  // Partial ceiling over back zone (castShadow = false)
  addBox(ctx.root, [27.0, 0.5, 2.0 - backZ + 0.2], [0, h + 0.25, (backZ + 2.0) / 2], ceilMat, { cast: false, receive: false });

  // Non-overlapping baseboards + crown moulding (trimmed at inner corners)
  addBox(ctx.root, [25.68, 0.7, 0.16], [0, 0.35, backZ + 0.08], trimMat, { cast: false });
  addBox(ctx.root, [25.56, 0.5, 0.22], [0, h - 0.25, backZ + 0.11], trimMat, { cast: false });
  for (const sx of [-12.92, 12.92]) {
    addBox(ctx.root, [0.16, 0.7, depth], [sx, 0.35, midZ], trimMat, { cast: false });
    addBox(ctx.root, [0.22, 0.5, depth], [Math.sign(sx) * 12.89, h - 0.25, midZ], trimMat, { cast: false });
  }

  // Wainscot starts cleanly ABOVE baseboards (y = 0.70..3.80, zero overlap)
  if (opts.wainscot) {
    const wMat = ctx.solidMat(opts.wainscot, { roughness: 0.85 });
    addBox(ctx.root, [25.8, 3.1, 0.1], [0, 2.25, backZ + 0.05], wMat, { cast: false });
    for (const sx of [-12.95, 12.95]) {
      addBox(ctx.root, [0.1, 3.1, depth], [sx, 2.25, midZ], wMat, { cast: false });
    }
  }
}

function addInteriorWindow(
  ctx: MapContext,
  pos: V3,
  rotY: number,
  w = 4.4,
  h = 4.2,
  curtainColor?: string,
): THREE.MeshStandardMaterial {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  ctx.root.add(g);

  const trimMat = ctx.solidMat('#F8FAFC', { roughness: 0.72 });
  const paneMat = new THREE.MeshStandardMaterial({
    map: ctx.tex.windowSky(false),
    emissive: '#FFFFFF',
    emissiveMap: ctx.tex.windowSky(false),
    emissiveIntensity: 0.5,
    roughness: 0.25,
  });

  addBox(g, [w + 0.5, h + 0.5, 0.16], [0, 0, 0.04], trimMat, { cast: false });
  addBox(g, [w, h, 0.08], [0, 0, 0.12], paneMat, { cast: false, receive: false });
  addBox(g, [0.16, h, 0.1], [0, 0, 0.16], trimMat, { cast: false });
  addBox(g, [w * 0.5 - 0.08, 0.16, 0.1], [-w * 0.25 - 0.04, 0, 0.16], trimMat, { cast: false });
  addBox(g, [w * 0.5 - 0.08, 0.16, 0.1], [w * 0.25 + 0.04, 0, 0.16], trimMat, { cast: false });
  addBox(g, [w + 0.7, 0.2, 0.35], [0, -h / 2 - 0.35, 0.18], trimMat);

  if (curtainColor) {
    const cMat = ctx.solidMat(curtainColor, { roughness: 0.88 });
    for (const sx of [-1, 1]) {
      addBox(g, [1.05, h + 0.7, 0.22], [sx * (w / 2 + 0.32), 0.05, 0.22], cMat);
    }
    addBox(g, [w + 2.8, 0.16, 0.16], [0, h / 2 + 0.48, 0.26], ctx.solidMat('#78350F'));
  }
  return paneMat;
}

function addChair(parent: THREE.Object3D, ctx: MapContext, pos: V3, rotY = 0, seatColor = '#B45309', legColor = '#475569') {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);

  const sMat = ctx.solidMat(seatColor, { roughness: 0.75 });
  const lMat = ctx.solidMat(legColor, { roughness: 0.6 });
  for (const [lx, lz] of [[-0.64, -0.64], [0.64, -0.64], [-0.64, 0.64], [0.64, 0.64]]) {
    addBox(g, [0.18, 1.8, 0.18], [lx, 0.9, lz], lMat);
  }
  addBox(g, [1.6, 0.2, 1.6], [0, 1.9, 0], sMat);
  addBox(g, [1.6, 1.7, 0.2], [0, 2.85, -0.7], sMat);
  return g;
}

function addTable(parent: THREE.Object3D, ctx: MapContext, pos: V3, w: number, d: number, h = 2.7, topColor = '#92400E', legColor = '#5E341C') {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);
  const tMat = ctx.solidMat(topColor, { roughness: 0.7 });
  const lMat = ctx.solidMat(legColor, { roughness: 0.75 });
  const topThick = 0.24;
  const legH = Math.max(0.4, h - topThick);
  addBox(g, [w, topThick, d], [0, h - topThick / 2, 0], tMat);
  for (const [lx, lz] of [[-w / 2 + 0.3, -d / 2 + 0.3], [w / 2 - 0.3, -d / 2 + 0.3], [-w / 2 + 0.3, d / 2 - 0.3], [w / 2 - 0.3, d / 2 - 0.3]]) {
    addBox(g, [0.22, legH, 0.22], [lx, legH / 2, lz], lMat);
  }
  return g;
}

function addPottedPlant(ctx: MapContext, pos: V3, scale = 1) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.scale.setScalar(scale);
  ctx.root.add(g);
  addCyl(g, 0.65, 0.48, 1.25, [0, 0.625, 0], ctx.solidMat('#C95D48', { roughness: 0.85 }), { segs: 10 });
  const leaf = ctx.solidMat('#3D8C48', { roughness: 0.85, flatShading: true });
  for (const [ox, oy, oz, r] of [[0, 1.85, 0, 0.95], [0.55, 2.35, 0.2, 0.62], [-0.5, 2.3, -0.15, 0.64]]) {
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leaf);
    s.position.set(ox, oy, oz);
    s.castShadow = true;
    g.add(s);
  }
}

function addBookshelf(ctx: MapContext, pos: V3, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  ctx.root.add(g);
  const wood = ctx.solidMat('#78472A', { roughness: 0.8 });
  addBox(g, [3.8, 7.2, 1.3], [0, 3.6, 0], wood);
  const spineColors = ['#E05A47', '#2E7D87', '#F5A623', '#3B82F6', '#10B981', '#8B5CF6'];
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = 1.4 + shelf * 2.0;
    addBox(g, [3.4, 1.45, 0.95], [0, sy, 0.22], ctx.solidMat('#4A2C1A'), { cast: false });
    for (let b = 0; b < 6; b++) {
      addBox(g, [0.42, 1.15, 0.72], [-1.25 + b * 0.5, sy - 0.12, 0.35], ctx.solidMat(spineColors[(shelf + b) % spineColors.length]));
    }
  }
}

function addWallClock(ctx: MapContext, pos: V3, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  ctx.root.add(g);
  addCyl(g, 0.9, 0.9, 0.18, [0, 0, 0], ctx.solidMat('#334155'), { segs: 16, rot: [Math.PI / 2, 0, 0] });
  addCyl(g, 0.78, 0.78, 0.2, [0, 0, 0.04], ctx.texMat('rm-clock', ctx.tex.clockFace), { segs: 16, rot: [Math.PI / 2, 0, 0], cast: false });
}

function addPendantLamp(ctx: MapContext, pos: V3, shadeColor = '#F5A623'): THREE.MeshStandardMaterial {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  ctx.root.add(g);
  addCyl(g, 0.05, 0.05, 2.2, [0, 1.1, 0], ctx.solidMat('#262B36'), { segs: 8, cast: false });
  addCyl(g, 0.45, 1.25, 0.85, [0, 0, 0], ctx.solidMat(shadeColor, { roughness: 0.5 }), { segs: 12 });
  const bulb = ctx.mat(`pendant-bulb:${shadeColor}`, () => {
    const m = new THREE.MeshStandardMaterial({ color: '#FFF5D6', emissive: '#FFE4A3', emissiveIntensity: 0.7 });
    ctx.nightEmissives.push({ mat: m, kind: 'lamp' });
    return m;
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), bulb);
  s.position.y = -0.35;
  s.castShadow = false;
  g.add(s);
  return bulb;
}

// ===========================================================================
// 5 INTERIOR BUILDERS
// ===========================================================================

function buildClassroom(ctx: MapContext) {
  buildRoomShell(ctx, { wall: '#FFF8EC', wainscot: '#6B9E78', floorMap: ctx.tex.planks });

  // Green chalkboard with Matematika material + chalk tray + clock + 2 posters
  const boardTex = ctx.tex.boardText(
    ['SENJA ACADEMY', 'MATERI: MATEMATIKA', '2x + 5 = 15  |  PR HAL. 42'],
    '#1F4D3A',
    '#8B5A2B',
    '#F8FAFC',
  );
  addBox(ctx.root, [13.0, 5.4, 0.2], [0, 6.8, -7.8], ctx.texMat('cls-board', boardTex, { roughness: 0.75 }), { cast: false });
  addBox(ctx.root, [12.4, 0.24, 0.5], [0, 3.98, -7.45], ctx.solidMat('#8B5A2B'));
  addWallClock(ctx, [0, 10.6, -7.86]);

  const p1 = ctx.tex.boardText(['BELAJAR!'], '#D95D48', '#F5EFE4', '#FFFFFF');
  const p2 = ctx.tex.boardText(['NILAI A+'], '#2E7D87', '#F5EFE4', '#FFFDF7');
  addBox(ctx.root, [2.3, 3.0, 0.14], [-8.8, 7.2, -7.82], ctx.texMat('cls-p1', p1), { cast: false });
  addBox(ctx.root, [2.1, 2.8, 0.14], [7.9, 7.2, -7.82], ctx.texMat('cls-p2', p2), { cast: false });

  // Left wall windows (sill >= 3.0 above floor) & right wall 7.4-tall door
  const winMats = [
    addInteriorWindow(ctx, [-12.85, 6.2, -3.5], Math.PI / 2, 4.4, 4.2),
    addInteriorWindow(ctx, [-12.85, 6.2, 3.5], Math.PI / 2, 4.4, 4.2),
  ];
  addDoor(ctx.root, ctx, [12.84, 0, -4.0], -Math.PI / 2, '#8B4A2B', '#F8FAFC', 4.0, 7.4);

  // Teacher desk in front-left corner (outside center stage x in [-6,6], z in [-3,5])
  addTable(ctx.root, ctx, [-8.8, 0, -5.2], 4.6, 2.2, 2.7, '#78472A', '#5E341C');
  addBox(ctx.root, [3.8, 2.46, 1.4], [-8.8, 1.23, -5.2], ctx.solidMat('#925A38'));
  addChair(ctx.root, ctx, [-8.8, 0, -7.1], 0, '#1E3A5F', '#334155');
  addBox(ctx.root, [1.4, 0.14, 1.0], [-8.8, 2.77, -5.0], ctx.solidMat('#334155'));
  addBox(ctx.root, [1.4, 0.95, 0.12], [-8.8, 3.3, -5.45], ctx.solidMat('#38BDF8'), { cast: false });
  addCyl(ctx.root, 0.14, 0.3, 0.4, [-10.2, 2.9, -5.0], ctx.solidMat('#F5A623'), { segs: 8 });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), ctx.solidMat('#2E7D87'));
  globe.position.set(-10.2, 3.6, -5.0);
  ctx.root.add(globe);

  // 4 Student desks & chairs along left & right aisles so center actor stage stays open
  for (const dx of [-8.8, 8.8]) {
    for (const dz of [-0.6, 3.6]) {
      addTable(ctx.root, ctx, [dx, 0, dz], 3.2, 2.0, 2.6, '#E9BE6B', '#475569');
      addChair(ctx.root, ctx, [dx, 0, dz + 1.85], Math.PI, '#2E7D87', '#334155');
      addBox(ctx.root, [1.1, 0.18, 0.85], [dx - 0.3, 2.69, dz], ctx.solidMat('#FFFFFF'));
    }
  }

  addBookshelf(ctx, [10.8, 0, -7.15], 0);
  addPottedPlant(ctx, [6.4, 0, -6.9], 1.1);
  return winMats;
}

function buildHallway(ctx: MapContext) {
  buildRoomShell(ctx, {
    wall: '#FBF5EA',
    wainscot: '#2E7D87',
    floorMap: ctx.tex.tileChecker('#F5EFE4', '#DFD4BE', 10, 7),
    height: 12.2,
  });

  // Terracotta runner between side & central doorways (outside (0,0,0) actor footing)
  addBox(ctx.root, [24, 0.06, 3.0], [0, 0.03, -4.5], ctx.solidMat('#C95D48', { roughness: 0.92 }), { cast: false });

  // Central classroom door (7.4 high x 4.2 wide) + plaque + banner
  addDoor(ctx.root, ctx, [0, 0, -7.84], 0, '#7C3E26', '#F8FAFC', 4.2, 7.4);
  const plaque = ctx.tex.signText('KELAS 2-A', '#1E3A5F', '#FFF8EE');
  addBox(ctx.root, [2.8, 0.8, 0.16], [0, 8.3, -7.84], ctx.texMat('hl-plq', plaque), { cast: false });
  const banner = ctx.tex.signText('SENJA ACADEMY', '#7C2D12', '#FFE6BA');
  addBox(ctx.root, [12.0, 1.8, 0.18], [0, 10.4, -7.84], ctx.texMat('hl-ban', banner), { cast: false });

  // 12 Coastal-teal lockers flanking central door (clear of wainscot -7.90)
  const lockerA = ctx.solidMat('#2E7D87', { roughness: 0.45, metalness: 0.25 });
  const lockerB = ctx.solidMat('#23646E', { roughness: 0.45, metalness: 0.25 });
  const silver = ctx.solidMat('#CBD5E1', { metalness: 0.65 });
  const lockerXs = [-11.4, -9.8, -8.2, -6.6, -5.0, -3.4, 3.4, 5.0, 6.6, 8.2, 9.8, 11.4];
  lockerXs.forEach((lx, i) => {
    addBox(ctx.root, [1.5, 7.2, 1.2], [lx, 3.6, -7.24], i % 2 === 0 ? lockerA : lockerB);
    addBox(ctx.root, [0.14, 0.55, 0.08], [lx + 0.45, 3.7, -6.58], silver);
    addBox(ctx.root, [0.9, 0.16, 0.05], [lx, 6.4, -6.6], silver, { cast: false });
  });

  // Left wall glass trophy cabinet + 7.4-tall side exit door
  const cab = new THREE.Group();
  cab.position.set(-12.2, 0, 2.2);
  cab.rotation.y = Math.PI / 2;
  ctx.root.add(cab);
  addBox(cab, [5.0, 6.8, 1.2], [0, 3.4, 0], ctx.solidMat('#78472A'));
  addBox(cab, [4.4, 5.2, 0.08], [0, 3.8, 0.65], ctx.solidMat('#BAE6FD', { roughness: 0.15 }), { cast: false });
  const gold = ctx.solidMat('#F5A623', { roughness: 0.3, metalness: 0.7 });
  for (const tx of [-1.4, 0, 1.4]) {
    addCyl(cab, 0.35, 0.18, 0.8, [tx, 3.2, 0.1], gold, { segs: 10 });
  }
  addDoor(ctx.root, ctx, [-12.84, 0, -4.5], Math.PI / 2, '#475569', '#F8FAFC', 4.0, 7.4);
  const exitTex = ctx.tex.signText('EXIT', '#15803D', '#FFFFFF');
  addBox(ctx.root, [2.0, 0.8, 0.18], [-12.78, 8.3, -4.5], ctx.texMat('hl-exit', exitTex), { rot: [0, Math.PI / 2, 0], cast: false });

  // Right wall cork notice board + 2 benches outside center stage (seat top = 2.0)
  const noticeTex = ctx.tex.boardText(['PENGUMUMAN SEKOLAH', 'FESTIVAL SENJA SABTU 19.00', 'JAGA KEBERSIHAN'], '#D9A76A', '#78472A', '#1E293B');
  addBox(ctx.root, [5.4, 3.4, 0.18], [12.8, 5.6, 1.5], ctx.texMat('hl-not', noticeTex), { rot: [0, -Math.PI / 2, 0], cast: false });

  for (const cx of [-9.2, 9.2]) {
    addBox(ctx.root, [4.2, 0.24, 1.4], [cx, 1.88, 3.4], ctx.texMat(`hl-bnch:${cx}`, ctx.tex.planks));
    for (const legOff of [-1.6, 1.6]) {
      addBox(ctx.root, [0.3, 1.76, 1.2], [cx + legOff, 0.88, 3.4], ctx.solidMat('#262B36'));
    }
  }

  // 3 Glowing ceiling light panels
  const panelMat = ctx.mat('hl-ceil-panel', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#FFFDF7', emissive: '#FFF4D6', emissiveIntensity: 0.9 });
    ctx.nightEmissives.push({ mat: m, kind: 'lamp' });
    return m;
  });
  for (const lx of [-7.5, 0, 7.5]) {
    addBox(ctx.root, [3.6, 0.18, 1.4], [lx, 12.15, -2.5], panelMat, { cast: false });
  }
  return [] as THREE.MeshStandardMaterial[];
}

function buildLivingRoom(ctx: MapContext) {
  buildRoomShell(ctx, { wall: '#FAF3E7', floorMap: ctx.tex.planks, backZ: -11.0 });
  // Terracotta accent band on back wall (above baseboard)
  addBox(ctx.root, [25.8, 0.5, 0.12], [0, 3.2, -10.94], ctx.solidMat('#C95D48'), { cast: false });

  // Two-layer woven rug with +0.06 vertical separation (zero z-fighting, behind actor zone)
  addBox(ctx.root, [11.2, 0.06, 4.4], [-0.8, 0.03, -5.2], ctx.solidMat('#D8B48A', { roughness: 0.95 }), { cast: false });
  addBox(ctx.root, [9.8, 0.06, 3.4], [-0.8, 0.09, -5.2], ctx.solidMat('#2E7D87', { roughness: 0.95 }), { cast: false });

  // Plush L-shaped teal-blue sofa (seat top = 2.0, chaise strictly separate from coffee table)
  const sofaMat = ctx.solidMat('#2B6E7D', { roughness: 0.88 });
  const coralCush = ctx.solidMat('#E05A47', { roughness: 0.85 });
  const creamCush = ctx.solidMat('#FFF8EE', { roughness: 0.85 });
  addBox(ctx.root, [7.8, 2.0, 3.2], [-1.3, 1.0, -9.0], sofaMat);
  addBox(ctx.root, [9.6, 2.4, 0.9], [-0.4, 2.2, -10.45], sofaMat);
  addBox(ctx.root, [0.9, 2.6, 3.2], [-4.75, 1.3, -9.0], sofaMat);
  addBox(ctx.root, [0.9, 2.6, 6.2], [3.95, 1.3, -7.5], sofaMat);
  // Chaise wing extending to z = -4.4 (1.3+ stud gap from coffee table at [-2.1, 0, -4.8])
  addBox(ctx.root, [3.0, 2.0, 6.2], [2.4, 1.0, -7.5], sofaMat);
  addBox(ctx.root, [1.2, 1.1, 0.4], [-3.2, 2.55, -9.5], coralCush, { rot: [-0.25, 0, 0.15] });
  addBox(ctx.root, [1.2, 1.1, 0.4], [2.1, 2.55, -9.5], creamCush, { rot: [-0.25, 0, -0.15] });

  // Low coffee table resting cleanly ON top rug surface y = 0.12 (1.3 stud clearance from chaise)
  addTable(ctx.root, ctx, [-2.1, 0.12, -4.8], 4.2, 2.2, 1.75, '#8B5A2B', '#5E341C');
  addBox(ctx.root, [1.6, 0.12, 1.1], [-2.1, 1.93, -4.8], ctx.solidMat('#F5EFE4'));
  addCyl(ctx.root, 0.22, 0.18, 0.32, [-2.4, 2.15, -4.8], coralCush, { segs: 10 });
  addCyl(ctx.root, 0.22, 0.18, 0.32, [-1.7, 2.15, -4.7], coralCush, { segs: 10 });

  // Cosy ochre armchair outside center stage (x = -9.2, seat top = 2.0)
  const arm = new THREE.Group();
  arm.position.set(-9.2, 0, -4.5);
  arm.rotation.y = 0.55;
  ctx.root.add(arm);
  const armMat = ctx.solidMat('#E9BE6B', { roughness: 0.86 });
  addBox(arm, [3.2, 2.0, 3.0], [0, 1.0, 0], armMat);
  addBox(arm, [3.2, 2.2, 0.75], [0, 2.3, -1.12], armMat);
  for (const sx of [-1.45, 1.45]) addBox(arm, [0.55, 2.6, 2.8], [sx, 1.3, 0], armMat);

  // Media console + glowing widescreen TV on right wall (clear of stage)
  const tvGrp = new THREE.Group();
  tvGrp.position.set(12.1, 0, -5.5);
  tvGrp.rotation.y = -Math.PI / 2;
  ctx.root.add(tvGrp);
  addBox(tvGrp, [6.4, 2.2, 1.6], [0, 1.1, 0], ctx.solidMat('#5E341C'));
  addBox(tvGrp, [5.8, 3.4, 0.24], [0, 4.9, -0.35], ctx.solidMat('#111827'));
  const tvScreen = ctx.mat('lr-tv', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0EA5E9', emissiveIntensity: 0.85 });
    ctx.nightEmissives.push({ mat: m, kind: 'aqua' });
    return m;
  });
  addBox(tvGrp, [5.3, 2.95, 0.06], [0, 4.9, -0.18], tvScreen, { cast: false });

  // Curtained back windows + framed sunset painting + bookshelf + plants + 7.4-tall door
  const winMats = [
    addInteriorWindow(ctx, [-8.2, 6.4, -10.88], 0, 3.6, 4.2, '#C95D48'),
    addInteriorWindow(ctx, [8.2, 6.4, -10.88], 0, 3.6, 4.2, '#C95D48'),
  ];
  const artTex = ctx.tex.boardText(['SENJA BAY', '~'], '#F59E0B', '#78350F', '#FFF8EE');
  addBox(ctx.root, [3.4, 2.2, 0.14], [0, 7.0, -10.88], ctx.texMat('lr-art', artTex), { cast: false });
  addBookshelf(ctx, [-12.1, 0, 4.2], Math.PI / 2);
  addPottedPlant(ctx, [11.4, 0, -9.6], 1.15);
  addPottedPlant(ctx, [-11.4, 0, -9.6], 0.95);
  addDoor(ctx.root, ctx, [-12.84, 0, -1.8], Math.PI / 2, '#8B4A2B', '#F8FAFC', 4.0, 7.4);
  addPendantLamp(ctx, [0, 10.2, -5.5], '#F5A623');
  return winMats;
}

function buildKitchen(ctx: MapContext) {
  buildRoomShell(ctx, {
    wall: '#FFF8EC',
    floorMap: ctx.tex.tileChecker('#FFF4DF', '#E5CBB0', 10, 7),
  });

  const cabWhite = ctx.solidMat('#F8FAFC', { roughness: 0.72 });
  const walnut = ctx.solidMat('#6D4325', { roughness: 0.55 });
  const steel = ctx.solidMat('#CBD5E1', { roughness: 0.3, metalness: 0.7 });
  const mintFridge = ctx.solidMat('#6EB5B8', { roughness: 0.35, metalness: 0.15 });

  // Back counters split cleanly on left & right of stove (no overlap!)
  addBox(ctx.root, [4.1, 2.46, 2.2], [-9.45, 1.23, -6.8], cabWhite);
  addBox(ctx.root, [4.15, 0.24, 2.45], [-9.45, 2.58, -6.75], walnut);

  addBox(ctx.root, [13.35, 2.46, 2.2], [2.475, 1.23, -6.8], cabWhite);
  addBox(ctx.root, [13.45, 0.24, 2.45], [2.475, 2.58, -6.75], walnut);
  addBox(ctx.root, [3.2, 0.14, 1.5], [-0.4, 2.77, -6.7], steel);
  addCyl(ctx.root, 0.09, 0.12, 0.75, [-0.4, 3.21, -7.2], steel, { segs: 8 });

  for (const ux of [-9.5, 4.8, 8.0]) {
    addBox(ctx.root, [2.6, 2.7, 1.2], [ux, 8.6, -7.3], cabWhite);
  }

  // 4-burner stove & oven + range hood + copper pot (x = -5.8, dedicated bay)
  addBox(ctx.root, [3.1, 2.6, 2.3], [-5.8, 1.3, -6.75], steel);
  addBox(ctx.root, [2.3, 1.4, 0.08], [-5.8, 1.15, -5.56], ctx.solidMat('#1E293B'), { cast: false });
  addBox(ctx.root, [2.8, 0.14, 2.0], [-5.8, 2.67, -6.7], ctx.solidMat('#1E293B'));
  addCyl(ctx.root, 0.55, 0.55, 0.7, [-5.1, 3.09, -6.3], ctx.solidMat('#C95D48', { metalness: 0.45 }), { segs: 12 });
  addBox(ctx.root, [3.3, 1.2, 1.7], [-5.8, 8.2, -7.0], steel);
  addBox(ctx.root, [1.1, 3.4, 1.0], [-5.8, 10.5, -7.3], steel);

  // Tall retro mint-teal refrigerator (x = 10.8, 0.10 clear of counter edge)
  addBox(ctx.root, [3.1, 8.6, 2.6], [10.8, 4.3, -6.5], mintFridge);
  addBox(ctx.root, [3.16, 0.12, 2.66], [10.8, 5.4, -6.5], steel);
  addBox(ctx.root, [0.16, 1.5, 0.16], [9.7, 6.8, -5.12], steel);
  addBox(ctx.root, [0.16, 1.5, 0.16], [9.7, 3.8, -5.12], steel);

  // Dining set in left wing & island cart in right wing (actor zone x in [-6,6], z in [-3,5] stays empty)
  addTable(ctx.root, ctx, [-9.3, 0, 1.8], 3.2, 4.6, 2.7, '#A9744F', '#6D4325');
  addChair(ctx.root, ctx, [-9.3, 0, 4.9], Math.PI, '#E05A47', '#6D4325');
  addChair(ctx.root, ctx, [-9.3, 0, -1.3], 0, '#E05A47', '#6D4325');
  addChair(ctx.root, ctx, [-11.7, 0, 1.8], Math.PI / 2, '#E05A47', '#6D4325');
  addChair(ctx.root, ctx, [-7.0, 0, 1.8], -Math.PI / 2, '#E05A47', '#6D4325');
  addCyl(ctx.root, 0.75, 0.45, 0.35, [-9.3, 2.875, 1.8], ctx.solidMat('#FFF8EE'), { segs: 12 });
  for (const [fx, fz, fc] of [[-9.5, 1.7, '#EF4444'], [-9.1, 1.9, '#F59E0B'], [-9.3, 1.6, '#22C55E']] as Array<[number, number, string]>) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), ctx.solidMat(fc));
    f.position.set(fx, 3.12, fz);
    ctx.root.add(f);
  }

  // Kitchen island cart ([9.6, 0, 1.6]) + 2 barstools (seat top = 2.0, clear of x = 6.0)
  addBox(ctx.root, [2.4, 2.46, 4.8], [9.6, 1.23, 1.6], cabWhite);
  addBox(ctx.root, [2.7, 0.24, 5.1], [9.6, 2.58, 1.6], walnut);
  for (const bz of [0.3, 2.9]) {
    addCyl(ctx.root, 0.58, 0.58, 0.22, [7.2, 1.89, bz], ctx.solidMat('#E9BE6B'), { segs: 12 });
    addCyl(ctx.root, 0.16, 0.24, 1.78, [7.2, 0.89, bz], ctx.solidMat('#334155'), { segs: 8 });
  }

  const winMats = [addInteriorWindow(ctx, [-0.4, 6.8, -7.88], 0, 4.0, 3.5, '#E9BE6B')];
  addWallClock(ctx, [-0.4, 10.3, -7.88]);
  addPendantLamp(ctx, [-9.3, 9.8, 1.8], '#E05A47');
  return winMats;
}

function buildBedroom(ctx: MapContext) {
  buildRoomShell(ctx, { wall: '#FEF6E4', floorMap: ctx.tex.planks });

  // Two-layer woven rug with +0.06 offset behind center stage
  addBox(ctx.root, [9.0, 0.06, 4.2], [-0.5, 0.03, -5.4], ctx.solidMat('#CBE5F6', { roughness: 0.94 }), { cast: false });
  addBox(ctx.root, [7.8, 0.06, 3.2], [-0.5, 0.09, -5.4], ctx.solidMat('#E05A47', { roughness: 0.94 }), { cast: false });

  // Wooden bed ([8.5, 0, -4.5], bed surface y = 2.00) with zero-overlap stacked layers
  const wood = ctx.solidMat('#78472A', { roughness: 0.78 });
  addBox(ctx.root, [4.4, 1.2, 6.6], [8.5, 0.6, -4.5], wood);
  addBox(ctx.root, [4.4, 2.8, 0.45], [8.5, 2.6, -7.575], wood);
  addBox(ctx.root, [4.0, 0.8, 6.1], [8.5, 1.6, -4.35], ctx.solidMat('#FFFDF9'));
  addBox(ctx.root, [4.12, 0.14, 3.9], [8.5, 2.07, -3.2], ctx.solidMat('#E05A47'));
  addBox(ctx.root, [4.16, 0.1, 1.1], [8.5, 2.19, -4.7], ctx.solidMat('#2E7D87'));
  for (const px of [7.6, 9.4]) addBox(ctx.root, [1.4, 0.4, 1.0], [px, 2.2, -6.5], ctx.solidMat('#FFFFFF'));

  // Nightstand ([11.8, 0, -6.8]) + warm table lamp
  addBox(ctx.root, [1.8, 2.2, 1.8], [11.8, 1.1, -6.8], wood);
  addCyl(ctx.root, 0.14, 0.25, 0.75, [11.8, 2.575, -6.8], ctx.solidMat('#334155'), { segs: 8 });
  const lampShadeMat = ctx.mat('bd-lamp', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#FFF3C4', emissive: '#FFD27A', emissiveIntensity: 0.75 });
    ctx.nightEmissives.push({ mat: m, kind: 'lamp' });
    return m;
  });
  addCyl(ctx.root, 0.45, 0.75, 0.85, [11.8, 3.375, -6.8], lampShadeMat, { segs: 12, cast: false });

  // Study/gaming desk ([-8.8, 0, -6.2], h = 2.7) + chair (seat = 2.0) outside center stage
  addTable(ctx.root, ctx, [-8.8, 0, -6.2], 4.6, 2.4, 2.7, '#F8FAFC', '#475569');
  addBox(ctx.root, [0.6, 0.3, 0.4], [-8.8, 2.85, -6.85], ctx.solidMat('#1E293B'));
  addBox(ctx.root, [3.4, 2.0, 0.2], [-8.8, 4.0, -6.85], ctx.solidMat('#0F172A'));
  const monScreen = ctx.mat('bd-monitor', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#2DD4BF', emissiveIntensity: 0.85 });
    ctx.nightEmissives.push({ mat: m, kind: 'aqua' });
    return m;
  });
  addBox(ctx.root, [3.1, 1.72, 0.06], [-8.8, 4.0, -6.71], monScreen, { cast: false });
  addBox(ctx.root, [1.8, 0.1, 0.7], [-8.8, 2.75, -5.6], ctx.solidMat('#1E293B'));
  for (const sx of [-10.7, -6.9]) addBox(ctx.root, [0.55, 0.9, 0.65], [sx, 3.15, -6.5], ctx.solidMat('#1E293B'));
  addChair(ctx.root, ctx, [-8.8, 0, -4.1], Math.PI - 0.25, '#E05A47', '#1E293B');

  // Wardrobe ([-11.9, 0, 2.2]) + bookshelf + plant + 2 wall posters + R6-scaled door
  addBox(ctx.root, [2.0, 8.6, 5.2], [-11.9, 4.3, 2.2], ctx.solidMat('#8B5A2B'));
  addBox(ctx.root, [0.1, 8.0, 0.1], [-10.85, 4.3, 2.2], ctx.solidMat('#5E341C'));
  addBookshelf(ctx, [11.9, 0, 2.5], -Math.PI / 2);
  addPottedPlant(ctx, [4.6, 0, -6.8], 0.95);

  const winMats = [addInteriorWindow(ctx, [-0.5, 6.2, -7.88], 0, 4.2, 4.2, '#2E7D87')];
  const p1 = ctx.tex.boardText(['SENJA CITY'], '#1E3A5F', '#F5A623', '#FFF8EE');
  const p2 = ctx.tex.boardText(['TOP RANK'], '#7C2D12', '#F8FAFC', '#FDE047');
  addBox(ctx.root, [2.6, 3.0, 0.14], [4.6, 7.2, -7.84], ctx.texMat('bd-p1', p1), { cast: false });
  addBox(ctx.root, [2.4, 2.8, 0.14], [-5.4, 7.2, -7.84], ctx.texMat('bd-p2', p2), { cast: false });
  addPendantLamp(ctx, [0, 10.4, -1.0], '#6EB5B8');
  return winMats;
}

export function buildSenjaInterior(kind: InteriorKind): BuiltProceduralMap {
  const root = new THREE.Group();
  root.name = `SenjaInterior_${kind}`;
  const tex = createTextureSet();
  const ctx = createMapContext(root, tex);

  // Soft warm interior light so rooms are always bright and readable (walls do not block sun either)
  const roomLight = new THREE.PointLight('#FFF3DA', 12, 42, 1.2);
  roomLight.position.set(0, 10.5, -1);
  roomLight.castShadow = false;
  root.add(roomLight);

  let winMats: THREE.MeshStandardMaterial[] = [];
  if (kind === 'classroom') winMats = buildClassroom(ctx);
  else if (kind === 'hallway') winMats = buildHallway(ctx);
  else if (kind === 'living_room') winMats = buildLivingRoom(ctx);
  else if (kind === 'kitchen') winMats = buildKitchen(ctx);
  else winMats = buildBedroom(ctx);

  // Place R6 scale-reference character at interior actor stage origin (0,0,0) facing +Z
  addR6Character(root, ctx, [0, 0, 0], 0);

  const setMood = (mood: MapMood) => {
    ctx.applyMood(mood);
    roomLight.intensity = mood === 'day' ? 12 : mood === 'sunset' ? 20 : 32;
    roomLight.color.set(mood === 'night' ? '#FFE5B4' : '#FFF3DA');
    const sky = tex.windowSky(mood === 'night');
    for (const m of winMats) {
      m.map = sky;
      m.emissiveMap = sky;
      m.emissiveIntensity = mood === 'night' ? 0.6 : mood === 'sunset' ? 0.8 : 0.45;
      m.needsUpdate = true;
    }
  };

  setMood('day');
  return {
    name: INTERIOR_LABELS[kind],
    root,
    spots: INTERIOR_SPOTS,
    setMood,
    update: (dt, elapsed) => {
      for (const fn of ctx.animators) fn(dt, elapsed);
    },
    dispose: () => disposeMap(root, tex),
  };
}
