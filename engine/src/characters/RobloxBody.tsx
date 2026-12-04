import React, { useMemo, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import * as THREE from 'three';
import { ExpressionId } from '../types/schema';

/**
 * Classic Roblox R6 skin: real Shirt / Pants templates + face decals pulled from Studio
 * (public/roblox/<assetId>.png, public/faces/<name>.png). Pose/skeleton stays the procedural R6 one.
 */
export interface RobloxSkin {
  /** Body colour (BodyColors). */
  skin?: string;
  /** Shirt template png under public/, e.g. "roblox/16894421735.png". */
  shirt?: string;
  /** Pants template png under public/. */
  pants?: string;
  /** Default face decal (used for 'smile' unless overridden). */
  face?: string;
  /** Per-expression face decals; falls back to DEFAULT_FACES, then `face`. */
  faces?: Partial<Record<ExpressionId, string>>;
  /** Whole-character Studio export public/models/<model>.obj: real hair, accessories and clothing meshes. */
  model?: string;
  /** Real Studio face parts animated (StudioFace.tsx): blink, eye darts, lids/brows + Studio mouth decals. */
  faceRig?: boolean;
  /** Hide the export's Handle* head meshes (hair tucked under a cap); procedural `accessories` are drawn instead. */
  hideHair?: boolean;
  /** Costume shells over the Studio body: hoodie colour (torso + sleeves + hood) and trousers colour (legs). */
  hoodie?: string;
  trousers?: string;
  /** Island outfit shells: floral short-sleeve shirt colour, flower lei, hibiscus behind the ear (colour). */
  aloha?: string;
  lei?: boolean;
  hairFlower?: string;
  /** Fantasy outfit shells: cloak colour (+ hood up), guard tabard colour, merchant apron colour, kettle helmet. */
  cloak?: string;
  hood?: string;
  tabard?: string;
  apron?: string;
  helmet?: boolean;
}

export const DEFAULT_FACES: Record<ExpressionId, string> = {
  smile: 'faces/happy.png',
  laugh: 'faces/happy.png',
  shocked: 'faces/stunned.png',
  panic: 'faces/panicked.png',
  angry: 'faces/annoyed.png',
  cool: 'faces/smug.png',
  deadpan: 'faces/chill.png',
  sleeping: 'faces/exhausted.png',
} as Record<ExpressionId, string>;

export const faceFor = (s: RobloxSkin, e: ExpressionId) =>
  s.faces?.[e] ?? (e === 'smile' && s.face ? s.face : DEFAULT_FACES[e] ?? s.face ?? DEFAULT_FACES.smile);

// ---- texture cache with delayRender so stills never render before the png is in ----
const cache = new Map<string, THREE.Texture>();
const pending = new Map<string, Promise<THREE.Texture>>();

function load(path: string): Promise<THREE.Texture> {
  if (!pending.has(path)) {
    pending.set(
      path,
      new THREE.TextureLoader().loadAsync(staticFile(path)).then((t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.magFilter = THREE.NearestFilter; // keep the crisp pixel look of classic clothing
        cache.set(path, t);
        return t;
      })
    );
  }
  return pending.get(path)!;
}

export function useRobloxTexture(path?: string): THREE.Texture | null {
  const [, bump] = useState(0);
  if (path && !cache.has(path)) {
    const h = delayRender(`roblox texture ${path}`);
    load(path)
      .then(() => bump((n) => n + 1))
      .catch((err) => console.error('missing roblox texture', path, err))
      .finally(() => continueRender(h));
  }
  return path ? cache.get(path) ?? null : null;
}

// ---- classic 585x559 clothing template layout: [x, y, w, h] in px ----
type Rect = [number, number, number, number];
const W = 585;
const H = 559;
// BoxGeometry face order: +x, -x, +y, -y, +z (front), -z (back). The character's right side is -x.
export const TORSO: Rect[] = [
  [361, 74, 64, 128], [165, 74, 64, 128], [231, 8, 128, 64], [231, 204, 128, 64], [231, 74, 128, 128], [427, 74, 128, 128],
];
export const RIGHT_LIMB: Rect[] = [
  [19, 355, 64, 128], [151, 355, 64, 128], [217, 289, 64, 64], [217, 485, 64, 64], [217, 355, 64, 128], [85, 355, 64, 128],
];
export const LEFT_LIMB: Rect[] = [
  [374, 355, 64, 128], [506, 355, 64, 128], [308, 289, 64, 64], [308, 485, 64, 64], [308, 355, 64, 128], [440, 355, 64, 128],
];

function faceMaterials(tex: THREE.Texture, rects: Rect[]) {
  return rects.map(([x, y, w, h]) => {
    const t = tex.clone();
    t.repeat.set(w / W, h / H);
    t.offset.set(x / W, 1 - (y + h) / H);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.05, roughness: 0.55 });
  });
}

/** One R6 body part: skin box + pants layer + shirt layer, each mapped from its template. */
export const TemplatePart: React.FC<{
  size: [number, number, number];
  position?: [number, number, number];
  skin: string;
  rects: Rect[];
  pants?: THREE.Texture | null;
  shirt?: THREE.Texture | null;
}> = ({ size, position = [0, 0, 0], skin, rects, pants, shirt }) => {
  const pm = useMemo(() => (pants ? faceMaterials(pants, rects) : null), [pants, rects]);
  const sm = useMemo(() => (shirt ? faceMaterials(shirt, rects) : null), [shirt, rects]);
  const [x, y, z] = size;
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={skin} roughness={0.5} />
      </mesh>
      {pm && (
        <mesh material={pm}>
          <boxGeometry args={[x + 0.01, y + 0.01, z + 0.01]} />
        </mesh>
      )}
      {sm && (
        <mesh material={sm}>
          <boxGeometry args={[x + 0.02, y + 0.02, z + 0.02]} />
        </mesh>
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Full Studio character export (public/models/<id>.obj, "Export Selection" of the whole Model).
// Groups come out unnamed (Mc1..Mc6, Handle1..), so each group is assigned to a rig joint from its
// bounding box: head (top), arms (|dx| > 1 above the hip), legs (below the hip), torso (rest);
// accessories (Handle*) follow the head when they sit at head height, else the torso.
// Works for R6 and R15 exports (R15 sub-parts just merge into the 6 R6 joints).
// ---------------------------------------------------------------------------
export type RigPart = 'head' | 'torso' | 'rArm' | 'lArm' | 'rLeg' | 'lLeg';
export interface StudioRig {
  parts: Record<RigPart, THREE.Group>;
  /** true when the export has its own sculpted head/face (keep it, hide the procedural head + decals) */
  customHead: boolean;
}

/** Joint pivots of R6Character, relative to the torso centre (head = neck group). */
const PIVOT: Record<RigPart, [number, number, number]> = {
  torso: [0, 0, 0],
  head: [0, 1, 0],
  rArm: [-1.5, 0.5, 0],
  lArm: [1.5, 0.5, 0],
  rLeg: [-0.5, -1, 0],
  lLeg: [0.5, -1, 0],
};

const HAIR_FIT = 1.07;
const HAIR_LIFT = 0.06;
/** Per-model hair fit: murid_teman's hair still clipped the head top; mc keeps its original (unscaled) hair. */
const HAIR_BY_MODEL: Record<string, { fit: number; lift: number }> = {
  murid_teman: { fit: HAIR_FIT, lift: 0.16 },
  mc: { fit: 1, lift: 0 },
};

/** Animated role of a Studio face part (export group names are Lbrow1, Rtopeyelid1, Blackeye2, Outlinel1...). */
function faceRole(n: string): string | null {
  if (/brow/i.test(n)) return 'brow';
  if (/topeye/i.test(n)) return 'top';
  if (/downeye/i.test(n)) return 'down';
  if (/blackeye|shading|outline/i.test(n)) return 'iris';
  return null;
}

export function buildRig(src: THREE.Group, name = ''): StudioRig {
  const meshes: THREE.Mesh[] = [];
  src.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
  // girls' Studio head with Motor6D face parts (WhiteEye, Top/Down EyeLid + lashes, pupils, brows): keep the real
  // head + parts and animate them (StudioFace.tsx); the hair then fits the real head as exported
  const faceRig = meshes.some((m) => /^whiteeye/i.test(m.name));
  const { fit, lift } = faceRig ? { fit: 1, lift: 0 } : HAIR_BY_MODEL[name] ?? { fit: HAIR_FIT, lift: HAIR_LIFT };
  const boxOf = (m: THREE.Mesh) => {
    m.geometry.computeBoundingBox();
    return m.geometry.boundingBox!.clone();
  };
  const body = meshes.filter((m) => !/^handle/i.test(m.name));
  // the head is the highest body group that is roughly head-sized
  const head = body
    .filter((m) => {
      const s = boxOf(m).getSize(new THREE.Vector3());
      return s.x > 0.9 && s.x < 1.6 && s.y > 0.9 && s.y < 1.6;
    })
    .sort((a, b) => boxOf(b).max.y - boxOf(a).max.y)[0];
  const hb = boxOf(head);
  const hc = hb.getCenter(new THREE.Vector3());
  // R6 torso is 2 tall below the 1.2 head with a 0.1 neck gap; R15 matches within a few hundredths
  const neckY = hb.min.y + 0.1;
  const T = new THREE.Vector3(hc.x, neckY - 1, hc.z); // torso centre
  const hipY = T.y - 1;
  // Sculpted 'dynamic' heads export with holes around the eyelids, so every head mesh is replaced by the
  // procedural R6 head + expression decals; only Handle* accessories (hair, hats) stay on the head.
  const standardHead = true;

  const parts = Object.fromEntries(
    (Object.keys(PIVOT) as RigPart[]).map((k) => [k, new THREE.Group()])
  ) as Record<RigPart, THREE.Group>;
  for (const m of meshes) {
    const b = boxOf(m);
    const c = b.getCenter(new THREE.Vector3());
    const dx = c.x - T.x;
    let k: RigPart;
    if (/^handle/i.test(m.name)) k = c.y > hb.min.y - 0.3 ? 'head' : 'torso';
    else if (m === head || c.y > neckY) k = 'head';
    else if (c.y < hipY) k = dx < 0 ? 'rLeg' : 'lLeg';
    else if (Math.abs(dx) > 1.05) k = dx < 0 ? 'rArm' : 'lArm';
    else k = 'torso';
    if (k === 'head' && !/^handle/i.test(m.name) && !faceRig) continue; // head + face features -> procedural head
    const g = m.geometry.clone();
    // head pieces are placed around the Roblox head centre so they sit on the procedural head's centre
    if (k === 'head') {
      g.translate(-hc.x, -hc.y, -hc.z);
      // the procedural R6 head is ~3% wider than Roblox's, so hair/hats would clip into it: grow and lift them a bit
      g.scale(fit, fit, fit);
      g.translate(0, lift, 0);
    }
    else {
      const p = PIVOT[k];
      g.translate(-T.x - p[0], -T.y - p[1], -T.z - p[2]);
    }
    const copy = new THREE.Mesh(g, m.material);
    copy.castShadow = true;
    copy.receiveShadow = true;
    if (faceRig && /bottomshading/i.test(m.name)) {
      // Neon iris part: glows bright in Studio, flat dark without emissive here
      const mat = (m.material as THREE.MeshPhongMaterial).clone();
      mat.emissive = mat.color.clone();
      mat.emissiveIntensity = 3.5;
      copy.material = mat;
    }
    // the head's Mouth decal exports as a textured plate in front of the head: StudioFace swaps its texture
    if (faceRig && k === 'head' && m !== head && !/^handle/i.test(m.name) && !faceRole(m.name) && !/whiteeye/i.test(m.name))
      copy.userData = { mouth: true };
    if (k === 'head' && /^handle/i.test(m.name)) copy.userData = { ...copy.userData, handle: true };
    // skirt / coat tails: torso-group meshes that hang below the hip (hidden under costume trousers)
    if (k === 'torso' && b.min.y < hipY - 0.15) copy.userData = { ...copy.userData, lowTorso: true };
    const role = faceRig && k === 'head' ? faceRole(m.name) : null;
    if (role) {
      // each face part sits in its own group at its centre, so StudioFace can move / turn it
      const c = (g.computeBoundingBox(), g.boundingBox!.getCenter(new THREE.Vector3()));
      g.translate(-c.x, -c.y, -c.z);
      const grp = new THREE.Group();
      grp.position.copy(c);
      grp.userData = { face: role, side: c.x > 0 ? 'l' : 'r', base: [c.x, c.y, c.z] };
      grp.add(copy);
      parts[k].add(grp);
    } else parts[k].add(copy);
  }
  return { parts, customHead: faceRig || !standardHead };
}

const rigCache = new Map<string, StudioRig>();
const rigPending = new Map<string, Promise<void>>();

/** Loads public/models/<name>.obj once and splits it into rig parts; null while loading. */
export function useStudioRig(name?: string, load?: (n: string) => Promise<THREE.Group>): StudioRig | null {
  const [, bump] = useState(0);
  if (name && load && !rigCache.has(name)) {
    if (!rigPending.has(name))
      rigPending.set(name, load(name).then((g) => void rigCache.set(name, buildRig(g, name))));
    const h = delayRender(`studio rig ${name}`, { timeoutInMilliseconds: 120000 });
    rigPending
      .get(name)!
      .then(() => bump((n) => n + 1))
      .catch((e) => console.error('studio rig failed', name, e))
      .finally(() => continueRender(h));
  }
  return name ? rigCache.get(name) ?? null : null;
}
