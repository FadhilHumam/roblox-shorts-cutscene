// Maps blocky-shorts actions (src/blocky/poses.js) onto the R6 rig. Both rigs face +Z with the right arm on -X,
// arms pivot at the shoulder and hang down, so blocky joint angles carry over 1:1 (shoulders use 'YXZ' order).
import type { ExpressionId } from '../types/schema';
// @ts-expect-error plain JS module from the blocky-shorts engine
import { ACTIONS } from './poses.js';

export const BLOCKY_ACTIONS = [
  'clap', 'wave', 'point', 'cheer', 'jump', 'dance', 'bow', 'slam', 'facepalm', 'shrug', 'think', 'yawn', 'stretch',
  'tremble', 'shake', 'scared', 'cry', 'laugh', 'nod', 'headshake', 'look', 'talk', 'hold', 'show', 'fall', 'faint',
  'spin', 'panic', 'salute', 'flex', 'type', 'eat', 'sneak', 'kneel', 'hug', 'sleepstand', 'sneeze', 'inhale',
] as const;
export type BlockyAnimId = `b_${(typeof BLOCKY_ACTIONS)[number]}`;
export const isBlockyAnim = (a: string): a is BlockyAnimId => a.startsWith('b_');

type V3 = [number | null, number | null, number | null];
type Partial = { aL?: V3; aR?: V3; neck?: V3; up?: V3; body?: V3; lL?: number; lR?: number; hipY?: number; hipDY?: number; bodyY?: number; _face?: string | null };

const FACES: Record<string, ExpressionId> = {
  shock: 'shocked', asleep: 'sleeping', dead: 'sleeping', dizzy: 'panic', yawn: 'shocked', cringe: 'angry', strain: 'angry',
};

const action = (anim: BlockyAnimId, lt: number, u: number): Partial => {
  const f = ACTIONS[anim.slice(2)];
  return f ? (f(lt, Math.min(1, Math.max(0, u)), {}, {}) as Partial) : {};
};

/** Face an action asks for (yawn, sneeze, faint...), else undefined. */
export function blockyFace(anim: BlockyAnimId, lt: number, u: number): ExpressionId | undefined {
  const f = action(anim, lt, u)._face;
  return f ? FACES[f] : undefined;
}

/** Overlay a blocky action on an R6 pose (a mutable record of joint angles). lt: seconds into the action, u: 0..1. */
export function applyBlockyAction(p: Record<string, number>, anim: BlockyAnimId, lt: number, u: number) {
  const o = action(anim, lt, u);
  const set3 = (v: V3 | undefined, x: string, y: string, z: string) => {
    if (!v) return;
    if (v[0] != null) p[x] = v[0];
    if (v[1] != null) p[y] = v[1];
    if (v[2] != null) p[z] = v[2];
  };
  set3(o.aR, 'rShoulderX', 'rShoulderY', 'rShoulderZ');
  set3(o.aL, 'lShoulderX', 'lShoulderY', 'lShoulderZ');
  set3(o.neck, 'neckRotX', 'neckRotY', 'neckRotZ');
  set3(o.up, 'torsoRotX', 'torsoRotY', 'torsoRotZ');
  set3(o.body, 'bodyRotX', 'bodyRotY', 'bodyRotZ');
  if (o.lL != null) p.lHipX = o.lL;
  if (o.lR != null) p.rHipX = o.lR;
  if (o.hipY != null || o.hipDY != null) p.torsoOffsetY = 3.0 + ((o.hipY ?? 2) - 2) + (o.hipDY ?? 0);
  if (o.bodyY != null) p.bodyY = o.bodyY;
  // legs hang from the torso: cancel the upper-body lean on the hips so the feet stay planted
  if (o.up) {
    p.rHipX -= p.torsoRotX; p.lHipX -= p.torsoRotX;
    p.rHipZ -= p.torsoRotZ; p.lHipZ -= p.torsoRotZ;
  }
}
