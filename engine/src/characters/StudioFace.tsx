import * as THREE from 'three';
import { ExpressionId } from '../types/schema';

/**
 * Animates the girls' real Studio face (Head: WhiteEye, Upper/Lower EyeLid + lashes, L/R EyePupil, L/R Brow, all on
 * Motor6Ds in Studio). buildRig keeps those parts in groups tagged userData.face = top | down | iris | brow; here they
 * move per frame: blink, eye darts, lids and brows per expression. The head's Mouth decal (exported as a textured
 * plate, userData.mouth) gets the Studio mouth decal of the expression (public/mouths/<name>.png, UntukUpload.Mouth).
 */

export const MOUTH_FOR: Record<ExpressionId, string> = {
  smile: 'softsmile',
  sad: 'unsure',
  cry: 'cemberut',
  laugh: 'grin',
  shocked: 'gasp',
  panic: 'yell',
  angry: 'cemberut', // sulky pout (UntukUpload.Mouth.Cemberut); grimace stays in public/mouths
  cool: 'catsmile',
  deadpan: 'unsure',
  sleeping: 'softsmile',
};

interface Shape {
  close: number; // top lid down, 0 open .. 1 shut
  happy: number; // lower lid up (smiling eyes)
  brow: number; // brow lift, studs
  tilt: number; // brow inner end, radians: + worried (up), - angry (down)
}

const SHAPES: Record<ExpressionId, Shape> = {
  smile: { close: 0, happy: 0.3, brow: 0, tilt: 0 },
  sad: { close: 0.18, happy: 0, brow: 0.032, tilt: 0.28 },
  cry: { close: 0.36, happy: 0, brow: 0.042, tilt: 0.36 },
  laugh: { close: 0.75, happy: 1, brow: 0.02, tilt: 0.05 },
  shocked: { close: -0.25, happy: 0, brow: 0.06, tilt: 0.1 },
  panic: { close: -0.15, happy: 0, brow: 0.045, tilt: 0.3 },
  angry: { close: 0.35, happy: 0.2, brow: -0.03, tilt: -0.35 },
  cool: { close: 0.45, happy: 0.1, brow: -0.01, tilt: -0.08 },
  deadpan: { close: 0.5, happy: 0, brow: 0, tilt: 0 },
  sleeping: { close: 1, happy: 0, brow: -0.015, tilt: 0 },
};

const LID_TRAVEL = 0.16;

export const mouthPath = (e: ExpressionId) => `mouths/${MOUTH_FOR[e] ?? 'softsmile'}.png`; // studs the top lid drops to shut the eye

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Lid closure 0..1 at story frame f: a 6-frame blink every 2.6-4.6 s, offset per actor. */
export function blinkAt(f: number, seed: number) {
  let t = seed % 97;
  for (let i = 0; t <= f; i++) {
    const d = f - t;
    if (d < 6) return [0.5, 1, 1, 0.7, 0.35, 0.1][d];
    t += 78 + Math.floor(rnd(seed + i) * 60);
  }
  return 0;
}

/** Eye dart target (-1..1), held 1.5 s, often back to centre. */
function lookAt(f: number, seed: number): [number, number] {
  const k = Math.floor((f + (seed % 40)) / 45);
  const x = rnd(seed + k * 3.1) < 0.45 ? 0 : (rnd(seed + k) - 0.5) * 2;
  return [x, (rnd(seed + k * 7.3) - 0.5) * 0.8];
}

/** Poses the face parts under `head` for story frame f. */
export function animateStudioFace(
  head: THREE.Object3D,
  expression: ExpressionId,
  f: number,
  seedKey: string,
  mouth: THREE.Texture | null,
  gaze?: [number, number]
) {
  const seed = hash(seedKey);
  const s = SHAPES[expression] ?? SHAPES.smile;
  const blink = s.close >= 1 ? 0 : blinkAt(Math.floor(f), seed);
  const close = THREE.MathUtils.clamp(s.close + (1 - s.close) * blink, -0.3, 1);
  // a target (another actor) holds the eyes on it with a tiny flicker; no target = idle darts
  const dart = lookAt(Math.floor(f), seed);
  const [lx, ly] = gaze ? [gaze[0] + dart[0] * 0.08, gaze[1] + dart[1] * 0.08] : dart;
  head.traverse((o) => {
    const u = o.userData;
    if (u?.mouth && mouth) {
      const m = o as THREE.Mesh;
      // own material per actor (the clone shares it), then the expression's decal
      if (!u.ownMat) {
        m.material = (m.material as THREE.Material).clone();
        u.ownMat = true;
      }
      const mat = m.material as THREE.MeshPhongMaterial;
      if (mat.map !== mouth) {
        if (mouth.magFilter !== THREE.LinearFilter) {
          mouth.magFilter = THREE.LinearFilter; // ink-drawn decal: smooth, not the pixel look of clothing
          mouth.needsUpdate = true;
        }
        mat.map = mouth;
        mat.alphaMap = null;
        mat.transparent = true;
        mat.needsUpdate = true;
      }
    }
    if (!u?.face) return;
    const [bx, by, bz] = u.base as number[];
    let dx = 0;
    let dy = 0;
    let rz = 0;
    if (u.face === 'top') dy = -close * LID_TRAVEL;
    else if (u.face === 'down') dy = s.happy * 0.05 * (1 - blink);
    else if (u.face === 'iris') {
      dx = lx * 0.026;
      dy = ly * 0.016;
    } else if (u.face === 'brow') {
      dy = s.brow - Math.max(0, close) * 0.02;
      // inner end is toward the nose: left brow (+x) turns +z to drop its inner end
      rz = (u.side === 'l' ? -1 : 1) * s.tilt;
    }
    // the iris rides a hair in front of the curved WhiteEye so its bulge never pokes through when the eyes turn
    o.position.set(bx + dx, by + dy, bz + (u.face === 'iris' ? 0.01 : 0));
    o.rotation.z = rz;
  });
}
