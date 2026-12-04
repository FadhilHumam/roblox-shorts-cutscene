import * as THREE from 'three';
import {
  addBox,
  addCar,
  addCyl,
  addDoor,
  addGableRoof,
  addHipRoof,
  addLanternPost,
  addOakTree,
  addPalmTree,
  addR6Character,
  addWindow,
  createMapContext,
  disposeMap,
  MapContext,
  V3,
} from './kit';
import { BuiltProceduralMap, CameraSpot } from './buildSenjaTerrace';
import { createTextureSet } from './textures';

/**
 * Coastal Tsunami Evacuation map (Senja style), 1 unit = 1 stud.
 * Three connected zones at y = 0 actor stage level:
 *   1. Beach Stage (0, 0, 0):
 *      - Clear stage x in [-6, 6], z in [-3, 5] on dry sand (y = 0).
 *      - Looking -Z (z < -5.5): exposed wet seabed sand (z -5.5..-65), animated receding water + surf foam,
 *        ambient flopping fish on wet sand, distant ocean horizon.
 *      - Flanks (x = +-10..+-18): swaying beach umbrellas and kiosks with striped awnings.
 *      - Exit (+Z, z = 10..19): stone exit staircase climbing from beach sand up to the coastal seawall.
 *   2. Upper Coastal Road / Parking Jam (70, 0, 14):
 *      - Asphalt road with jammed cars in left (x ~ 63) and right (x ~ 77) lanes (flashing hazard lights),
 *        central corridor x in [65.5, 74.5] clear for actors, PARKIRAN sign on left.
 *      - Behind road (+Z, z = 32): 2 beachfront shophouses (11 studs tall) framing a clear view of the ocean
 *        horizon at z = 48..110 so the rising tsunami wave is visible behind the beachfront buildings.
 *   3. Intersection: Tall Hotel (Left, x ~ 53.5) & Ascending Hill Path (Right, x ~ 84.5) from (70, 0, -4) looking -Z:
 *      - Left (-X): 5-storey Grand Hotel Senja (48 studs tall), wide front lobby steps, plus exterior side door
 *        and side emergency staircase on its east wall (x = 62.6, z = -23..-33).
 *      - Right (+X): narrow stone gate pillars (2.6-stud gap) opening onto a stepped ascending hill road
 *        climbing up a terraced green hillside (y = 0..16) with swaying oak and palm trees.
 */
const COASTAL_SPOTS: CameraSpot[] = [
  { id: 'coastal', label: 'Beach (Stage)', pos: [0, 8, 21], target: [0, 4.6, -2], fov: 55 },
  { id: 'coastal_road', label: 'Jammed Coastal Road', pos: [70, 7.5, 28], target: [70, 4.2, 8], fov: 55 },
  { id: 'coastal_junction', label: 'Hotel & Hill Junction', pos: [70, 7.2, 10], target: [70, 5.0, -22], fov: 56 },
];

const SAND_DRY = '#E9CF9B';
const SAND_WET = '#C2A068';
const SAND_DEEP = '#A68652';

function addBeachUmbrella(
  parent: THREE.Object3D,
  ctx: MapContext,
  pos: V3,
  colorA: string,
  colorB = '#FFF8EE',
  tilt = 0.1,
  yaw = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = yaw;
  parent.add(g);

  const poleMat = ctx.solidMat('#D6C7B2', { roughness: 0.7 });
  const woodMat = ctx.texMat('c-umb-wood', ctx.tex.planks, { roughness: 0.82 });
  const canopyMat = ctx.texMat(`c-umb-${colorA}`, ctx.tex.awningStripe(colorA, colorB, 6), { roughness: 0.8 });

  // Base stand + pole + lounger mat underneath (3-level detail)
  addCyl(g, 0.45, 0.55, 0.22, [0, 0.11, 0], woodMat, { segs: 10 });
  addCyl(g, 0.1, 0.12, 5.4, [0, 2.7, 0], poleMat, { segs: 8, rot: [0, 0, tilt] });

  const top = new THREE.Group();
  top.position.set(-Math.sin(tilt) * 5.2, Math.cos(tilt) * 5.2, 0);
  top.rotation.z = tilt;
  g.add(top);

  addCyl(top, 0.15, 3.2, 1.35, [0, 0.35, 0], canopyMat, { segs: 10 });
  // Scalloped valance flaps around rim
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    addBox(
      top,
      [1.75, 0.36, 0.08],
      [Math.cos(a) * 2.95, -0.42, Math.sin(a) * 2.95],
      ctx.solidMat(i % 2 === 0 ? colorA : colorB, { roughness: 0.82 }),
      { rot: [0, -a + Math.PI / 2, 0] },
    );
  }
  addCyl(top, 0.12, 0.18, 0.35, [0, 1.12, 0], woodMat, { segs: 8 });

  // Beach towel mat beside the pole (0.06 above sand)
  addBox(g, [2.2, 0.08, 4.2], [1.6, 0.04, 0.3], canopyMat, { cast: false });
  addBox(g, [1.8, 0.24, 0.7], [1.6, 0.16, -1.35], ctx.solidMat(colorB, { roughness: 0.85 }));
  return top;
}

function addBeachKiosk(
  parent: THREE.Object3D,
  ctx: MapContext,
  pos: V3,
  rotY: number,
  colorA: string,
  title: string,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);

  const wood = ctx.texMat('c-kiosk-wood', ctx.tex.planks, { roughness: 0.84 });
  const darkWood = ctx.solidMat('#5A3D28', { roughness: 0.88 });
  const stripe = ctx.texMat(`c-kiosk-awn-${colorA}`, ctx.tex.awningStripe(colorA, '#FFF8EE', 6), { roughness: 0.82 });
  const sign = ctx.texMat(`c-kiosk-sign-${title}`, ctx.tex.signText(title, colorA, '#FFF8EE'));

  // (a) Plinth deck + counter + 4 corner posts
  addBox(g, [6.4, 0.24, 4.4], [0, 0.12, 0], darkWood);
  addBox(g, [5.6, 2.46, 2.2], [0, 1.47, 0.6], wood);
  addBox(g, [6.0, 0.22, 2.6], [0, 2.81, 0.6], darkWood);
  for (const [px, pz] of [[-2.7, -1.6], [2.7, -1.6], [-2.7, 1.6], [2.7, 1.6]]) {
    addBox(g, [0.28, 6.2, 0.28], [px, 3.34, pz], darkWood);
  }
  // Back shelf wall
  addBox(g, [5.4, 3.4, 0.22], [0, 4.14, -1.55], wood);

  // (b) Swaying awning group + sign fascia
  const awning = new THREE.Group();
  awning.position.set(0, 6.4, 0);
  g.add(awning);
  addBox(awning, [6.8, 0.22, 4.8], [0, 0.15, 0.2], stripe, { rot: [0.16, 0, 0] });
  for (let i = 0; i < 8; i++) {
    addBox(
      awning,
      [0.78, 0.55, 0.08],
      [-2.8 + i * 0.8, -0.45, 2.55],
      ctx.solidMat(i % 2 === 0 ? colorA : '#FFF8EE', { roughness: 0.82 }),
    );
  }
  addBox(g, [4.8, 1.05, 0.16], [0, 5.75, 1.82], sign);

  // (c) Coconuts & drink coolers on the counter (sequential stacking: counter top is y = 2.92)
  const greenMat = ctx.solidMat('#589E4A', { roughness: 0.75 });
  const coolerMat = ctx.solidMat('#2E7D87', { roughness: 0.55 });
  for (const cx of [-1.8, -1.1, -0.4]) {
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), greenMat);
    coco.position.set(cx, 3.22, 0.7);
    coco.castShadow = true;
    g.add(coco);
  }
  addBox(g, [1.5, 1.1, 1.1], [1.6, 3.47, 0.65], coolerMat);
  addBox(g, [1.6, 0.16, 1.2], [1.6, 4.1, 0.65], ctx.solidMat('#FFF8EE', { roughness: 0.6 }));

  return awning;
}

function addAmbientFish(parent: THREE.Object3D, ctx: MapContext, pos: V3, color: string): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);

  const bodyMat = ctx.solidMat(color, { roughness: 0.4, metalness: 0.15 });
  const finMat = ctx.solidMat('#F5A623', { roughness: 0.5 });
  const eyeMat = ctx.solidMat('#1E293B', { roughness: 0.3 });

  addBox(g, [0.95, 0.22, 0.48], [0, 0.12, 0], bodyMat);
  addBox(g, [0.42, 0.16, 0.62], [-0.58, 0.12, 0], finMat);
  addBox(g, [0.14, 0.06, 0.14], [0.28, 0.24, 0.12], eyeMat, { cast: false });
  return g;
}

function addBeachfrontShop(
  parent: THREE.Object3D,
  ctx: MapContext,
  pos: V3,
  rotY: number,
  wallHex: string,
  roofHex: string,
  title: string,
) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);

  const stone = ctx.texMat('c-bf-stone', ctx.tex.limestone, { roughness: 0.9 });
  const wall = ctx.texMat(`c-bf-wall-${wallHex}`, ctx.tex.stucco(wallHex, 2, 1), { roughness: 0.88 });
  const roof = ctx.texMat(`c-bf-roof-${roofHex}`, ctx.tex.roofTile(roofHex, 3, 2), { roughness: 0.84 });
  const sign = ctx.texMat(`c-bf-sign-${title}`, ctx.tex.signText(title, roofHex, '#FFF8EE'));

  // 1-storey shophouse (10.5 studs tall + 3.2 gable roof = 13.7 studs total) so rising tsunami towers over it
  addBox(g, [14.4, 0.8, 9.4], [0, 0.4, 0], stone);
  addBox(g, [14.0, 9.6, 9.0], [0, 5.6, 0], wall);
  addBox(g, [14.5, 0.36, 9.5], [0, 10.58, 0], stone);
  addGableRoof(g, 14.4, 9.4, 3.0, 0.5, roof, wall, [0, 10.76, 0]);

  addDoor(g, ctx, [0, 0.8, 4.55], 0, '#6E3B2A', '#FFF8EE', 3.8, 7.2);
  addWindow(g, ctx, 2.8, 3.0, [-4.4, 5.2, 4.56], 0, '#FFF8EE', roofHex);
  addWindow(g, ctx, 2.8, 3.0, [4.4, 5.2, 4.56], 0, '#FFF8EE', roofHex);
  addBox(g, [6.8, 1.3, 0.18], [0, 9.3, 4.68], sign);
}

function buildGrandHotel(parent: THREE.Object3D, ctx: MapContext, pos: V3) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);

  const W = 18.0;
  const D = 13.0;
  const FLOORS = 5;
  const FH = 9.2;
  const H = FLOORS * FH; // 46 studs tall

  const stone = ctx.texMat('c-ht-stone', ctx.tex.limestone, { color: '#DCD2BC', roughness: 0.88 });
  const wall = ctx.texMat('c-ht-wall', ctx.tex.stucco('#F5E9D4', 3, 5), { roughness: 0.86 });
  const accent = ctx.texMat('c-ht-acc', ctx.tex.stucco('#C95D48', 2, 4), { roughness: 0.84 });
  const teal = ctx.solidMat('#2E7D87', { roughness: 0.65 });
  const darkIron = ctx.solidMat('#262B36', { roughness: 0.5, metalness: 0.5 });
  const gold = ctx.solidMat('#F5A623', { roughness: 0.38, metalness: 0.55 });
  const glass = ctx.mat('c-ht-lobby-glass', () => {
    const m = new THREE.MeshStandardMaterial({
      color: '#93C5FD',
      emissive: '#FFE099',
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.15,
    });
    ctx.nightEmissives.push({ mat: m, kind: 'window' });
    return m;
  });

  // (a) Main plinth + 5-storey hotel tower + roof cornice + penthouse crown
  addBox(g, [W + 0.8, 1.2, D + 0.8], [0, 0.6, 0], stone);
  addBox(g, [W, H, D], [0, 1.2 + H / 2, 0], wall);

  // Corner pilasters & horizontal floor belt courses (0.08 proud of walls)
  for (const sx of [-W / 2 + 0.6, W / 2 - 0.6]) {
    addBox(g, [1.35, H, D + 0.16], [sx, 1.2 + H / 2, 0], accent);
  }
  for (let f = 1; f <= FLOORS; f++) {
    addBox(g, [W + 0.36, 0.42, D + 0.36], [0, 1.2 + f * FH, 0], stone);
  }
  addHipRoof(g, W + 0.4, D + 0.4, 3.8, 0.6, ctx.texMat('c-ht-roof', ctx.tex.roofTile('#2E7D87', 4, 3)), [0, 1.2 + H + 0.21, 0]);

  // (b) Front Grand Lobby (+Z face at z = +D/2 = +6.5) + Wide Front Steps ("Tangga depan penuh!")
  const zFront = D / 2;
  // Wide front steps (x in [-4.8, 4.8], z in [6.5, 9.8])
  addBox(g, [9.8, 0.4, 3.4], [0, 0.2, zFront + 1.7], stone);
  addBox(g, [8.8, 0.8, 2.4], [0, 0.4, zFront + 1.2], stone);
  addBox(g, [7.8, 1.2, 1.4], [0, 0.6, zFront + 0.7], stone);
  // Grand lobby glass portal + canopy overhang + gold columns
  addBox(g, [7.2, 7.6, 0.12], [0, 5.0, zFront + 0.08], glass, { cast: false });
  addBox(g, [0.22, 7.6, 0.24], [0, 5.0, zFront + 0.14], gold);
  addBox(g, [7.6, 0.24, 0.24], [0, 5.2, zFront + 0.14], gold);
  for (const cx of [-3.8, 3.8]) {
    addCyl(g, 0.34, 0.38, 8.2, [cx, 5.3, zFront + 1.4], gold, { segs: 12 });
  }
  addBox(g, [9.2, 0.65, 2.6], [0, 9.65, zFront + 1.1], teal);
  const hotelSign = ctx.texMat('c-ht-sign', ctx.tex.signText('GRAND HOTEL', '#1E293B', '#F5A623'));
  addBox(g, [7.6, 1.45, 0.16], [0, 11.2, zFront + 0.28], hotelSign);

  // Upper floor windows on front (+Z) and east (+X) faces
  for (let f = 1; f < FLOORS; f++) {
    const wy = 1.2 + f * FH + 4.5;
    for (const wx of [-5.4, -1.8, 1.8, 5.4]) {
      addWindow(g, ctx, 2.2, 3.2, [wx, wy, zFront + 0.1], 0, '#FFF8EE', '#2E7D87');
    }
    for (const wz of [-3.2, 2.2]) {
      addWindow(g, ctx, 2.0, 3.0, [W / 2 + 0.1, wy, wz], Math.PI / 2, '#FFF8EE', '#2E7D87');
    }
  }

  // (c) Pintu Samping & Tangga Samping Hotel on East wall (x = +W/2 = +9.0)
  const xEast = W / 2;
  // Side door near front-east corner (z = +3.2) facing +X, with small landing pad
  addBox(g, [3.2, 0.45, 3.8], [xEast + 1.6, 0.225, 3.2], stone);
  addDoor(g, ctx, [xEast + 0.1, 0.45, 3.2], Math.PI / 2, '#2E7D87', '#FFF8EE', 3.2, 6.8);

  // Exterior steel emergency staircase ("tangga samping hotel") climbing along xEast + 1.6 from z = +1.0 back to z = -5.5
  for (let s = 0; s < 12; s++) {
    const sy = 0.75 + s * 0.75;
    const sz = 0.8 - s * 0.55;
    addBox(g, [2.4, 0.18, 0.65], [xEast + 1.45, sy, sz], darkIron);
    // Outer handrail posts
    if (s % 3 === 0 || s === 11) {
      addBox(g, [0.14, 1.8, 0.14], [xEast + 2.55, sy + 0.9, sz], darkIron);
    }
  }
  // Sloped handrail bar along the exterior side stairs
  addBox(g, [0.14, 0.14, 7.6], [xEast + 2.55, 6.2, -2.2], darkIron, { rot: [0.88, 0, 0] });
  // Upper landing balcony at y = 9.8
  addBox(g, [2.8, 0.28, 3.2], [xEast + 1.45, 9.8, -6.2], darkIron);
  addBox(g, [0.14, 1.6, 3.2], [xEast + 2.75, 10.7, -6.2], darkIron);
}

function buildHillEvacuationPath(parent: THREE.Object3D, ctx: MapContext, pos: V3): THREE.Group[] {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);

  const grassA = ctx.texMat('c-hill-grass', ctx.tex.grassStud, { color: '#5DA65D', roughness: 0.94 });
  const grassB = ctx.solidMat('#4A8E4D', { roughness: 0.95, flatShading: true });
  const rockMat = ctx.solidMat('#7D7468', { roughness: 0.94, flatShading: true });
  const stoneMat = ctx.texMat('c-hill-stone', ctx.tex.limestone, { color: '#DFD5C0', roughness: 0.88 });
  const woodMat = ctx.texMat('c-hill-wood', ctx.tex.planks, { roughness: 0.85 });

  // (a) Stepped green hillside flanking the ascending road corridor (left bank x < -2.3, right bank x > 5.8,
  // and high hilltop plateau behind z < -22) so the entire stepped trail is 100% open and visible from the front!
  // Left hill bank (x in [-6.8, -2.3])
  addBox(g, [4.5, 4.2, 22.0], [-4.55, 2.1, -13.0], grassA);
  addBox(g, [4.5, 8.4, 15.0], [-4.55, 4.2, -17.5], grassA);
  addBox(g, [4.5, 12.6, 9.0], [-4.55, 6.3, -21.5], grassB);
  // Right hill bank (x in [5.9, 17.5])
  addBox(g, [11.6, 5.0, 24.0], [11.7, 2.5, -13.0], grassA);
  addBox(g, [11.6, 10.0, 17.5], [11.7, 5.0, -17.0], grassA);
  addBox(g, [11.6, 15.0, 11.5], [11.7, 7.5, -20.5], grassB);
  // Rear hilltop summit plateau behind the top of the stairs (z in [-32, -21.5])
  addBox(g, [24.0, 14.5, 10.5], [5.2, 7.25, -26.8], grassB);
  addBox(g, [18.0, 18.5, 7.5], [6.5, 9.25, -29.0], grassA);

  // Decorative hillside boulders flanking the slope
  for (const [rx, ry, rz, sx, sy, sz] of [
    [-4.8, 4.6, -4.5, 2.2, 2.0, 2.0],
    [8.2, 5.4, -3.8, 2.8, 2.4, 2.4],
    [-4.6, 9.0, -13.0, 2.4, 2.2, 2.2],
    [10.5, 10.8, -11.5, 3.2, 2.8, 2.6],
  ] as Array<[number, number, number, number, number, number]>) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), rockMat);
    r.position.set(rx, ry, rz);
    r.scale.set(sx, sy, sz);
    r.castShadow = true;
    r.receiveShadow = true;
    g.add(r);
  }

  // (b) Narrow entrance gate at the foot of the hill ("Tapi pintu masuknya jauh lebih kecil")
  // Two thick stone pillars with only a 2.3-stud clear gap between them (compared to the 7.2-stud hotel entrance)
  for (const px of [-1.85, 1.85]) {
    addBox(g, [1.4, 6.2, 1.4], [px, 3.1, 0], stoneMat);
    addBox(g, [1.7, 0.45, 1.7], [px, 6.42, 0], rockMat);
  }
  // Overhead timber arch beam & small sign "JALUR BUKIT"
  addBox(g, [5.6, 0.65, 0.9], [0, 6.95, 0], woodMat);
  const gateSign = ctx.texMat('c-hill-gatesign', ctx.tex.signText('JALUR BUKIT', '#166534', '#FFF8EE'));
  addBox(g, [4.2, 1.05, 0.16], [0, 6.95, 0.55], gateSign);

  // Flanking timber barrier fences so the narrow gate is clearly the only entry point
  for (const fx of [-4.6, 5.0]) {
    addBox(g, [3.8, 0.24, 0.2], [fx, 1.2, 0.2], woodMat);
    addBox(g, [3.8, 0.24, 0.2], [fx, 2.3, 0.2], woodMat);
    for (const postX of [fx - 1.6, fx + 1.6]) {
      addBox(g, [0.28, 2.8, 0.28], [postX, 1.4, 0.2], woodMat);
    }
  }

  // (c) Ascending stepped stone trail climbing visibly from (0, 0, -1.2) up to (3.4, 13.5, -21.5)
  const STEPS = 18;
  for (let i = 0; i < STEPS; i++) {
    const u = i / STEPS;
    const sx = u * 3.4;
    const sy = (i + 1) * 0.75;
    const sz = -1.2 - i * 1.15;
    // Solid stone riser block down to ground + light top step tread
    addBox(g, [4.2, sy, 1.22], [sx, sy / 2, sz], stoneMat);
    if (i % 3 === 0) {
      for (const side of [-2.22, 2.22]) {
        addBox(g, [0.22, 2.0, 0.22], [sx + side, sy + 1.0, sz], woodMat);
      }
    }
  }

  // Trees on the hill whose crowns sway visibly in the wind (especially during the final choice cards)
  const trees: THREE.Group[] = [];
  trees.push(addOakTree(g, ctx, [-4.5, 8.4, -14.5], 1.1, 0.4, 0));
  trees.push(addOakTree(g, ctx, [10.2, 10.0, -13.5], 1.18, 1.3, 1));
  trees.push(addPalmTree(g, ctx, [-4.2, 12.6, -21.0], 1.12, 0.8));
  trees.push(addOakTree(g, ctx, [11.5, 15.0, -20.0], 1.25, 2.1, 2));
  trees.push(addPalmTree(g, ctx, [4.5, 14.5, -25.0], 1.2, 1.5));
  return trees;
}

export function buildCoastal(): BuiltProceduralMap {
  const root = new THREE.Group();
  root.name = 'SenjaCoastal';
  const tex = createTextureSet();
  const ctx = createMapContext(root, tex);

  const sandDryMat = ctx.solidMat(SAND_DRY, { roughness: 0.94 });
  const sandWetMat = ctx.solidMat(SAND_WET, { roughness: 0.68 });
  const sandDeepMat = ctx.solidMat(SAND_DEEP, { roughness: 0.78 });
  const waterMat = ctx.texMat('c-water', tex.water, { color: '#2490A8', roughness: 0.18, metalness: 0.1 });
  const foamMat = ctx.solidMat('#F0F9FF', { roughness: 0.65 });
  const stoneMat = ctx.texMat('c-stone', tex.limestone, { color: '#E2D9C5', roughness: 0.86 });
  const roadMat = ctx.texMat('c-road', tex.asphalt, { roughness: 0.92 });
  const grassMat = ctx.texMat('c-grass', tex.grassStud, { roughness: 0.94 });

  // ============================================================================
  // ZONE 1: BEACH & RECEDING SEA (around x = 0, z = 0, y = 0)
  // ============================================================================
  // Dry sandy beach pad (y = 0; stage x in [-6, 6], z in [-3, 5] completely clear)
  addBox(root, [74, 1.2, 26], [0, -0.6, 7.5], sandDryMat, { cast: false });
  // Damp transition sand strip (z in [-7.5, -5.5])
  addBox(root, [78, 1.0, 3.0], [0, -0.62, -6.5], sandWetMat, { cast: false });
  // Exposed wet seabed flat where water has receded (z in [-75, -7.5], y = -0.22)
  addBox(root, [110, 0.8, 68], [0, -0.62, -41.5], sandDeepMat, { cast: false });
  // Wet sand ripple bars across the exposed seabed
  for (let rz = -11; rz >= -55; rz -= 6.5) {
    addBox(root, [72, 0.05, 1.2], [0, -0.2, rz], sandWetMat, { cast: false });
  }

  // Deep ocean water plane far out at z < -32 (y = -0.36) + animated surf foam bar
  const beachSea = new THREE.Mesh(new THREE.PlaneGeometry(260, 180), waterMat);
  beachSea.rotation.x = -Math.PI / 2;
  beachSea.position.set(0, -0.36, -122);
  beachSea.receiveShadow = true;
  root.add(beachSea);

  const beachFoam = addBox(root, [96, 0.14, 2.2], [0, -0.26, -32.5], foamMat, { cast: false });

  // Ambient flopping fish stranded on the exposed wet sand (z = -8.5..-19, outside clear stage)
  const ambientFishes: Array<{ g: THREE.Group; baseY: number; phase: number }> = [];
  for (const [fx, fz, col, ph] of [
    [-4.8, -8.5, '#38BDF8', 0.2],
    [-1.4, -10.2, '#E05A47', 1.5],
    [2.6, -9.0, '#60A5FA', 2.8],
    [5.4, -11.5, '#F59E0B', 4.1],
    [-3.2, -14.0, '#38BDF8', 5.0],
    [1.8, -15.5, '#E05A47', 6.2],
  ] as Array<[number, number, string, number]>) {
    const fg = addAmbientFish(root, ctx, [fx, -0.2, fz], col);
    ambientFishes.push({ g: fg, baseY: -0.2, phase: ph });
  }

  // Swaying beach umbrellas & kiosks on the left and right flanks (outside x in [-6, 6])
  const swayingCanopies: THREE.Object3D[] = [];
  swayingCanopies.push(addBeachUmbrella(root, ctx, [-10.5, 0, -2.2], '#E05A47', '#FFF8EE', 0.12, 0.3));
  swayingCanopies.push(addBeachUmbrella(root, ctx, [-15.0, 0, 2.5], '#2E7D87', '#FFF8EE', -0.1, 1.1));
  swayingCanopies.push(addBeachUmbrella(root, ctx, [10.5, 0, -2.2], '#F5A623', '#FFF8EE', -0.12, -0.4));
  swayingCanopies.push(addBeachUmbrella(root, ctx, [15.0, 0, 2.5], '#E05A47', '#FFF8EE', 0.09, 2.2));

  swayingCanopies.push(addBeachKiosk(root, ctx, [-16.5, 0, 9.5], 0.35, '#C95D48', 'ES KELAPA'));
  swayingCanopies.push(addBeachKiosk(root, ctx, [16.5, 0, 9.5], -0.35, '#2E7D87', 'SEWA BAN'));

  // Beach palms flanking the promenade wall
  const swayingTrees: THREE.Object3D[] = [];
  for (const [px, pz, sc, yw] of [
    [-22, 6, 1.15, 0.5],
    [-11, 15, 1.1, 1.4],
    [11, 15, 1.1, 2.1],
    [22, 6, 1.2, 0.9],
  ] as Array<[number, number, number, number]>) {
    swayingTrees.push(addPalmTree(root, ctx, [px, 0, pz], sc, yw));
  }

  // Coastal seawall promenade at z = 19.5 + Wide Stone Exit Staircase ("tangga keluar pantai") at x = 0, z = 10..19
  for (const sx of [-21, 21]) {
    addBox(root, [32, 3.4, 2.2], [sx, 1.7, 19.5], stoneMat);
  }
  const EXIT_STEPS = 9;
  for (let i = 0; i < EXIT_STEPS; i++) {
    const sh = (i + 1) * 0.36;
    const sz = 10.5 + i * 1.0;
    addBox(root, [9.2, sh, 1.05], [0, sh / 2, sz], stoneMat);
  }
  for (const rx of [-4.8, 4.8]) {
    addBox(root, [0.55, 4.2, 9.6], [rx, 2.1, 14.8], stoneMat);
  }

  // ============================================================================
  // ZONE 2 & 3: UPPER COASTAL ROAD (70, 0, 14) & HOTEL/HILL INTERSECTION (70, 0, -4)
  // ============================================================================
  const JX = 70;
  // Ground + paved intersection & road pad at y = 0
  addBox(root, [84, 1.2, 90], [JX, -0.6, -8], grassMat, { cast: false });
  addBox(root, [24, 0.08, 52], [JX, 0.0, 2], roadMat, { cast: false }); // N-S coastal road (x in [58, 82], z in [-24, 28])
  addBox(root, [52, 0.08, 22], [JX, 0.0, -13], roadMat, { cast: false }); // Wide intersection apron (x in [44, 96], z in [-24, -2])

  // Sidewalks flanking the coastal road (y = 0.18)
  addBox(root, [4.2, 0.36, 30], [JX - 14.1, 0.0, 13], stoneMat);
  addBox(root, [4.2, 0.36, 30], [JX + 14.1, 0.0, 13], stoneMat);

  // Dashed road center lines
  const dashMat = ctx.solidMat('#F5C43D', { roughness: 0.7 });
  for (let dz = -6; dz <= 24; dz += 5.5) {
    addBox(root, [0.45, 0.03, 2.8], [JX, 0.055, dz], dashMat, { cast: false });
  }

  // Gridlocked cars on the upper road (left lane x ~ 62.8, right lane x ~ 77.2; central aisle x in [65.4, 74.6] clear!)
  addCar(root, ctx, '#E05A47', [JX - 7.0, 0, 10.5], Math.PI - 0.08);
  addCar(root, ctx, '#E9BE6B', [JX - 7.4, 0, 21.0], Math.PI + 0.06);
  addCar(root, ctx, '#2E7D87', [JX + 7.0, 0, 11.0], 0.07);
  addCar(root, ctx, '#3B5B8C', [JX + 7.4, 0, 21.5], -0.05);

  // Flashing amber hazard lights on the gridlocked cars
  const hazardMat = ctx.mat('c-hazard', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#F59E0B', emissiveIntensity: 1.5 });
    return m;
  });
  for (const [hx, hz] of [
    [JX - 7.0, 6.0],
    [JX - 7.4, 16.5],
    [JX + 7.0, 15.5],
    [JX + 7.4, 26.0],
  ]) {
    addBox(root, [3.2, 0.32, 0.12], [hx, 1.45, hz], hazardMat, { cast: false });
  }

  // "PARKIRAN PANTAI" sign on the west sidewalk by the parked scooter spot
  const parkSign = new THREE.Group();
  parkSign.position.set(JX - 13.5, 0.18, 9.0);
  root.add(parkSign);
  addCyl(parkSign, 0.12, 0.14, 5.2, [0, 2.6, 0], ctx.solidMat('#334155', { metalness: 0.5 }));
  addBox(
    parkSign,
    [3.8, 1.3, 0.16],
    [0, 4.9, 0],
    ctx.texMat('c-park-sign', ctx.tex.boardText(['<- PARKIRAN', 'PENUH / MACET'], '#1D4ED8', '#FFF8EE', '#FACC15')),
  );

  // Beachfront buildings behind the upper road (+Z side at z = 33), leaving central gap x in [62, 78] open to the sea!
  addBeachfrontShop(root, ctx, [JX - 17.5, 0, 33.5], Math.PI, '#F2D7B6', '#C95D48', 'KAFE PANTAI');
  addBeachfrontShop(root, ctx, [JX + 17.5, 0, 33.5], Math.PI, '#E6DEC8', '#2E7D87', 'TOKO OMBAK');

  // Ocean horizon behind the beachfront buildings (+Z side at z = 44..140) so looking back (+Z) shows the sea & tsunami
  const backSea = new THREE.Mesh(new THREE.PlaneGeometry(160, 110), waterMat);
  backSea.rotation.x = -Math.PI / 2;
  backSea.position.set(JX, -0.3, 95);
  root.add(backSea);

  // Center traffic divider island at the intersection (JX, 0, -23.5) with swaying palm & directional arrows
  addBox(root, [5.2, 0.42, 3.4], [JX, 0.21, -23.5], stoneMat);
  swayingTrees.push(addPalmTree(root, ctx, [JX, 0.42, -23.8], 1.15, 0.4));
  const dirPost = new THREE.Group();
  dirPost.position.set(JX, 0.42, -22.2);
  root.add(dirPost);
  addCyl(dirPost, 0.12, 0.14, 5.6, [0, 2.8, 0], ctx.solidMat('#262B36', { metalness: 0.5 }));
  addBox(
    dirPost,
    [3.6, 0.85, 0.16],
    [-1.4, 5.1, 0],
    ctx.texMat('c-dir-hotel', ctx.tex.signText('<- HOTEL', '#1E3A8A', '#FFF8EE')),
  );
  addBox(
    dirPost,
    [3.6, 0.85, 0.16],
    [1.4, 4.1, 0],
    ctx.texMat('c-dir-bukit', ctx.tex.signText('BUKIT ->', '#166534', '#FFF8EE')),
  );

  // LEFT OF INTERSECTION (-X): Tall 5-storey Grand Hotel Senja + Front Steps + Side Door & Exterior Side Stairs
  buildGrandHotel(root, ctx, [JX - 16.5, 0, -29.0]);

  // RIGHT OF INTERSECTION (+X): Narrow Entrance Gate + Ascending Hill Evacuation Path + Swaying Hill Trees
  const hillTrees = buildHillEvacuationPath(root, ctx, [JX + 13.5, 0, -15.5]);
  swayingTrees.push(...hillTrees);

  // Streetlamps around the intersection (placed clear of the hill & hotel sightlines)
  for (const [lx, lz] of [
    [JX - 15.5, 2.5],
    [JX + 15.5, 2.5],
    [JX - 12.5, 18.0],
    [JX + 12.5, 18.0],
  ]) {
    addLanternPost(root, ctx, [lx, 0.18, lz], 10.0);
  }

  // Reference R6 scale character at stage origin (0, 0, 0)
  addR6Character(root, ctx, [0, 0, 0], 0);

  // ============================================================================
  // LIVING SET AMBIENT ANIMATIONS (pure function of elapsed time t)
  // ============================================================================
  ctx.animators.push((_, t) => {
    tex.water.offset.x = (t * 0.04) % 1;
    tex.water.offset.y = (t * 0.025) % 1;
    beachFoam.position.z = -32.5 - Math.sin(t * 1.4) * 1.8;

    // Stranded fish flopping on the exposed wet sand
    for (const f of ambientFishes) {
      const hop = Math.abs(Math.sin(t * 7.2 + f.phase));
      f.g.position.y = f.baseY + hop * 0.32;
      f.g.rotation.z = Math.sin(t * 14.0 + f.phase) * 0.35;
      f.g.rotation.y = Math.cos(t * 5.0 + f.phase) * 0.25;
    }

    // Umbrellas & kiosk awnings fluttering in the coastal wind
    swayingCanopies.forEach((c, i) => {
      c.rotation.x = Math.sin(t * 3.4 + i * 0.9) * 0.045;
      c.rotation.z = Math.cos(t * 2.8 + i * 1.2) * 0.04;
    });

    // Palm & oak trees swaying (keeps leaves moving during the ending choice cards)
    swayingTrees.forEach((tr, i) => {
      tr.rotation.z = Math.sin(t * 2.1 + i * 0.8) * 0.045;
      tr.rotation.x = Math.cos(t * 1.7 + i * 1.1) * 0.035;
    });

    // Gridlocked car hazard lights blinking
    hazardMat.emissiveIntensity = Math.sin(t * 8.5) > 0 ? 1.8 : 0.15;
  });

  ctx.applyMood('day');
  return {
    name: 'Coastal Tsunami Evacuation (Senja)',
    root,
    spots: COASTAL_SPOTS,
    setMood: (mood) => ctx.applyMood(mood),
    update: (dt, elapsed) => {
      for (const fn of ctx.animators) fn(dt, elapsed);
    },
    dispose: () => disposeMap(root, tex),
  };
}
