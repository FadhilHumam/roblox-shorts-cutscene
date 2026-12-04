import * as THREE from 'three';
import {
  addBench,
  addBox,
  addCafeTable,
  addCyl,
  addDoor,
  addGableRoof,
  addHipRoof,
  addLanternPost,
  addSchoolBus,
  addWindow,
  MapContext,
  V3,
} from './kit';

// ===========================================================================
// 1. NORTH RIDGE HERO LANDMARK: CLOCKTOWER, PAVILION & WINDMILL (y = 8)
// ===========================================================================

export function buildClocktower(ctx: MapContext): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, 8, -80);
  ctx.root.add(g);

  const stoneMat = ctx.texMat('ct-stone', ctx.tex.limestone, { color: '#EFE7D6', roughness: 0.85 });
  const stuccoMat = ctx.texMat('ct-stucco', ctx.tex.stucco('#F5EFE4'), { roughness: 0.8 });
  const coralMat = ctx.texMat('ct-coral', ctx.tex.brick, { color: '#D96B52', roughness: 0.82 });
  const tealRoofMat = ctx.texMat('ct-roof', ctx.tex.roofTile('#2E7D87'), { roughness: 0.72 });
  const goldMat = ctx.solidMat('#F5A623', { roughness: 0.35, metalness: 0.65 });
  const ironMat = ctx.solidMat('#262B36', { roughness: 0.55, metalness: 0.45 });
  const clockMat = ctx.mat('clock-face', () => {
    const m = new THREE.MeshStandardMaterial({
      map: ctx.tex.clockFace,
      emissive: '#FFFFFF',
      emissiveIntensity: 0.05,
      roughness: 0.4,
    });
    ctx.nightEmissives.push({ mat: m, kind: 'clock' });
    return m;
  });

  // Stepped plinth (16 x 16 x 2.5)
  addBox(g, [16, 1.2, 16], [0, 0.6, 0], stoneMat);
  addBox(g, [13.6, 1.3, 13.6], [0, 1.85, 0], stoneMat);

  // Main tower shaft (11 x 11 x 20) + coral corner pilasters + string courses
  addBox(g, [10.4, 19.5, 10.4], [0, 12.25, 0], stuccoMat);
  for (const sx of [-5.1, 5.1]) {
    for (const sz of [-5.1, 5.1]) {
      addBox(g, [1.5, 20.2, 1.5], [sx, 12.4, sz], coralMat);
    }
  }
  addBox(g, [11.6, 0.8, 11.6], [0, 10.5, 0], stoneMat);
  addBox(g, [11.8, 1.0, 11.8], [0, 22.0, 0], stoneMat);

  // Door & tall shaft windows
  addDoor(g, ctx, [0, 2.5, 5.24], 0, '#7C3E26', '#EFE7D6', 4.0, 7.4);
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const side = new THREE.Group();
    side.rotation.y = ry;
    g.add(side);
    addWindow(side, ctx, 2.2, 3.8, [0, 15.2, 5.24], 0, '#EFE7D6');
  }

  // Arched belfry gallery (y = 22..29.2)
  for (const sx of [-4.1, 4.1]) {
    for (const sz of [-4.1, 4.1]) {
      addBox(g, [1.3, 6.4, 1.3], [sx, 25.6, sz], stoneMat);
    }
  }
  // Golden bell hanging inside open belfry
  addCyl(g, 0.7, 1.45, 2.1, [0, 25.4, 0], goldMat, { segs: 14 });
  addBox(g, [11.4, 1.2, 11.4], [0, 29.0, 0], stoneMat);

  // 4 glowing clock dials + animated hands
  const handPairs: Array<{ hour: THREE.Group; minute: THREE.Group }> = [];
  const faces: Array<[V3, number]> = [
    [[0, 19.0, 5.35], 0],
    [[0, 19.0, -5.35], Math.PI],
    [[5.35, 19.0, 0], Math.PI / 2],
    [[-5.35, 19.0, 0], -Math.PI / 2],
  ];
  for (const [pos, rotY] of faces) {
    const fg = new THREE.Group();
    fg.position.set(pos[0], pos[1], pos[2]);
    fg.rotation.y = rotY;
    g.add(fg);
    addBox(fg, [4.6, 4.6, 0.25], [0, 0, 0], clockMat, { cast: false });

    const hour = new THREE.Group();
    hour.position.z = 0.18;
    addBox(hour, [0.22, 1.15, 0.1], [0, 0.5, 0], ironMat, { cast: false });
    fg.add(hour);

    const minute = new THREE.Group();
    minute.position.z = 0.22;
    addBox(minute, [0.16, 1.65, 0.1], [0, 0.72, 0], ironMat, { cast: false });
    fg.add(minute);
    handPairs.push({ hour, minute });
  }

  ctx.animators.push((_, t) => {
    for (const p of handPairs) {
      p.minute.rotation.z = -t * 0.45;
      p.hour.rotation.z = -t * 0.0375 - 0.8;
    }
  });

  // Teal pyramidal spire + amber gold finial reaching y = 46 world (+38 local)
  addCyl(g, 0.2, 8.2, 7.6, [0, 33.4, 0], tealRoofMat, { segs: 4, rot: [0, Math.PI / 4, 0] });
  addCyl(g, 0.15, 0.45, 2.0, [0, 37.8, 0], goldMat, { segs: 8 });
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 1), goldMat);
  orb.position.set(0, 39.0, 0);
  g.add(orb);

  return g;
}

export function buildHilltopPavilion(ctx: MapContext): THREE.Group {
  const g = new THREE.Group();
  g.position.set(-54, 8, -80);
  ctx.root.add(g);

  const stoneMat = ctx.texMat('pav-stone', ctx.tex.limestone, { color: '#E8DFCC' });
  const woodMat = ctx.texMat('pav-wood', ctx.tex.planks);
  const roofMat = ctx.texMat('pav-roof', ctx.tex.roofTile('#C95D48'));

  addCyl(g, 8.5, 9.2, 0.9, [0, 0.45, 0], stoneMat, { segs: 8 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    addCyl(g, 0.34, 0.4, 5.4, [Math.cos(a) * 6.5, 3.6, Math.sin(a) * 6.5], woodMat, { segs: 8 });
  }
  addCyl(g, 0.2, 9.4, 3.8, [0, 8.2, 0], roofMat, { segs: 6 });
  addBench(g, ctx, [0, 0.9, -2.5], 0);
  addBench(g, ctx, [0, 0.9, 2.5], Math.PI);
  return g;
}

export function buildHilltopWindmill(ctx: MapContext): THREE.Group {
  const g = new THREE.Group();
  g.position.set(58, 8, -82);
  ctx.root.add(g);

  const stoneMat = ctx.texMat('wm-stone', ctx.tex.limestone, { color: '#E2D8C4' });
  const stuccoMat = ctx.texMat('wm-stucco', ctx.tex.stucco('#F5EFE4'));
  const roofMat = ctx.texMat('wm-roof', ctx.tex.roofTile('#2E7D87'));
  const woodMat = ctx.texMat('wm-wood', ctx.tex.planks);
  const sailMat = ctx.solidMat('#FFF8EE', { roughness: 0.85 });

  addCyl(g, 5.6, 6.6, 2.2, [0, 1.1, 0], stoneMat, { segs: 8 });
  addCyl(g, 3.8, 5.4, 13.0, [0, 8.7, 0], stuccoMat, { segs: 8 });
  addCyl(g, 0.2, 5.2, 4.4, [0, 17.4, 0], roofMat, { segs: 8 });
  addBox(g, [5.0, 8.2, 2.2], [0, 6.3, 4.7], stuccoMat);
  addDoor(g, ctx, [0, 2.2, 5.84], 0, '#7C3E26', '#EFE7D6', 4.0, 7.4);
  addWindow(g, ctx, 2.0, 2.4, [0, 11.4, 4.12], 0, '#EFE7D6');

  const rotor = new THREE.Group();
  rotor.position.set(0, 14.0, 4.4);
  g.add(rotor);
  addCyl(rotor, 0.55, 0.55, 1.4, [0, 0, 0], woodMat, { segs: 10, rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    rotor.add(arm);
    addBox(arm, [0.45, 9.6, 0.28], [0, 4.8, 0.2], woodMat);
    addBox(arm, [2.1, 7.2, 0.12], [1.1, 5.6, 0.25], sailMat, { rot: [0, 0.18, 0] });
  }
  ctx.animators.push((_, t) => {
    rotor.rotation.z = t * 0.42;
  });

  return g;
}

// ===========================================================================
// 2. SENJA ACADEMY (SCHOOL + COURTYARD + BUS)
// ===========================================================================

export function buildSchool(ctx: MapContext): THREE.Group {
  const g = new THREE.Group();
  g.position.set(62, 0.25, -36);
  ctx.root.add(g);

  const brickMat = ctx.texMat('sch-brick', ctx.tex.brick, { roughness: 0.84 });
  const trimMat = ctx.texMat('sch-trim', ctx.tex.limestone, { color: '#F2EBE0', roughness: 0.78 });
  const roofMat = ctx.texMat('sch-roof', ctx.tex.roofTile('#2B6E7D'), { roughness: 0.72 });
  const goldMat = ctx.solidMat('#F5A623', { roughness: 0.35, metalness: 0.6 });
  const signMat = ctx.texMat('sch-sign', ctx.tex.signText('SENJA ACADEMY', '#1E3A5F', '#FFF7E6'), { roughness: 0.5 });

  // Main 2-story central hall (24 x 18 x 13) + flanking wings (9 x 15 x 10.5 each)
  addBox(g, [44, 0.7, 17.6], [0, 0.35, 0], trimMat);
  addBox(g, [20, 20.0, 17], [0, 10.7, 0], brickMat);
  addBox(g, [21, 0.7, 18], [0, 10.7, 0], trimMat); // mid floor cornice
  addHipRoof(g, 20, 17, 5.4, 1.4, roofMat, [0, 20.7, 0]);

  for (const sx of [-16.0, 16.0]) {
    addBox(g, [10, 18.0, 14.5], [sx, 9.7, 0.5], brickMat);
    addHipRoof(g, 10, 14.5, 4.0, 0.9, roofMat, [sx, 18.7, 0.5]);
  }

  // Central portico + 4 columns + steps + parapet sign & gable emblem
  addBox(g, [11.0, 0.7, 4.4], [0, 0.35, 10.7], trimMat);
  for (const cx of [-4.3, -1.8, 1.8, 4.3]) {
    addCyl(g, 0.42, 0.48, 8.6, [cx, 5.0, 11.4], trimMat, { segs: 12 });
  }
  addBox(g, [11.2, 0.9, 4.4], [0, 9.75, 10.7], trimMat);
  addGableRoof(g, 10.6, 4.2, 3.0, 0.6, roofMat, trimMat, [0, 10.2, 10.7]);
  const emblemMat = ctx.texMat('sch-emblem', ctx.tex.signText('EST. 2026', '#1E3A5F', '#F5A623'), { roughness: 0.45 });
  addBox(g, [4.4, 1.0, 0.2], [0, 11.15, 12.84], emblemMat);
  addDoor(g, ctx, [0, 0.7, 8.54], 0, '#1E3A5F', '#F2EBE0', 4.4, 7.4);

  // Windows across main hall and wings (lower sills at 3.0 above each floor)
  for (const wx of [-7.2, -3.6, 3.6, 7.2]) {
    addWindow(g, ctx, 2.6, 3.2, [wx, 15.3, 8.54], 0, '#F8FAFC');
    if (Math.abs(wx) > 5) addWindow(g, ctx, 2.6, 3.2, [wx, 5.3, 8.54], 0, '#F8FAFC');
  }
  for (const sx of [-16.0, 16.0]) {
    for (const off of [-2.4, 2.4]) {
      addWindow(g, ctx, 2.4, 3.2, [sx + off, 5.3, 7.8], 0, '#F8FAFC');
      addWindow(g, ctx, 2.4, 3.2, [sx + off, 15.0, 7.8], 0, '#F8FAFC');
    }
  }

  // Courtyard paving + widened welcome arch + flagpole + bike rack + benches
  addBox(g, [44, 0.24, 13.5], [0, 0.12, 16.0], trimMat);
  for (const ax of [-7.8, 7.8]) {
    addBox(g, [1.2, 8.4, 1.2], [ax, 4.44, 17.8], brickMat);
  }
  addBox(g, [17.2, 1.35, 1.4], [0, 9.3, 17.8], trimMat);
  addBox(g, [10.0, 1.1, 0.24], [0, 9.3, 18.62], signMat);

  addCyl(g, 0.16, 0.24, 14.0, [-13, 7.24, 16], ctx.solidMat('#CBD5E1', { metalness: 0.6 }), { segs: 10 });
  addBox(g, [3.2, 1.8, 0.1], [-11.3, 13.1, 16], ctx.solidMat('#E05A47'), { cast: false });
  addCyl(g, 0.3, 0.3, 0.4, [-13, 14.44, 16], goldMat, { segs: 10 });

  // Bike rack + benches resting cleanly at courtyard top y = 0.24
  const rackMat = ctx.solidMat('#475569', { metalness: 0.5 });
  addBox(g, [6.2, 0.16, 1.8], [13.5, 0.32, 15.5], rackMat);
  for (let i = 0; i < 5; i++) {
    addBox(g, [0.16, 1.4, 1.4], [11.0 + i * 1.25, 1.1, 15.5], rackMat);
  }
  addBench(g, ctx, [-8, 0.24, 13.5], 0);
  addBench(g, ctx, [8, 0.24, 13.5], 0);

  // School bus parked cleanly on east bay
  addBox(ctx.root, [11, 0.08, 17], [92, 0.04, -18], ctx.texMat('bus-asphalt', ctx.tex.asphalt));
  addSchoolBus(ctx.root, ctx, [92, 0.08, -18], 0);

  return g;
}

// ===========================================================================
// 3. FIVE DISTINCT HERO HOUSES
// ===========================================================================

export type HeroHouseStyle = 'ochre' | 'teal' | 'coral' | 'ivory' | 'lavender';

interface HouseSpec {
  wall: string;
  trim: string;
  roof: string;
  door: string;
  shutter?: string;
  roofType: 'gable' | 'hip';
  floors: 1 | 2;
  porch: boolean;
  balcony?: boolean;
  carport?: boolean;
  fence: string;
  flowers: string;
}

const HOUSE_SPECS: Record<HeroHouseStyle, HouseSpec> = {
  ochre: { wall: '#E9BE6B', trim: '#FFF8EE', roof: '#C45B42', door: '#7C3E26', shutter: '#3B6E5C', roofType: 'gable', floors: 2, porch: true, fence: '#B78456', flowers: '#F472B6' },
  teal: { wall: '#6EB5B8', trim: '#FFFFFF', roof: '#334155', door: '#E05A47', shutter: '#FFF8EE', roofType: 'gable', floors: 2, porch: false, balcony: true, fence: '#FFFFFF', flowers: '#FACC15' },
  coral: { wall: '#DE7F6A', trim: '#FFF5EB', roof: '#3D4856', door: '#2B6E7D', shutter: '#2B6E7D', roofType: 'hip', floors: 1, porch: true, fence: '#EFE7D6', flowers: '#FB7185' },
  ivory: { wall: '#F2EFE9', trim: '#334155', roof: '#2E7D87', door: '#D97706', roofType: 'hip', floors: 2, porch: false, balcony: true, carport: true, fence: '#475569', flowers: '#60A5FA' },
  lavender: { wall: '#CFC4E4', trim: '#FFFDF9', roof: '#524A6E', door: '#E05A47', shutter: '#4B5563', roofType: 'gable', floors: 2, porch: true, balcony: true, fence: '#E2D9CE', flowers: '#F43F5E' },
};

export function buildHeroHouse(ctx: MapContext, style: HeroHouseStyle, pos: V3, rotY = 0): THREE.Group {
  const sp = HOUSE_SPECS[style];
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  ctx.root.add(g);

  const w = 17.6;
  const d = 13.0;
  const h = sp.floors === 2 ? 19.5 : 10.0;
  const wallTop = h + 0.6;
  const wallMat = ctx.texMat(`h-wall:${style}`, ctx.tex.stucco(sp.wall, 2, 2), { roughness: 0.82 });
  const trimMat = ctx.solidMat(sp.trim, { roughness: 0.72 });
  const roofMat = ctx.texMat(`h-roof:${style}`, ctx.tex.roofTile(sp.roof, 3, 2), { roughness: 0.76 });
  const plinthMat = ctx.texMat('h-plinth', ctx.tex.limestone, { color: '#DCD2BD' });

  // Yard lawn pad + stone walkway + plinth resting cleanly with zero coplanar overlap
  addBox(g, [22.4, 0.14, 17.6], [0, 0.07, 1.3], ctx.texMat('h-yard', ctx.tex.grassStud));
  addBox(g, [4.0, 0.14, 3.3], [0, 0.21, 8.45], plinthMat);
  addBox(g, [w + 0.6, 0.6, d + 0.6], [0, 0.3, 0], plinthMat);

  // Main body + non-colliding cornice band + chimney + roof
  addBox(g, [w, h, d], [0, 0.6 + h / 2, 0], wallMat);
  addBox(g, [w + 0.36, 0.44, d], [0, wallTop + 0.22, 0], trimMat);
  const roofBase = wallTop + 0.44;
  addBox(g, [2.0, 5.4, 2.0], [w * 0.32, roofBase + 2.7, -d * 0.22], ctx.texMat('h-chim', ctx.tex.brick));

  if (sp.roofType === 'gable') {
    addGableRoof(g, w, d, 4.6, 0.9, roofMat, wallMat, [0, roofBase, 0]);
  } else {
    addHipRoof(g, w, d, 4.2, 0.9, roofMat, [0, roofBase, 0]);
  }

  // Front door (4.0 x 7.4) + windows (sills at 3.0 above each floor)
  addDoor(g, ctx, [0, 0.6, d / 2 + 0.04], 0, sp.door, sp.trim, 4.0, 7.4);
  for (const wx of [-5.8, 5.8]) {
    addWindow(g, ctx, 2.6, 3.2, [wx, 5.2, d / 2 + 0.04], 0, sp.trim, sp.shutter);
    if (sp.floors === 2) {
      addWindow(g, ctx, 2.6, 3.0, [wx, 15.1, d / 2 + 0.04], 0, sp.trim, sp.shutter);
    }
  }
  if (sp.floors === 2) {
    addWindow(g, ctx, 2.8, 3.0, [0, 15.1, d / 2 + 0.04], 0, sp.trim);
  }
  // Side windows
  for (const sx of [-1, 1]) {
    addWindow(g, ctx, 2.8, 3.2, [sx * (w / 2 + 0.04), 5.2, 0], sx * (Math.PI / 2), sp.trim);
    if (sp.floors === 2) {
      addWindow(g, ctx, 2.8, 3.0, [sx * (w / 2 + 0.04), 15.1, 0], sx * (Math.PI / 2), sp.trim);
    }
  }

  // Optional covered porch, 2F balcony at y=10.6 (clears 7.4 door & shutters), or side carport
  if (sp.porch) {
    addBox(g, [6.8, 0.46, 3.6], [0, 0.37, d / 2 + 2.1], plinthMat);
    for (const px of [-3.0, 3.0]) {
      addCyl(g, 0.22, 0.24, 8.4, [px, 4.8, d / 2 + 3.4], trimMat, { segs: 8 });
    }
    addBox(g, [7.2, 0.36, 4.0], [0, 9.2, d / 2 + 2.0], roofMat, { rot: [0.12, 0, 0] });
  }
  if (sp.balcony && sp.floors === 2) {
    const woodMat = ctx.texMat('h-wood', ctx.tex.planks);
    addBox(g, [6.4, 0.36, 3.2], [0, 10.6, d / 2 + 1.6], woodMat);
    addBox(g, [6.4, 1.6, 0.22], [0, 11.58, d / 2 + 3.09], trimMat);
    for (const rx of [-3.09, 3.09]) addBox(g, [0.22, 1.6, 2.98], [rx, 11.58, d / 2 + 1.49], trimMat);
  }
  if (sp.carport) {
    addBox(g, [6.2, 0.2, 9.8], [w / 2 + 3.1, 0.24, 0.6], plinthMat);
    for (const cz of [-3.8, 4.8]) addCyl(g, 0.22, 0.22, 8.2, [w / 2 + 5.7, 4.44, cz], trimMat, { segs: 8 });
    addBox(g, [6.4, 0.38, 10.2], [w / 2 + 3.2, 8.73, 0.6], roofMat);
  }

  // Non-overlapping garden fences, flower beds & mailbox resting on lawn y = 0.14
  const fenceMat = ctx.solidMat(sp.fence, { roughness: 0.8 });
  addBox(g, [0.3, 1.8, 17.1], [-10.85, 1.04, 1.15], fenceMat);
  if (!sp.carport) addBox(g, [0.3, 1.8, 17.1], [10.85, 1.04, 1.15], fenceMat);
  addBox(g, [8.8, 1.8, 0.3], [-6.6, 1.04, 9.85], fenceMat);
  addBox(g, [sp.carport ? 6.6 : 8.8, 1.8, 0.3], [sp.carport ? 5.5 : 6.6, 1.04, 9.85], fenceMat);

  const flowerMat = ctx.solidMat(sp.flowers, { roughness: 0.7 });
  const bushMat = ctx.solidMat('#43964D', { roughness: 0.88, flatShading: true });
  for (const bx of [-6.8, 6.8]) {
    addBox(g, [3.8, 0.85, 1.1], [bx, 0.565, d / 2 + 0.9], bushMat);
    addBox(g, [3.2, 0.35, 0.75], [bx, 1.165, d / 2 + 0.9], flowerMat);
  }
  const mailX = sp.porch ? 5.2 : 2.8;
  addCyl(g, 0.14, 0.16, 2.4, [mailX, 1.34, 9.0], trimMat, { segs: 8 });
  addBox(g, [0.75, 0.55, 1.05], [mailX, 2.815, 9.0], ctx.solidMat(sp.door));

  return g;
}

// ===========================================================================
// 4. THREE CANAL PROMENADE SHOPHOUSES (KOPI SENJA, ROTI PAGI, SENJA MART)
// ===========================================================================

export function buildShophouses(ctx: MapContext): THREE.Group {
  const g = new THREE.Group();
  ctx.root.add(g);

  const plinthMat = ctx.texMat('shop-plinth', ctx.tex.limestone);
  const frameMat = ctx.solidMat('#FFF9F0', { roughness: 0.72 });

  const specs = [
    {
      name: 'KOPI SENJA',
      pos: [-22, 0.25, 14] as V3,
      wall: '#B8E0D2',
      roof: '#D96B52',
      awning: ['#E05A47', '#FFF8EE'] as [string, string],
      signBg: '#1F3A3D',
      signFg: '#FFE6BA',
      door: '#7C3E26',
      patio: true,
    },
    {
      name: 'ROTI PAGI',
      pos: [18, 0.25, 14] as V3,
      wall: '#F6DCA8',
      roof: '#B4533C',
      awning: ['#F5A623', '#FFFDF7'] as [string, string],
      signBg: '#7C2D12',
      signFg: '#FFF7E6',
      door: '#92400E',
      patio: false,
    },
    {
      name: 'SENJA MART',
      pos: [35, 0.25, 14] as V3,
      wall: '#CBE5F6',
      roof: '#2E7D87',
      awning: ['#2E7D87', '#FFFFFF'] as [string, string],
      signBg: '#1E3A8A',
      signFg: '#FFFFFF',
      door: '#1D4ED8',
      patio: false,
    },
  ];

  for (const s of specs) {
    const sg = new THREE.Group();
    // Face -Z toward Main Boulevard while keeping rear canal-side windows & doorway
    sg.position.set(s.pos[0], s.pos[1], s.pos[2]);
    sg.rotation.y = Math.PI;
    g.add(sg);

    const w = 14.5;
    const d = 10.5;
    const h = 16.5;
    const wallTop = h + 0.5;
    const wallMat = ctx.texMat(`shop-w:${s.name}`, ctx.tex.stucco(s.wall, 2, 2));
    const roofMat = ctx.texMat(`shop-r:${s.name}`, ctx.tex.roofTile(s.roof, 3, 2));
    const awnMat = ctx.texMat(`shop-a:${s.name}`, ctx.tex.awningStripe(s.awning[0], s.awning[1], 4));
    const signMat = ctx.texMat(`shop-s:${s.name}`, ctx.tex.signText(s.name, s.signBg, s.signFg), { roughness: 0.45 });

    addBox(sg, [w + 0.6, 0.5, d + 0.6], [0, 0.25, 0], plinthMat);
    addBox(sg, [w, h, d], [0, h / 2 + 0.5, 0], wallMat);
    addBox(sg, [w + 0.36, 0.44, d], [0, wallTop + 0.22, 0], frameMat);
    addGableRoof(sg, w, d, 3.8, 0.8, roofMat, wallMat, [0, wallTop + 0.44, 0]);

    // Storefront face (+Z local = facing -Z Main Boulevard)
    addDoor(sg, ctx, [-3.4, 0.5, d / 2 + 0.04], 0, s.door, '#FFF9F0', 4.0, 7.4);
    addWindow(sg, ctx, 4.8, 3.8, [3.0, 5.4, d / 2 + 0.04], 0, '#FFF9F0');
    addBox(sg, [w - 0.8, 0.4, 2.8], [0, 8.8, d / 2 + 1.38], awnMat, { rot: [0.32, 0, 0] });
    addBox(sg, [8.2, 1.5, 0.24], [0, 10.6, d / 2 + 0.18], signMat);
    for (const wx of [-3.8, 3.8]) {
      addWindow(sg, ctx, 2.6, 3.0, [wx, 14.0, d / 2 + 0.04], 0, '#FFF9F0');
    }

    // Double-fronted Canal Promenade storefront (-Z local = facing +Z Canal)
    addDoor(sg, ctx, [-3.4, 0.5, -d / 2 - 0.04], Math.PI, s.door, '#FFF9F0', 4.0, 7.4);
    addWindow(sg, ctx, 4.8, 3.8, [3.0, 5.4, -d / 2 - 0.04], Math.PI, '#FFF9F0');
    addBox(sg, [w - 0.8, 0.4, 2.8], [0, 8.8, -d / 2 - 1.38], awnMat, { rot: [-0.32, 0, 0] });
    addBox(sg, [8.2, 1.5, 0.24], [0, 10.6, -d / 2 - 0.18], signMat, { rot: [0, Math.PI, 0] });
    for (const wx of [-3.8, 3.8]) {
      addWindow(sg, ctx, 2.6, 3.0, [wx, 14.0, -d / 2 - 0.04], Math.PI, '#FFF9F0');
    }

    if (s.patio) {
      // Raised timber patio deck cleanly atop boardwalk (y = 0.24..0.36) + 2 flanking cafe tables
      const patioMat = ctx.texMat('shop-patio', ctx.tex.planks);
      addBox(sg, [16, 0.12, 6.8], [0, 0.3, -d / 2 - 3.6], patioMat);
      addCafeTable(sg, ctx, [-4.8, 0.36, -d / 2 - 3.8], '#E05A47');
      addCafeTable(sg, ctx, [4.8, 0.36, -d / 2 - 3.8], '#F5A623');
    }
  }

  // Continuous paved north canal boardwalk connecting all 3 shophouses
  addBox(g, [76, 0.24, 7.2], [8, 0.12, 23.2], plinthMat);

  // Vending machine beside Senja Mart (cleared of 14.5-wide storefront edge)
  addBox(ctx.root, [2.4, 5.2, 2.0], [44.6, 2.6, 11.5], ctx.solidMat('#DC2626'));
  addBox(ctx.root, [1.6, 2.5, 0.12], [44.6, 3.1, 10.44], ctx.solidMat('#E0F2FE'), { cast: false });

  return g;
}

// ===========================================================================
// 5. SUNKEN PARK & PLAYGROUND (x in [52, 98], z in [5, 25])
// ===========================================================================

export function buildParkAndPlayground(ctx: MapContext): THREE.Group {
  const g = new THREE.Group();
  ctx.root.add(g);

  const wallMat = ctx.texMat('pk-wall', ctx.tex.limestone, { color: '#E6DEC8' });
  const sandMat = ctx.solidMat('#EAD4A3', { roughness: 0.92 });
  const woodMat = ctx.texMat('pk-wood', ctx.tex.planks);
  const redMat = ctx.solidMat('#E05A47', { roughness: 0.6 });
  const tealMat = ctx.solidMat('#2E7D87', { roughness: 0.6 });
  const goldMat = ctx.solidMat('#F5A623', { roughness: 0.55 });
  const steelMat = ctx.solidMat('#CBD5E1', { roughness: 0.35, metalness: 0.6 });

  // Low limestone perimeter curb & paved diagonals
  addBox(g, [46, 0.8, 0.7], [75, 0.4, 5.2], wallMat);
  addBox(g, [46, 0.8, 0.7], [75, 0.4, 24.8], wallMat);
  addBox(g, [0.7, 0.8, 19.6], [52.2, 0.4, 15], wallMat);
  addBox(g, [0.7, 0.8, 19.6], [97.8, 0.4, 15], wallMat);
  addBox(g, [14, 0.24, 19], [75, 0.12, 15], wallMat);

  // Sandbox + slide tower (x=63, z=15)
  addBox(g, [11, 0.3, 10], [63, 0.15, 15], sandMat);
  for (const [px, pz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
    addBox(g, [0.4, 5.4, 0.4], [63 + px, 3.0, 15 + pz], woodMat);
  }
  addBox(g, [3.8, 0.3, 3.8], [63, 3.45, 15], goldMat);
  addHipRoof(g, 3.8, 3.8, 2.2, 0.4, redMat, [63, 5.7, 15]);
  addBox(g, [1.6, 0.22, 4.8], [63, 1.85, 18.6], tealMat, { rot: [0.68, 0, 0] });

  // 2-seat swing set (x=85, z=12)
  for (const sx of [81.6, 88.4]) {
    addCyl(g, 0.16, 0.18, 6.4, [sx, 3.1, 10.45], steelMat, { rot: [0.24, 0, 0] });
    addCyl(g, 0.16, 0.18, 6.4, [sx, 3.1, 13.55], steelMat, { rot: [-0.24, 0, 0] });
  }
  addCyl(g, 0.18, 0.18, 7.2, [85, 6.2, 12], steelMat, { rot: [0, 0, Math.PI / 2] });
  for (const ox of [-1.3, 1.3]) {
    addBox(g, [1.1, 0.18, 0.7], [85 + ox, 1.8, 12], redMat);
    addCyl(g, 0.04, 0.04, 4.3, [85 + ox - 0.42, 4.05, 12], steelMat);
    addCyl(g, 0.04, 0.04, 4.3, [85 + ox + 0.42, 4.05, 12], steelMat);
  }

  // Seesaw + shaded pergola + benches (resting cleanly on pads)
  addBox(g, [5.8, 0.22, 0.9], [85, 1.25, 19.5], goldMat, { rot: [0, 0, 0.16] });
  addBox(g, [0.5, 1.1, 1.2], [85, 0.55, 19.5], redMat);
  addBox(g, [7.6, 0.24, 5.2], [75, 0.12, 10.5], wallMat);
  for (const [px, pz] of [[-3.3, -2.1], [3.3, -2.1], [-3.3, 2.1], [3.3, 2.1]]) {
    addBox(g, [0.35, 5.4, 0.35], [75 + px, 2.94, 10.5 + pz], woodMat);
  }
  for (let i = -3; i <= 3; i++) addBox(g, [0.28, 0.28, 5.6], [75 + i * 1.0, 5.78, 10.5], woodMat);
  addBench(g, ctx, [75, 0.24, 10.5], 0);
  addLanternPost(g, ctx, [54, 0.2, 7.5]);
  addLanternPost(g, ctx, [96, 0.2, 22.5]);

  return g;
}

// ===========================================================================
// 6. WATERFRONT NIGHT MARKET (PASAR SENJA) & STRING LIGHTS
// ===========================================================================

export function buildWaterfrontMarket(ctx: MapContext): THREE.Group {
  const g = new THREE.Group();
  ctx.root.add(g);

  const stoneMat = ctx.texMat('mkt-pad', ctx.tex.limestone);
  const woodMat = ctx.texMat('mkt-wood', ctx.tex.planks);
  const signMat = ctx.texMat('mkt-sign', ctx.tex.signText('PASAR SENJA', '#7C2D12', '#FFF7E6'));
  const bulbMat = ctx.mat('market-bulb', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#FFF5D6', emissive: '#FFD27A', emissiveIntensity: 0.25 });
    ctx.nightEmissives.push({ mat: m, kind: 'lamp' });
    return m;
  });

  // Waterfront paved market promenade (x in [6, 66], z in [49, 68])
  addBox(g, [62, 0.26, 20], [36, 0.13, 58.5], stoneMat);

  // Entrance arch sign
  for (const ax of [8.5, 19.5]) addBox(g, [0.55, 6.2, 0.55], [ax, 3.2, 49.5], woodMat);
  addBox(g, [12.0, 1.5, 0.45], [14, 6.4, 49.5], signMat);

  const stallColors: Array<[string, string]> = [
    ['#E05A47', '#FFF8EE'],
    ['#2E7D87', '#FFF8EE'],
    ['#F5A623', '#FFFDF7'],
    ['#6B4E9B', '#FFF8EE'],
  ];
  const crateColors = ['#EF4444', '#F59E0B', '#22C55E', '#A855F7'];

  const xs = [14, 28, 42, 56];
  xs.forEach((sx, idx) => {
    const st = new THREE.Group();
    st.position.set(sx, 0.26, 59);
    g.add(st);

    const [c1, c2] = stallColors[idx % stallColors.length];
    const canopyMat = ctx.texMat(`stall:${idx}`, ctx.tex.awningStripe(c1, c2, 3));

    addBox(st, [8.4, 1.5, 3.2], [0, 0.75, 1.2], woodMat);
    for (const [px, pz] of [[-3.9, -1.6], [3.9, -1.6], [-3.9, 2.5], [3.9, 2.5]]) {
      addBox(st, [0.3, 4.6, 0.3], [px, 2.3, pz], woodMat);
    }
    addBox(st, [9.2, 0.3, 5.2], [0, 4.7, 0.45], canopyMat, { rot: [-0.22, 0, 0] });

    // Produce crates on counter
    for (let k = -1; k <= 1; k++) {
      addBox(st, [1.5, 0.7, 1.2], [k * 2.2, 1.85, 1.1], ctx.solidMat(crateColors[(idx + k + 4) % 4]));
    }
  });

  // Warm string-light poles & glowing bulbs along market row
  const poleMat = ctx.solidMat('#262B36', { roughness: 0.6 });
  for (const px of [8, 21, 35, 49, 63]) {
    addCyl(g, 0.14, 0.18, 6.2, [px, 3.1, 52.5], poleMat, { segs: 8 });
  }
  for (let x = 9; x <= 62; x += 3.2) {
    const sag = Math.sin(((x - 8) % 14) / 14 * Math.PI) * 0.65;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), bulbMat);
    bulb.position.set(x, 6.0 - sag, 52.5);
    bulb.castShadow = false;
    g.add(bulb);
  }

  return g;
}
