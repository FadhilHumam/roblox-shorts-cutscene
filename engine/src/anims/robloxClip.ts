import * as THREE from 'three';
import CLIPS_JSON from './robloxClips.json';

/**
 * Real Roblox Studio animations (Workspace.R6.AnimSaves, exported as KeyframeSequence poses) played on our R6 rig.
 * Each pose was stored as the joint's rotation/offset in its parent's space (torso / HumanoidRootPart), so it maps
 * straight onto our joint groups after flipping Roblox space (character faces -Z) to ours (faces +Z).
 * Anim ids: rb_<name>, e.g. rb_kaget, rb_birdbrain_dance. Loops repeat; one-shots play once from the anim start
 * and hold their last pose.
 */
type Row = [number, [number, number, number, number], string, [number, number, number]?];
interface Clip {
  source: string;
  loop: boolean;
  length: number;
  tracks: Record<string, Row[]>;
}
const CLIPS = CLIPS_JSON as unknown as Record<string, Clip>;

export const ROBLOX_ANIMS = Object.keys(CLIPS);
export const isRobloxAnim = (a: string) => a in CLIPS;

const easeFn = (style: string, dir: string): ((x: number) => number) => {
  const base: Record<string, (x: number) => number> = {
    Linear: (x) => x,
    Constant: () => 0,
    Cubic: (x) => x * x * x,
    CubicV2: (x) => x * x * x,
    Elastic: (x) => (x === 0 || x === 1 ? x : -Math.pow(2, 10 * x - 10) * Math.sin((x * 10 - 10.75) * ((2 * Math.PI) / 3))),
    Bounce: (x) => 1 - bounceOut(1 - x),
  };
  const fIn = base[style] ?? base.Linear;
  if (style === 'Constant' || style === 'Linear') return fIn;
  if (dir === 'Out') return (x) => 1 - fIn(1 - x);
  if (dir === 'InOut') return (x) => (x < 0.5 ? fIn(x * 2) / 2 : 1 - fIn((1 - x) * 2) / 2);
  return fIn;
};
function bounceOut(x: number) {
  const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
}

const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();

/** Joint delta (rotation + offset) at `time` seconds, already in our space (faces +Z). */
function sampleTrack(rows: Row[], time: number): { q: THREE.Quaternion; p: THREE.Vector3 } {
  let i = 0;
  while (i < rows.length - 1 && rows[i + 1][0] <= time) i++;
  const a = rows[i];
  const b = rows[Math.min(i + 1, rows.length - 1)];
  const span = b[0] - a[0];
  const [style, dir] = a[2].split(':');
  const k = span > 1e-6 && time > a[0] ? easeFn(style, dir)(Math.min(1, (time - a[0]) / span)) : 0;
  qa.set(a[1][0], a[1][1], a[1][2], a[1][3]);
  qb.set(b[1][0], b[1][1], b[1][2], b[1][3]);
  const q = qa.clone().slerp(qb, k);
  const pa = a[3] ?? [0, 0, 0];
  const pb = b[3] ?? [0, 0, 0];
  const p = new THREE.Vector3(pa[0] + (pb[0] - pa[0]) * k, pa[1] + (pb[1] - pa[1]) * k, pa[2] + (pb[2] - pa[2]) * k);
  // Roblox -> ours: rotate the whole frame 180 deg about Y (x and z flip)
  q.set(-q.x, q.y, -q.z, q.w);
  p.set(-p.x, p.y, -p.z);
  return { q, p };
}

const eul = new THREE.Euler();
const v = new THREE.Vector3();

/** Writes the clip pose into our Pose fields. animT = seconds since this anim started. */
export function applyRobloxClip(p: Record<string, number>, anim: string, t: number, animT: number) {
  const clip = CLIPS[anim];
  if (!clip) return;
  const L = Math.max(clip.length, 1e-3);
  const time = clip.loop ? (((animT ?? t) % L) + L) % L : Math.min(animT ?? t, L);
  const j = (name: string) => (clip.tracks[name] ? sampleTrack(clip.tracks[name], time) : null);

  const torso = j('Torso');
  if (torso) {
    eul.setFromQuaternion(torso.q, 'XYZ');
    p.torsoRotX = eul.x; p.torsoRotY = eul.y; p.torsoRotZ = eul.z;
    p.torsoOffsetX += torso.p.x; p.torsoOffsetY += torso.p.y; p.torsoOffsetZ += torso.p.z;
  }
  const head = j('Head');
  if (head) {
    eul.setFromQuaternion(head.q, 'XYZ');
    p.neckRotX = eul.x; p.neckRotY = eul.y; p.neckRotZ = eul.z;
  }
  // Roblox limbs pivot at the torso edge (shoulder x = +-1, hip x = +-1); ours pivot at the limb centre
  // (+-1.5 / +-0.5). Rotating about our pivot then shifting by d - R d equals rotating about Roblox's pivot.
  const limb = (track: string, prefix: 'rShoulder' | 'lShoulder' | 'rHip' | 'lHip', dx: number, order: 'YXZ' | 'XYZ') => {
    const s = j(track);
    if (!s) return;
    eul.setFromQuaternion(s.q, order);
    p[`${prefix}X`] = eul.x; p[`${prefix}Y`] = eul.y; p[`${prefix}Z`] = eul.z;
    v.set(dx, 0, 0).applyQuaternion(s.q);
    p[`${prefix}DX`] = dx - v.x + s.p.x; p[`${prefix}DY`] = -v.y + s.p.y; p[`${prefix}DZ`] = -v.z + s.p.z;
  };
  limb('Right Arm', 'rShoulder', 0.5, 'YXZ');
  limb('Left Arm', 'lShoulder', -0.5, 'YXZ');
  limb('Right Leg', 'rHip', -0.5, 'XYZ');
  limb('Left Leg', 'lHip', 0.5, 'XYZ');
}

/** Studs travelled per full cycle of a Studio walk/run clip, from its widest leg swing (both feet planted:
 *  one step = 2 * leg(2 studs) * sin(swing), one cycle = 2 steps). Cached per clip. */
const strideCache = new Map<string, number>();
export function clipStride(anim: string): number {
  const hit = strideCache.get(anim);
  if (hit) return hit;
  const rows = CLIPS[anim]?.tracks['Right Leg'] ?? [];
  let a = 0;
  for (const r of rows) a = Math.max(a, 2 * Math.acos(Math.min(1, Math.abs(r[1][3]))));
  a = Math.min(Math.max(a, 0.35), 1.05); // swing clamped 20..60 deg so odd clips still give a sane stride
  const stride = 4 * 2 * Math.sin(a);
  strideCache.set(anim, stride);
  return stride;
}

/** Locomotion uses the procedural upright R6 walk/sprint in R6Character.tsx so joints never detach or pitch 70 deg;
 *  use 'rb_walk' or 'rb_run' explicitly when a raw Studio clip is wanted. */
export const GAIT_CLIP: Record<string, string> = {};
export const clipLength = (anim: string) => CLIPS[anim]?.length ?? 1;
