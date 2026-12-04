import * as THREE from 'three';
import { TextureSet } from './textures';

export type V3 = [number, number, number];
export type MapMood = 'day' | 'sunset' | 'night';

export interface EmissiveEntry {
  mat: THREE.MeshStandardMaterial;
  kind: 'window' | 'lamp' | 'clock' | 'aqua';
}

export interface MapContext {
  root: THREE.Group;
  tex: TextureSet;
  nightEmissives: EmissiveEntry[];
  animators: Array<(dt: number, t: number) => void>;
  mat: (key: string, make: () => THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial;
  solidMat: (hex: string, opts?: { roughness?: number; metalness?: number; flatShading?: boolean }) => THREE.MeshStandardMaterial;
  texMat: (
    key: string,
    map: THREE.Texture,
    opts?: { color?: string; roughness?: number; metalness?: number },
  ) => THREE.MeshStandardMaterial;
  applyMood: (mood: MapMood) => void;
}

export function createMapContext(root: THREE.Group, tex: TextureSet): MapContext {
  const matCache = new Map<string, THREE.MeshStandardMaterial>();
  const nightEmissives: EmissiveEntry[] = [];
  const animators: Array<(dt: number, t: number) => void> = [];

  const mat = (key: string, make: () => THREE.MeshStandardMaterial) => {
    let m = matCache.get(key);
    if (!m) {
      m = make();
      matCache.set(key, m);
    }
    return m;
  };

  const solidMat = (hex: string, opts: { roughness?: number; metalness?: number; flatShading?: boolean } = {}) => {
    const r = opts.roughness ?? 0.82;
    const me = opts.metalness ?? 0.0;
    const fs = opts.flatShading ?? false;
    return mat(
      `solid:${hex}:${r}:${me}:${fs}`,
      () => new THREE.MeshStandardMaterial({ color: hex, roughness: r, metalness: me, flatShading: fs }),
    );
  };

  const texMat = (
    key: string,
    map: THREE.Texture,
    opts: { color?: string; roughness?: number; metalness?: number } = {},
  ) => {
    const r = opts.roughness ?? 0.86;
    const me = opts.metalness ?? 0.0;
    const col = opts.color ?? '#FFFFFF';
    return mat(
      `tex:${key}:${col}:${r}:${me}`,
      () => new THREE.MeshStandardMaterial({ color: col, map, roughness: r, metalness: me }),
    );
  };

  const applyMood = (mood: MapMood) => {
    for (const e of nightEmissives) {
      if (e.kind === 'window') {
        if (mood === 'day') {
          e.mat.color.set('#8EC5E8');
          e.mat.emissive.set('#000000');
          e.mat.emissiveIntensity = 0;
        } else if (mood === 'sunset') {
          e.mat.color.set('#FFD38A');
          e.mat.emissive.set('#FFB65C');
          e.mat.emissiveIntensity = 0.65;
        } else {
          e.mat.color.set('#FFDF9E');
          e.mat.emissive.set('#FFCA7A');
          e.mat.emissiveIntensity = 1.35;
        }
      } else if (e.kind === 'lamp') {
        if (mood === 'day') {
          e.mat.color.set('#FFF5D6');
          e.mat.emissive.set('#FFE4A3');
          e.mat.emissiveIntensity = 0.2;
        } else if (mood === 'sunset') {
          e.mat.color.set('#FFE6A8');
          e.mat.emissive.set('#FFD27A');
          e.mat.emissiveIntensity = 1.1;
        } else {
          e.mat.color.set('#FFF3CC');
          e.mat.emissive.set('#FFE099');
          e.mat.emissiveIntensity = 2.1;
        }
      } else if (e.kind === 'aqua') {
        if (mood === 'day') {
          e.mat.emissiveIntensity = 0.25;
        } else if (mood === 'sunset') {
          e.mat.emissiveIntensity = 0.65;
        } else {
          e.mat.emissiveIntensity = 1.25;
        }
      } else {
        if (mood === 'day') {
          e.mat.emissive.set('#FFFFFF');
          e.mat.emissiveIntensity = 0.05;
        } else if (mood === 'sunset') {
          e.mat.emissive.set('#FFE6BA');
          e.mat.emissiveIntensity = 0.45;
        } else {
          e.mat.emissive.set('#FFE6BA');
          e.mat.emissiveIntensity = 0.95;
        }
      }
    }
  };

  return { root, tex, nightEmissives, animators, mat, solidMat, texMat, applyMood };
}

export function addBox(
  parent: THREE.Object3D,
  size: V3,
  pos: V3,
  material: THREE.Material,
  opts: { rot?: V3; cast?: boolean; receive?: boolean } = {},
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
  m.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = opts.receive ?? true;
  parent.add(m);
  return m;
}

export function addCyl(
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  pos: V3,
  material: THREE.Material,
  opts: { segs?: number; rot?: V3; cast?: boolean; receive?: boolean } = {},
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, opts.segs ?? 12), material);
  m.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = opts.receive ?? true;
  parent.add(m);
  return m;
}

/** Gable roof spanning width W (along X) and depth D (along Z) with ridge along X. */
export function addGableRoof(
  parent: THREE.Object3D,
  w: number,
  d: number,
  h: number,
  overhang: number,
  roofMat: THREE.Material,
  gableMat: THREE.Material,
  pos: V3,
  rotY = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);

  // Triangular gable prism filling the front/back end triangles cleanly
  const shape = new THREE.Shape();
  shape.moveTo(-d / 2, 0);
  shape.lineTo(d / 2, 0);
  shape.lineTo(0, h);
  shape.closePath();

  // Recessed gable prism so side edges sit 0.06 inside wall faces (no edge z-fighting)
  const gableW = Math.max(0.4, w - 0.12);
  const gableGeo = new THREE.ExtrudeGeometry(shape, { depth: gableW, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-gableW / 2, 0, 0);
  const gableMesh = new THREE.Mesh(gableGeo, gableMat);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  g.add(gableMesh);

  // Two pitched roof slabs resting flush atop the gable slope along the outward normal
  const spanW = w + overhang * 2;
  const overhangRun = overhang * 0.65;
  const totalRun = d / 2 + overhangRun;
  const slopeAngle = Math.atan2(h, d / 2);
  const cosA = Math.cos(slopeAngle);
  const sinA = Math.sin(slopeAngle);
  const slopeLen = totalRun / cosA;
  const slabThick = 0.34;

  for (const side of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(spanW, slabThick, slopeLen), roofMat);
    const zBot = side * (totalRun * 0.5);
    const yBot = h - (totalRun * 0.5) * (h / (d / 2));
    slab.position.set(0, yBot + (slabThick * 0.5) * cosA, zBot + side * (slabThick * 0.5) * sinA);
    slab.rotation.x = side * slopeAngle;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);
  }

  // Ridge cap beam sitting atop the slab V-seam
  addBox(g, [spanW + 0.12, 0.28, 0.48], [0, h + (slabThick / cosA) * 0.65, 0], roofMat);
  return g;
}

/** 4-sided pitched hip roof with ridge along the longer horizontal axis. */
export function addHipRoof(
  parent: THREE.Object3D,
  w: number,
  d: number,
  h: number,
  overhang: number,
  roofMat: THREE.Material,
  pos: V3,
): THREE.Mesh {
  const rw = w + overhang * 2;
  const rd = d + overhang * 2;
  const hw = rw / 2;
  const hd = rd / 2;
  const ridgeHalf = Math.max(0, Math.abs(rw - rd) * 0.36);
  const rx = rw >= rd ? ridgeHalf : 0;
  const rz = rd > rw ? ridgeHalf : 0;

  const verts = new Float32Array([
    // Front (+Z) slope
    -hw, 0, hd,  hw, 0, hd,  rx, h, rz,
    -hw, 0, hd,  rx, h, rz, -rx, h, -rz,
    // Back (-Z) slope
    hw, 0, -hd, -hw, 0, -hd, -rx, h, -rz,
    hw, 0, -hd, -rx, h, -rz,  rx, h, rz,
    // Right (+X) slope
    hw, 0, hd,   hw, 0, -hd,  rx, h, -rz,
    hw, 0, hd,   rx, h, -rz,  rx, h, rz,
    // Left (-X) slope
    -hw, 0, -hd, -hw, 0, hd, -rx, h, rz,
    -hw, 0, -hd, -rx, h, rz, -rx, h, -rz,
    // Soffit underside
    -hw, 0, -hd,  hw, 0, -hd,  hw, 0, hd,
    -hw, 0, -hd,  hw, 0, hd,  -hw, 0, hd,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  // Planar UVs so tiled roof textures map smoothly across pitches
  const uvs = new Float32Array((verts.length / 3) * 2);
  for (let i = 0; i < verts.length; i += 3) {
    const ui = (i / 3) * 2;
    uvs[ui] = (verts[i] + hw) / 4;
    uvs[ui + 1] = (verts[i + 2] + hd) / 4;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const mesh = new THREE.Mesh(geo, roofMat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Recessed framed window whose pane glows softly at sunset and brightly at night. */
export function addWindow(
  parent: THREE.Object3D,
  ctx: MapContext,
  w: number,
  h: number,
  pos: V3,
  rotY: number,
  frameColor = '#F8FAFC',
  shutterColor?: string,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);

  const frameMat = ctx.solidMat(frameColor, { roughness: 0.72 });
  const glassMat = ctx.mat('win-glass', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#8EC5E8', roughness: 0.2, metalness: 0.1 });
    ctx.nightEmissives.push({ mat: m, kind: 'window' });
    return m;
  });

  // Glass pane (emissive parts never cast shadows per Vault rule)
  addBox(g, [w, h, 0.08], [0, 0, 0.04], glassMat, { cast: false, receive: false });

  // Outer frame + mullions + protruding sill
  const fw = 0.22;
  addBox(g, [w + fw * 2, fw, 0.24], [0, h / 2 + fw * 0.5, 0.12], frameMat);
  addBox(g, [w + fw * 2 + 0.28, fw * 1.15, 0.34], [0, -h / 2 - fw * 0.575, 0.17], frameMat);
  addBox(g, [fw, h, 0.22], [-w / 2 - fw * 0.5, 0, 0.11], frameMat);
  addBox(g, [fw, h, 0.22], [w / 2 + fw * 0.5, 0, 0.11], frameMat);
  addBox(g, [0.12, h, 0.12], [0, 0, 0.08], frameMat);
  addBox(g, [w * 0.5 - 0.06, 0.12, 0.12], [-w * 0.25 - 0.03, h * 0.08, 0.08], frameMat);
  addBox(g, [w * 0.5 - 0.06, 0.12, 0.12], [w * 0.25 + 0.03, h * 0.08, 0.08], frameMat);

  if (shutterColor) {
    const shutMat = ctx.solidMat(shutterColor, { roughness: 0.78 });
    const sw = Math.max(0.55, w * 0.34);
    for (const s of [-1, 1]) {
      addBox(g, [sw, h + 0.1, 0.14], [s * (w / 2 + fw + sw / 2 + 0.08), 0, 0.08], shutMat);
    }
  }
  return g;
}

/** 3.6 x 6.2 stud doorway calibrated for a 5-stud Roblox character. */
export function addDoor(
  parent: THREE.Object3D,
  ctx: MapContext,
  pos: V3,
  rotY: number,
  doorColor = '#8B4A2B',
  frameColor = '#F8FAFC',
  w = 4.0,
  h = 7.4,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);

  const doorMat = ctx.solidMat(doorColor, { roughness: 0.74 });
  const frameMat = ctx.solidMat(frameColor, { roughness: 0.78 });
  const goldMat = ctx.solidMat('#F5A623', { roughness: 0.35, metalness: 0.65 });

  addBox(g, [w, h, 0.18], [0, h / 2, 0.09], doorMat);
  addBox(g, [0.28, h, 0.3], [-w / 2 - 0.14, h / 2, 0.15], frameMat);
  addBox(g, [0.28, h, 0.3], [w / 2 + 0.14, h / 2, 0.15], frameMat);
  addBox(g, [w + 0.56, 0.36, 0.36], [0, h + 0.18, 0.18], frameMat);
  addBox(g, [0.22, 0.52, 0.14], [w * 0.34, 3.4, 0.25], goldMat);
  return g;
}

export function addLanternPost(
  parent: THREE.Object3D,
  ctx: MapContext,
  pos: V3,
  height = 10.0,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);

  const ironMat = ctx.solidMat('#262B36', { roughness: 0.5, metalness: 0.55 });
  const bulbMat = ctx.mat('lantern-bulb', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#FFF5D6', emissive: '#FFE4A3', emissiveIntensity: 0.2, roughness: 0.3 });
    ctx.nightEmissives.push({ mat: m, kind: 'lamp' });
    return m;
  });

  const poleH = Math.max(2, height - 1.35);
  addCyl(g, 0.32, 0.46, 0.7, [0, 0.35, 0], ironMat, { segs: 8 });
  addCyl(g, 0.14, 0.2, poleH, [0, 0.7 + poleH / 2, 0], ironMat, { segs: 8 });
  addBox(g, [0.85, 0.18, 0.85], [0, height - 0.56, 0], ironMat);
  addBox(g, [0.62, 0.72, 0.62], [0, height - 0.11, 0], bulbMat, { cast: false, receive: false });
  addCyl(g, 0.08, 0.68, 0.52, [0, height + 0.51, 0], ironMat, { segs: 4, rot: [0, Math.PI / 4, 0] });
  return g;
}

const OAK_GREENS = ['#4FA353', '#3D8C48', '#62B35B'];

export function addOakTree(
  parent: THREE.Object3D,
  ctx: MapContext,
  pos: V3,
  scale = 1,
  yaw = 0,
  tintIdx = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.scale.setScalar(scale);
  g.rotation.y = yaw;
  parent.add(g);

  const barkMat = ctx.solidMat('#6E4B32', { roughness: 0.92, flatShading: true });
  const leafMat = ctx.solidMat(OAK_GREENS[tintIdx % OAK_GREENS.length], { roughness: 0.85, flatShading: true });
  const leafDark = ctx.solidMat('#367D42', { roughness: 0.88, flatShading: true });

  addCyl(g, 0.45, 0.72, 4.8, [0, 2.4, 0], barkMat, { segs: 7 });
  const clumps: Array<[number, number, number, number, boolean]> = [
    [0, 6.9, 0, 2.65, false],
    [-1.55, 5.9, 0.65, 1.85, true],
    [1.6, 6.0, -0.55, 1.9, false],
    [0.35, 6.2, 1.5, 1.75, false],
    [-0.45, 6.1, -1.45, 1.8, true],
    [0.15, 8.6, 0.1, 1.8, false],
  ];
  for (const [cx, cy, cz, r, dark] of clumps) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), dark ? leafDark : leafMat);
    m.position.set(cx, cy, cz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

export function addCypressTree(
  parent: THREE.Object3D,
  ctx: MapContext,
  pos: V3,
  scale = 1,
  yaw = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.scale.setScalar(scale);
  g.rotation.y = yaw;
  parent.add(g);

  const barkMat = ctx.solidMat('#5F402B', { roughness: 0.92, flatShading: true });
  const leafMat = ctx.solidMat('#2F6B4E', { roughness: 0.86, flatShading: true });

  addCyl(g, 0.26, 0.4, 2.8, [0, 1.4, 0], barkMat, { segs: 6 });
  for (let i = 0; i < 4; i++) {
    const radius = 1.8 - i * 0.3;
    const height = 3.6 - i * 0.25;
    addCyl(g, 0.15, radius, height, [0, 3.8 + i * 1.9, 0], leafMat, { segs: 7 });
  }
  return g;
}

export function addPalmTree(
  parent: THREE.Object3D,
  ctx: MapContext,
  pos: V3,
  scale = 1,
  yaw = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.scale.setScalar(scale);
  g.rotation.y = yaw;
  parent.add(g);

  const trunkMat = ctx.solidMat('#8A6343', { roughness: 0.9, flatShading: true });
  const frondMat = ctx.solidMat('#49A34E', { roughness: 0.84, flatShading: true });

  let y = 0;
  let x = 0;
  for (let i = 0; i < 6; i++) {
    addCyl(g, 0.3 - i * 0.02, 0.36 - i * 0.02, 1.55, [x, y + 0.77, 0], trunkMat, {
      segs: 7,
      rot: [0, 0, -0.06 * i],
    });
    y += 1.48;
    x += 0.1 * i;
  }
  for (let i = 0; i < 7; i++) {
    const arm = new THREE.Group();
    arm.position.set(x, y, 0);
    arm.rotation.y = (i / 7) * Math.PI * 2;
    g.add(arm);
    addBox(arm, [0.95, 0.14, 3.0], [0, 0.1, 1.4], frondMat, { rot: [0.35, 0, 0] });
    addBox(arm, [0.68, 0.12, 1.7], [0, -0.62, 3.3], frondMat, { rot: [0.85, 0, 0] });
  }
  return g;
}

export function addBench(parent: THREE.Object3D, ctx: MapContext, pos: V3, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);

  const woodMat = ctx.texMat('bench-planks', ctx.tex.planks, { roughness: 0.82 });
  const ironMat = ctx.solidMat('#2C3340', { roughness: 0.55, metalness: 0.4 });
  for (const sx of [-1.6, 1.6]) {
    addBox(g, [0.24, 1.78, 1.1], [sx, 0.89, 0], ironMat);
    addBox(g, [0.22, 1.0, 0.18], [sx, 2.5, -0.55], ironMat);
  }
  addBox(g, [4.0, 0.22, 1.3], [0, 1.89, 0], woodMat);
  addBox(g, [4.0, 1.1, 0.18], [0, 2.75, -0.73], woodMat);
  return g;
}

export function addCafeTable(
  parent: THREE.Object3D,
  ctx: MapContext,
  pos: V3,
  umbrellaColor = '#E05A47',
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);

  const tableMat = ctx.solidMat('#F5EFE4', { roughness: 0.72 });
  const poleMat = ctx.solidMat('#334155', { roughness: 0.5, metalness: 0.4 });
  const chairMat = ctx.solidMat('#B77B4B', { roughness: 0.8 });
  const stripeMat = ctx.texMat(`umb:${umbrellaColor}`, ctx.tex.awningStripe(umbrellaColor, '#FFF8EE', 4), { roughness: 0.85 });

  addCyl(g, 0.65, 0.7, 0.14, [0, 0.07, 0], poleMat, { segs: 12 });
  addCyl(g, 0.16, 0.2, 2.46, [0, 1.37, 0], poleMat, { segs: 10 });
  addCyl(g, 1.7, 1.7, 0.16, [0, 2.68, 0], tableMat, { segs: 16 });
  addCyl(g, 0.08, 0.08, 4.2, [0, 4.86, 0], poleMat, { segs: 8 });
  addCyl(g, 0.12, 3.0, 1.35, [0, 7.45, 0], stripeMat, { segs: 10 });

  for (const sx of [-2.55, 2.55]) {
    addBox(g, [0.95, 1.84, 0.95], [sx, 0.92, 0], poleMat);
    addBox(g, [1.25, 0.16, 1.25], [sx, 1.92, 0], chairMat);
    addBox(g, [0.18, 1.45, 1.25], [sx + Math.sign(sx) * 0.54, 2.725, 0], chairMat);
  }
  return g;
}

export function addCar(parent: THREE.Object3D, ctx: MapContext, color: string, pos: V3, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);

  const bodyMat = ctx.solidMat(color, { roughness: 0.38, metalness: 0.15 });
  const cabinMat = ctx.solidMat('#E2E8F0', { roughness: 0.3 });
  const glassMat = ctx.solidMat('#334155', { roughness: 0.25, metalness: 0.2 });
  const wheelMat = ctx.solidMat('#181B22', { roughness: 0.88 });
  const lightMat = ctx.mat('car-headlight', () => {
    const m = new THREE.MeshStandardMaterial({ color: '#FFF7CC', emissive: '#FFE89E', emissiveIntensity: 0.55 });
    ctx.nightEmissives.push({ mat: m, kind: 'lamp' });
    return m;
  });

  addBox(g, [4.4, 1.35, 9.0], [0, 1.3, 0], bodyMat);
  addBox(g, [3.8, 1.52, 4.4], [0, 2.735, -0.3], cabinMat);
  addBox(g, [3.3, 0.92, 0.06], [0, 2.68, 1.93], glassMat);
  addBox(g, [3.3, 0.92, 0.06], [0, 2.68, -2.53], glassMat);
  addBox(g, [0.06, 0.92, 3.4], [-1.93, 2.68, -0.3], glassMat);
  addBox(g, [0.06, 0.92, 3.4], [1.93, 2.68, -0.3], glassMat);
  for (const sx of [-1.38, 1.38]) {
    addBox(g, [0.75, 0.36, 0.1], [sx, 1.4, 4.55], lightMat, { cast: false });
  }
  for (const [wx, wz] of [[-2.04, 2.65], [2.04, 2.65], [-2.04, -2.65], [2.04, -2.65]]) {
    addCyl(g, 0.72, 0.72, 0.42, [wx, 0.72, wz], wheelMat, { segs: 14, rot: [0, 0, Math.PI / 2] });
  }
  return g;
}

export function addSchoolBus(parent: THREE.Object3D, ctx: MapContext, pos: V3, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);

  const busYellow = ctx.solidMat('#F5B82E', { roughness: 0.45 });
  const trimBlack = ctx.solidMat('#1E293B', { roughness: 0.7 });
  const winMat = ctx.solidMat('#475569', { roughness: 0.28 });
  const wheelMat = ctx.solidMat('#181B22', { roughness: 0.88 });

  addBox(g, [4.6, 3.5, 13.0], [0, 2.55, 0], busYellow);
  addBox(g, [4.7, 0.28, 13.1], [0, 1.55, 0], trimBlack);
  addBox(g, [4.72, 1.1, 10.0], [0, 3.15, -0.6], winMat);
  addBox(g, [4.0, 1.1, 0.12], [0, 3.15, 6.56], winMat);
  for (const [wx, wz] of [[-2.22, 4.1], [2.22, 4.1], [-2.22, -4.0], [2.22, -4.0]]) {
    addCyl(g, 0.85, 0.85, 0.5, [wx, 0.85, wz], wheelMat, { segs: 14, rot: [0, 0, Math.PI / 2] });
  }
  return g;
}

export function addRowboat(parent: THREE.Object3D, ctx: MapContext, color: string, pos: V3, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);

  const hullMat = ctx.solidMat(color, { roughness: 0.72 });
  const woodMat = ctx.texMat('boat-wood', ctx.tex.planks, { roughness: 0.8 });
  addBox(g, [2.4, 0.7, 5.2], [0, 0.35, 0], hullMat);
  addBox(g, [1.8, 0.64, 1.4], [0, 0.32, 3.3], hullMat);
  addBox(g, [2.0, 0.14, 4.4], [0, 0.77, 0], woodMat);
  addBox(g, [2.1, 0.16, 0.65], [0, 0.92, -0.7], woodMat);
  addBox(g, [2.1, 0.16, 0.65], [0, 0.92, 0.9], woodMat);
  return g;
}

/** 5-stud tall, 4-stud shoulder-width Roblox R6 character used on stages for scale verification. */
export function addR6Character(parent: THREE.Object3D, ctx: MapContext, pos: V3, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.name = 'R6ScaleRef';
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  parent.add(g);

  const skinMat = ctx.solidMat('#F4C28C', { roughness: 0.65 });
  const shirtMat = ctx.solidMat('#2F6F8F', { roughness: 0.7 });
  const pantsMat = ctx.solidMat('#334155', { roughness: 0.78 });
  const shoeMat = ctx.solidMat('#1E293B', { roughness: 0.85 });
  const faceMat = ctx.solidMat('#181B22', { roughness: 0.5 });

  // Legs (total height 2.0, resting cleanly at y = 0)
  for (const lx of [-0.5, 0.5]) {
    addBox(g, [0.96, 0.36, 1.0], [lx, 0.18, 0], shoeMat);
    addBox(g, [0.96, 1.64, 1.0], [lx, 1.18, 0], pantsMat);
  }
  // Torso (y = 2.0 .. 4.0)
  addBox(g, [2.0, 2.0, 1.0], [0, 3.0, 0], shirtMat);
  // Left & Right Arms (total shoulder width = 4.0)
  for (const ax of [-1.5, 1.5]) {
    addBox(g, [0.96, 0.9, 1.0], [ax, 3.55, 0], shirtMat);
    addBox(g, [0.96, 1.1, 1.0], [ax, 2.55, 0], skinMat);
  }
  // Head (y = 4.0 .. 5.0, facing +Z)
  addBox(g, [1.15, 1.0, 1.15], [0, 4.5, 0], skinMat);
  addBox(g, [0.14, 0.2, 0.06], [-0.22, 4.62, 0.605], faceMat, { cast: false });
  addBox(g, [0.14, 0.2, 0.06], [0.22, 4.62, 0.605], faceMat, { cast: false });
  addBox(g, [0.36, 0.08, 0.06], [0, 4.35, 0.605], faceMat, { cast: false });
  return g;
}

export function disposeMap(root: THREE.Group, tex: TextureSet): void {
  const mats = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const list = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of list) mats.add(m);
  });
  for (const m of mats) m.dispose();
  tex.dispose();
}
