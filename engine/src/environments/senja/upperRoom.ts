import * as THREE from 'three';
import { addBox, addCyl, addR6Character, createMapContext, disposeMap, MapContext, MapMood, V3 } from './kit';
import { BuiltProceduralMap, CameraSpot } from './buildSenjaTerrace';
import { createTextureSet } from './textures';

/**
 * Hidden Upper Prize Chamber directly above the Senja Academy Classroom (1 unit = 1 stud).
 * - Floor at y = 0 matches classroom ceiling y = 12.5.
 * - Real 3.6 x 3.6 recessed floor opening at [0, 0, 2.5] with timber joists, brass brackets,
 *   and warm classroom glow shining up from below.
 * - Sized for giant (2.0-2.5x) kids and giant numbered chairs: room 56 W x 34 D x 28 H.
 * - Living Set ambient animators: 2 spinning attic exhaust fans, 3 swaying brass pendant lamps,
 *   and drifting golden dust motes in the clerestory light.
 */
const UPPER_SPOTS: CameraSpot[] = [
  { id: 'main', label: 'Upper Hall Front', pos: [0, 9.5, 22.0], target: [0, 5.5, -2.0], fov: 56 },
  { id: 'wide', label: 'High Corner Wide', pos: [-16.0, 14.0, 22.0], target: [1.0, 5.0, -3.0], fov: 58 },
  { id: 'detail', label: 'Floor Hole & Stage', pos: [7.5, 6.2, 12.0], target: [0, 2.5, 2.0], fov: 50 },
];

export function buildUpperRoom(): BuiltProceduralMap {
  const root = new THREE.Group();
  root.name = 'SenjaInterior_upper_room';
  const tex = createTextureSet();
  const ctx = createMapContext(root, tex);

  // Soft warm attic lighting + glowing bounce from classroom opening below
  const mainLight = new THREE.PointLight('#FFE7BF', 16, 68, 1.15);
  mainLight.position.set(0, 19.5, 2.0);
  mainLight.castShadow = false;
  root.add(mainLight);

  const holeGlow = new THREE.PointLight('#FFF2CC', 8, 18, 1.4);
  holeGlow.position.set(0, -1.6, 2.5);
  holeGlow.castShadow = false;
  root.add(holeGlow);

  const W = 56;
  const backZ = -18.0;
  const frontZ = 16.0;
  const depth = frontZ - backZ;
  const midZ = (backZ + frontZ) / 2;
  const H = 28.0;

  // Hole bounds: x in [-1.8, 1.8], z in [0.7, 4.3] -> 3.6 x 3.6 opening
  const hx0 = -1.8;
  const hx1 = 1.8;
  const hz0 = 0.7;
  const hz1 = 4.3;

  const floorMat = ctx.texMat('ur-floor', tex.planks, { color: '#C6A378', roughness: 0.78 });
  const wallMat = ctx.texMat('ur-wall', tex.stucco('#E7D9C2', 5, 3), { roughness: 0.88 });
  const wainscotMat = ctx.solidMat('#3B5661', { roughness: 0.84 });
  const trimMat = ctx.solidMat('#5A3D28', { roughness: 0.76 });
  const beamMat = ctx.solidMat('#4A3222', { roughness: 0.82 });
  const brassMat = ctx.solidMat('#C99A3B', { roughness: 0.36, metalness: 0.65 });
  const ironMat = ctx.solidMat('#2F3744', { roughness: 0.45, metalness: 0.55 });

  // 1. Floor split into 4 non-overlapping plank slabs around the [0, 0, 2.5] opening (top y = 0.0, thick 0.5)
  const addFloorSlab = (w: number, d: number, cx: number, cz: number) => {
    addBox(root, [w, 0.5, d], [cx, -0.25, cz], floorMat, { cast: false });
  };
  // Back slab: z in [backZ, hz0]
  addFloorSlab(W, hz0 - backZ, 0, (backZ + hz0) / 2);
  // Front slab: z in [hz1, frontZ]
  addFloorSlab(W, frontZ - hz1, 0, (hz1 + frontZ) / 2);
  // Left side of hole: x in [-W/2, hx0], z in [hz0, hz1]
  addFloorSlab(hx0 - -W / 2, hz1 - hz0, (-W / 2 + hx0) / 2, (hz0 + hz1) / 2);
  // Right side of hole: x in [hx1, W/2], z in [hz0, hz1]
  addFloorSlab(W / 2 - hx1, hz1 - hz0, (hx1 + W / 2) / 2, (hz0 + hz1) / 2);

  // Recessed shaft below the floor opening (y = -3.4 .. 0) + warm classroom glow floor at bottom
  const shaftWallMat = ctx.solidMat('#33251B', { roughness: 0.9 });
  addBox(root, [3.6, 3.4, 0.25], [0, -1.7, hz0 - 0.125], shaftWallMat, { cast: false });
  addBox(root, [3.6, 3.4, 0.25], [0, -1.7, hz1 + 0.125], shaftWallMat, { cast: false });
  addBox(root, [0.25, 3.4, 4.1], [hx0 - 0.125, -1.7, 2.5], shaftWallMat, { cast: false });
  addBox(root, [0.25, 3.4, 4.1], [hx1 + 0.125, -1.7, 2.5], shaftWallMat, { cast: false });
  const shaftGlowMat = ctx.mat('ur-shaft-glow', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#FCEBD2', emissive: '#F5D59B', emissiveIntensity: 0.65, roughness: 0.7 });
    ctx.nightEmissives.push({ mat: m, kind: 'window' });
    return m;
  });
  addBox(root, [3.6, 0.15, 3.6], [0, -3.35, 2.5], shaftGlowMat, { cast: false, receive: false });

  // Level (b)+(c): Raised wooden rim & brass corner brackets framing the floor opening (sits cleanly on y = 0)
  addBox(root, [4.2, 0.16, 0.3], [0, 0.08, hz0 - 0.15], trimMat);
  addBox(root, [4.2, 0.16, 0.3], [0, 0.08, hz1 + 0.15], trimMat);
  addBox(root, [0.3, 0.16, 3.6], [hx0 - 0.15, 0.08, 2.5], trimMat);
  addBox(root, [0.3, 0.16, 3.6], [hx1 + 0.15, 0.08, 2.5], trimMat);
  for (const [bx, bz] of [[hx0 - 0.16, hz0 - 0.16], [hx1 + 0.16, hz0 - 0.16], [hx0 - 0.16, hz1 + 0.16], [hx1 + 0.16, hz1 + 0.16]]) {
    addBox(root, [0.46, 0.22, 0.46], [bx, 0.11, bz], brassMat);
  }
  // Broken acoustic ceiling tile resting beside the rim (visual continuity with classroom ceiling!)
  addBox(root, [2.2, 0.14, 1.9], [3.6, 0.07, 3.8], ctx.solidMat('#EDE7DC', { roughness: 0.9 }), { rot: [0, 0.32, 0] });
  addBox(root, [1.5, 0.14, 1.3], [-3.4, 0.07, 4.1], ctx.solidMat('#E5DDD0', { roughness: 0.9 }), { rot: [0, -0.45, 0] });

  // 2. Shell walls (castShadow = false) + baseboards + wainscot + crown rail (trimmed at corners, zero overlap)
  addBox(root, [W + 1.0, H, 0.8], [0, H / 2, backZ - 0.4], wallMat, { cast: false });
  for (const sx of [-W / 2 - 0.4, W / 2 + 0.4]) {
    addBox(root, [0.8, H, depth + 0.8], [sx, H / 2, midZ], wallMat, { cast: false });
  }
  // High attic ceiling over back/mid zone
  addBox(root, [W, 0.6, depth - 6], [0, H + 0.3, backZ + (depth - 6) / 2], beamMat, { cast: false, receive: false });

  // Baseboards (y = 0..0.9) and wainscot (y = 0.9..5.0)
  addBox(root, [W - 0.6, 0.9, 0.2], [0, 0.45, backZ + 0.1], trimMat, { cast: false });
  addBox(root, [W - 0.6, 4.1, 0.12], [0, 2.95, backZ + 0.06], wainscotMat, { cast: false });
  addBox(root, [W - 0.6, 0.28, 0.26], [0, 5.14, backZ + 0.13], trimMat, { cast: false });
  for (const sx of [-W / 2, W / 2]) {
    const inward = sx < 0 ? 1 : -1;
    addBox(root, [0.2, 0.9, depth - 0.4], [sx + inward * 0.1, 0.45, midZ], trimMat, { cast: false });
    addBox(root, [0.12, 4.1, depth - 0.4], [sx + inward * 0.06, 2.95, midZ], wainscotMat, { cast: false });
    addBox(root, [0.26, 0.28, depth - 0.4], [sx + inward * 0.13, 5.14, midZ], trimMat, { cast: false });
  }

  // Timber structural wall pilasters (clear of center x = 0 banner!) & heavy overhead attic trusses
  for (const px of [-24, -12, 12, 24]) {
    addBox(root, [1.1, H - 0.4, 0.85], [px, (H - 0.4) / 2, backZ + 0.425], beamMat, { cast: false });
  }
  for (const tz of [-13.0, -4.0, 5.0]) {
    addBox(root, [W - 0.6, 1.1, 0.9], [0, 22.8, tz], beamMat, { cast: false });
    for (const sx of [-1, 1]) {
      addBox(root, [1.0, 22.8, 0.9], [sx * (W / 2 - 0.6), 11.4, tz], beamMat, { cast: false });
      addBox(root, [5.4, 0.65, 0.65], [sx * (W / 2 - 2.6), 20.4, tz], beamMat, { rot: [0, 0, sx * 0.72], cast: false });
    }
  }

  // Clerestory attic windows along the back wall (y = 14.5, clear of pilasters)
  const winMats: THREE.MeshStandardMaterial[] = [];
  for (const wx of [-18, -6, 6, 18]) {
    const paneMat = new THREE.MeshStandardMaterial({
      map: tex.windowSky(false),
      emissive: '#FFF3D6',
      emissiveMap: tex.windowSky(false),
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    winMats.push(paneMat);
    addBox(root, [5.2, 4.4, 0.22], [wx, 14.2, backZ + 0.12], trimMat, { cast: false });
    addBox(root, [4.6, 3.8, 0.1], [wx, 14.2, backZ + 0.24], paneMat, { cast: false, receive: false });
    addBox(root, [0.2, 3.8, 0.12], [wx, 14.2, backZ + 0.30], trimMat, { cast: false });
    addBox(root, [4.6, 0.2, 0.12], [wx, 14.2, backZ + 0.30], trimMat, { cast: false });
  }

  // Painted banner sign high on back wall ("PRIZE GALLERY — SEATS 1–12")
  const bannerTex = tex.signText('PRIZE GALLERY  ·  SEATS 1 - 12', '#263845', '#F6DFB0');
  addBox(root, [18.5, 2.4, 0.24], [0, 19.8, backZ + 0.18], ctx.texMat('ur-banner', bannerTex, { roughness: 0.65 }), { cast: false });

  // Stacked vintage prize crates & storage shelves along far left/right walls (clear of main actor zone x in [-20, 20])
  const crateMat = ctx.texMat('ur-crate', tex.planks, { color: '#A57C52', roughness: 0.82 });
  for (const [cx, cz, s] of [[-24.2, -13.5, 3.4], [-24.2, -9.4, 2.8], [-24.2, -13.5, 2.2], [24.2, -13.2, 3.6], [24.2, -8.8, 2.6]] as Array<[number, number, number]>) {
    const y = s === 2.2 ? 3.4 + 1.1 : s / 2;
    addBox(root, [s, s, s], [cx, y, cz], crateMat);
  }

  // 3. LIVING SET ANIMATOR 1: Two slow-spinning industrial attic exhaust fans on back wall
  const fanBlades: THREE.Group[] = [];
  for (const fx of [-15.5, 15.5]) {
    const fg = new THREE.Group();
    fg.position.set(fx, 20.2, backZ + 0.35);
    root.add(fg);
    addCyl(fg, 2.2, 2.2, 0.32, [0, 0, 0], ironMat, { segs: 16, rot: [Math.PI / 2, 0, 0], cast: false });
    addCyl(fg, 1.9, 1.9, 0.36, [0, 0, 0.03], ctx.solidMat('#19202B'), { segs: 16, rot: [Math.PI / 2, 0, 0], cast: false });
    const blades = new THREE.Group();
    blades.position.z = 0.24;
    fg.add(blades);
    addCyl(blades, 0.38, 0.38, 0.2, [0, 0, 0], brassMat, { segs: 10, rot: [Math.PI / 2, 0, 0], cast: false });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const b = new THREE.Group();
      b.rotation.z = a;
      blades.add(b);
      addBox(b, [0.55, 1.55, 0.08], [0, 0.92, 0], ctx.solidMat('#64748B', { metalness: 0.45 }), { cast: false });
    }
    fanBlades.push(blades);
  }

  // 4. LIVING SET ANIMATOR 2: Three gently swaying brass industrial pendant lamps hanging from trusses
  const lamps: THREE.Group[] = [];
  const bulbMat = ctx.mat('ur-bulb', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#FFF6D8', emissive: '#FFDF96', emissiveIntensity: 0.9 });
    ctx.nightEmissives.push({ mat: m, kind: 'lamp' });
    return m;
  });
  for (const [lx, lz] of [[-12, -4.0], [0, -4.0], [12, -4.0]] as Array<[number, number]>) {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 22.3, lz);
    root.add(pivot);
    addCyl(pivot, 0.08, 0.08, 4.4, [0, -2.2, 0], ironMat, { segs: 8, cast: false });
    addCyl(pivot, 0.65, 1.75, 1.05, [0, -4.6, 0], brassMat, { segs: 14, cast: false });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), bulbMat);
    bulb.position.set(0, -5.1, 0);
    pivot.add(bulb);
    lamps.push(pivot);
  }

  // 5. LIVING SET ANIMATOR 3: Drifting golden dust motes in the shafts of light
  const moteMat = ctx.solidMat('#FBE4A8', { roughness: 0.4 });
  const motes: Array<{ mesh: THREE.Mesh; base: V3; phase: number }> = [];
  const moteCoords: V3[] = [
    [-9, 9.5, -6], [-4, 12.2, -9], [3, 10.8, -5], [8, 13.0, -8],
    [-12, 11.4, -2], [11, 9.8, -3], [0, 14.0, -7], [-6, 8.6, 0],
  ];
  moteCoords.forEach((mc, i) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), moteMat);
    mesh.position.set(mc[0], mc[1], mc[2]);
    mesh.castShadow = false;
    root.add(mesh);
    motes.push({ mesh, base: mc, phase: i * 1.15 });
  });

  ctx.animators.push((_, t) => {
    fanBlades.forEach((fb, i) => {
      fb.rotation.z = t * (i === 0 ? 1.4 : -1.1);
    });
    lamps.forEach((lp, i) => {
      lp.rotation.z = Math.sin(t * 1.15 + i * 1.7) * 0.045;
      lp.rotation.x = Math.cos(t * 0.85 + i * 1.3) * 0.025;
    });
    motes.forEach(({ mesh, base, phase }) => {
      mesh.position.x = base[0] + Math.sin(t * 0.65 + phase) * 0.55;
      mesh.position.y = base[1] + Math.cos(t * 0.5 + phase) * 0.4;
    });
  });

  // R6 scale reference at stage origin (engine hides it and uses it as anchor)
  addR6Character(root, ctx, [0, 0, 0], 0);

  const setMood = (mood: MapMood) => {
    ctx.applyMood(mood);
    mainLight.intensity = mood === 'day' ? 16 : mood === 'sunset' ? 22 : 28;
    mainLight.color.set(mood === 'night' ? '#FFE2AE' : '#FFE8C2');
    const sky = tex.windowSky(mood === 'night');
    for (const m of winMats) {
      m.map = sky;
      m.emissiveMap = sky;
      m.emissiveIntensity = mood === 'night' ? 0.55 : mood === 'sunset' ? 0.75 : 0.45;
      m.needsUpdate = true;
    }
  };
  setMood('day');

  return {
    name: 'Upper Prize Hall',
    root,
    spots: UPPER_SPOTS,
    setMood,
    update: (dt, elapsed) => {
      for (const fn of ctx.animators) fn(dt, elapsed);
    },
    dispose: () => disposeMap(root, tex),
  };
}
