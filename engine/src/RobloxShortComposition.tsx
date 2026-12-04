import { useStoryFrame } from './storyTime';
import React from 'react';
import * as THREE from 'three';
import { AbsoluteFill, Audio, interpolate, staticFile, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { CharacterId, CharacterKeyframe, CameraShot, CloudSpec, LocationId, MirrorSpec, RobloxShortStory, StagePropSpec } from './types/schema';
import { R6Character } from './components/R6Character';
import { EnvironmentSwitch } from './environments/Environments';
import { CloudProp, WorldProp } from './environments/town/props';
import { Box, Panel, textTex } from './environments/kit';
import { ShortsHUD } from './components/ShortsHUD';
import { ScreenVfx, VfxLayer } from './components/Vfx';
import { PostFX, CAM_TARGET } from './components/PostFX';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { CURRENT_STORY } from './story/currentStory';
import { CameraRigs, EditorCam, EditorGizmo, EditorHooks, SceneGrab } from './editor/EditorBits';
import { CharacterLookInput, lookForActor } from './characters/look';
import { LOCATION_INFO } from './environments/locations';
import { SkyDome } from './environments/v3/TownMapV3';
import { BlockyOverlays } from './blocky/BlockyOverlays';
import { BlockyWorld, BlockySetName, blockyFogColor, isBlockyLocation } from './blocky/BlockyWorld';

const ANIM_BLEND_FRAMES = 6;
const smooth = (x: number) => x * x * (3 - 2 * x);
const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
/** Cartoon gesture timing: a pose lands fast with a small overshoot, then settles (easeOutBack). */
const easeOutBack = (x: number) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
/** Frames a pose change takes: it lands ON its keyframe (the word), not spread over the whole gap. */
const POSE_SNAP = 7;
const lerpAngle = (a: number, b: number, k: number) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};

type ActorState = CharacterKeyframe & { prevAnim?: CharacterKeyframe['anim']; blend: number; gaitDistance?: number; animTime?: number; animU?: number };

/** Seconds into the current anim run (consecutive keys with the same anim) and its 0..1 progress up to the next anim. */
function animClock(keyframes: CharacterKeyframe[], i: number, frame: number) {
  const anim = keyframes[i].anim;
  let s = i;
  while (s > 0 && keyframes[s - 1].anim === anim) s--;
  let e = i + 1;
  while (e < keyframes.length && keyframes[e].anim === anim) e++;
  const start = keyframes[s].frame;
  const end = e < keyframes.length ? keyframes[e].frame : Math.max(start + 30, keyframes[keyframes.length - 1].frame);
  return { animTime: Math.max(0, frame - start) / 30, animU: Math.min(1, Math.max(0, (frame - start) / Math.max(1, end - start))) };
}

/** Keyframe sampler: eased moves (linear for walk/sprint so feet keep pace), quick eased turns, anim cross-fade. */
function evaluateCharacterKeyframes(keyframes: CharacterKeyframe[], frame: number): ActorState {
  let i = 0;
  while (i < keyframes.length - 1 && frame >= keyframes[i + 1].frame) i++;
  const k0 = keyframes[i];
  const prev = i > 0 ? keyframes[i - 1] : undefined;
  const blend = prev && prev.anim !== k0.anim ? Math.min(1, (frame - k0.frame) / ANIM_BLEND_FRAMES) : 1;
  const base = { prevAnim: prev?.anim, blend, ...animClock(keyframes, i, frame) };
  const k1 = keyframes[i + 1];
  const gait = k0.anim === 'walk' || k0.anim === 'sprint';
  const dist = k1 ? Math.hypot(k1.position[0] - k0.position[0], k1.position[2] - k0.position[2]) : 0;
  // no walking on the spot: a walk/sprint key that doesn't move the actor plays idle instead
  if (gait && dist < 0.3) {
    const still = { ...k0, anim: 'idle' as const, prevAnim: prev?.anim === 'idle' ? undefined : prev?.anim, blend };
    if (!k1 || frame <= k0.frame) return { ...still, frame };
  }
  if (!k1 || frame <= k0.frame || k1.frame - k0.frame <= 1) return { ...k0, ...base, frame };

  const span = Math.max(1, k1.frame - k0.frame);
  const t = Math.min(1, (frame - k0.frame) / span);
  // ...and a move of > 2 studs/s keyed as idle walks, so nobody glides
  const moving = (dist / span) * 30 > 2;
  const anim = gait && dist < 0.3 ? ('idle' as const) : !gait && k0.anim === 'idle' && moving ? ('walk' as const) : k0.anim;
  const mt = anim === 'walk' || anim === 'sprint' || anim === 'carry_walk' ? t : easeInOutCubic(t);
  // hold k0.rotationY along the segment, then turn into k1.rotationY over the last ~10 frames before k1.frame
  const turnSpan = Math.min(span, 10);
  const rt = smooth(Math.min(1, Math.max(0, (frame - (k1.frame - turnSpan)) / turnSpan)));
  const L = THREE.MathUtils.lerp;
  return {
    ...k0,
    ...base,
    frame,
    anim,
    gaitDistance:
      anim === 'walk' || anim === 'sprint'
        ? dist * mt
        : anim === 'carry_walk'
        ? dist >= 0.3 ? dist * mt : 0
        : undefined,
    position: [L(k0.position[0], k1.position[0], mt), L(k0.position[1], k1.position[1], mt), L(k0.position[2], k1.position[2], mt)],
    rotationY: lerpAngle(k0.rotationY, k1.rotationY, rt),
    rotationX: L(k0.rotationX ?? 0, k1.rotationX ?? 0, mt),
    rotationZ: L(k0.rotationZ ?? 0, k1.rotationZ ?? 0, mt),
    scale: k0.scale !== undefined || k1.scale !== undefined ? L(k0.scale ?? 1, k1.scale ?? 1, easeInOutCubic(t)) : undefined,
    propScale: L(k0.propScale ?? 1, k1.propScale ?? 1, easeInOutCubic(t)),
    // hold the current pose, then snap into the next one over the last POSE_SNAP frames before its key
    pose: mixPoseMaps(k0.pose, k1.pose, easeOutBack(Math.min(1, Math.max(0, (frame - (k1.frame - Math.min(span, POSE_SNAP))) / Math.min(span, POSE_SNAP))))),
  };
}

/** Hand-made pose offsets (degrees) eased from one keyframe to the next; a joint missing on one side counts as 0. */
function mixPoseMaps(a?: Record<string, number>, b?: Record<string, number>, k = 0) {
  if (!a && !b) return undefined;
  const out: Record<string, number> = {};
  for (const key of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    out[key] = THREE.MathUtils.lerp(a?.[key] ?? 0, b?.[key] ?? 0, k);
  }
  return out;
}

/** Body points in an actor's own space (feet at 0, facing +Z, R6 at scale 1). 'r' = the actor's right (-X). */
const BODY_POINT: Record<string, (side: 1 | -1) => [number, number, number]> = {
  hand: (s) => [1.5 * s, 1.55, 0.15],
  wrist: (s) => [1.5 * s, 1.9, 0.1],
  arm: (s) => [1.5 * s, 2.6, 0],
  shoulder: (s) => [1.3 * s, 3.4, 0],
  torso: () => [0, 3.0, 0.45],
  back: () => [0, 3.1, -0.5],
  head: () => [0, 4.6, 0.3],
};

type AimMap = { r?: [number, number, number]; l?: [number, number, number] };

/** Resolve `reach` keys into arm aim points (in the reaching actor's own space), from the other actors' states. */
function resolveReach(states: Record<string, ActorState>, scales: Record<string, number>): Record<string, AimMap> {
  const out: Record<string, AimMap> = {};
  for (const [id, st] of Object.entries(states)) {
    const list = st.reach ? (Array.isArray(st.reach) ? st.reach : [st.reach]) : [];
    for (const r of list) {
      const me = new THREE.Vector3(...st.position);
      const sc = scales[id] ?? 1;
      const toLocal = (ox: number, oy: number, oz: number, from: ActorState, s: number) => {
        const v = new THREE.Vector3(ox * s, oy * s, oz * s).applyAxisAngle(new THREE.Vector3(0, 1, 0), from.rotationY);
        return v.add(new THREE.Vector3(...from.position));
      };
      const myRight = toLocal(-1.5, 3.4, 0, st, sc);
      const myLeft = toLocal(1.5, 3.4, 0, st, sc);
      let world: THREE.Vector3;
      let chosenHand: 'r' | 'l' | 'both' = r.hand ?? 'r';
      if (r.point) {
        world = new THREE.Vector3(...r.point);
        if (r.hand !== 'both') {
          const dR = myRight.distanceTo(world);
          const dL = myLeft.distanceTo(world);
          chosenHand = dR + 0.35 < dL ? 'r' : dL + 0.35 < dR ? 'l' : (r.hand ?? (dR <= dL ? 'r' : 'l'));
        }
      } else {
        const other = r.actor ? states[r.actor] : undefined;
        if (!other || !r.actor) continue;
        const otherSc = scales[r.actor] ?? 1;
        const otherPos = new THREE.Vector3(other.position[0], st.position[1] + 3.4 * sc, other.position[2]);
        const dR = myRight.distanceTo(otherPos);
        const dL = myLeft.distanceTo(otherPos);
        if (r.hand !== 'both') {
          chosenHand = dR + 0.35 < dL ? 'r' : dL + 0.35 < dR ? 'l' : (r.hand ?? (dR <= dL ? 'r' : 'l'));
        }
        // default side: their side nearest to us
        const theirRight = toLocal(-1.5, 3, 0, other, otherSc);
        const theirLeft = toLocal(1.5, 3, 0, other, otherSc);
        const side: 1 | -1 = r.side ? (r.side === 'r' ? -1 : 1) : theirRight.distanceTo(me) < theirLeft.distanceTo(me) ? -1 : 1;
        const [px, py, pz] = BODY_POINT[r.to ?? 'wrist'](side);
        world = toLocal(px, py, pz, other, otherSc);
        // both reach for each other (tug, handshake, holding hands): meet at one grip point between their inner hands
        // at natural waist/forearm height (~2.25 studs) so the arms angle gently down toward each other
        const back = other.reach ? (Array.isArray(other.reach) ? other.reach : [other.reach]).find((x) => x.actor === id) : undefined;
        if (back) {
          const mine = toLocal(chosenHand === 'l' ? 1.5 : -1.5, 2.25, 0.22, st, sc);
          const theirs = toLocal(side * 1.5, 2.25, 0.22, other, otherSc);
          world = mine.add(theirs).multiplyScalar(0.5);
        }
      }
      // into our own space (undo our position, yaw and scale)
      const local = world.sub(me).applyAxisAngle(new THREE.Vector3(0, 1, 0), -st.rotationY).divideScalar(sc);
      if (chosenHand === 'r' && local.x > -1.72 && !r.point) local.x = -1.72;
      if (chosenHand === 'l' && local.x < 1.72 && !r.point) local.x = 1.72;
      const p: [number, number, number] = [local.x, local.y, local.z];
      const hands = chosenHand === 'both' ? ['r', 'l'] : [chosenHand];
      out[id] = out[id] ?? {};
      for (const h of hands) {
        // with both hands on one point, spread them a little so they sit side by side
        const spread = chosenHand === 'both' ? (h === 'r' ? -0.35 : 0.35) : 0;
        (out[id] as AimMap)[h as 'r' | 'l'] = [p[0] + spread, p[1], p[2]];
      }
    }
  }
  return out;
}

/** Eye target per actor as [-1..1 right/left, -1..1 down/up] in the actor's own view: the `look` actor, else the
 *  actor most in front (within ~70 deg). shortcut: ignores neck pose turns, add them if eyes miss on big head turns. */
function resolveGaze(states: Record<string, ActorState>, scales: Record<string, number>): Record<string, [number, number]> {
  const out: Record<string, [number, number]> = {};
  const Y = new THREE.Vector3(0, 1, 0);
  for (const [id, st] of Object.entries(states)) {
    if (st.look === 'none') continue;
    const me = new THREE.Vector3(...st.position);
    const local = (o: string) =>
      new THREE.Vector3(...states[o].position)
        .setY(states[o].position[1] + 4.6 * (scales[o] ?? 1) - 4.6 * (scales[id] ?? 1))
        .sub(me)
        .applyAxisAngle(Y, -st.rotationY);
    let target = st.look && states[st.look] ? st.look : undefined;
    if (!target) {
      let best = Math.cos((70 * Math.PI) / 180);
      for (const o of Object.keys(states)) {
        if (o === id) continue;
        const v = local(o);
        const c = v.z / Math.max(0.01, Math.hypot(v.x, v.z));
        if (c > best) [best, target] = [c, o];
      }
    }
    if (!target) continue;
    const v = local(target);
    const flat = Math.hypot(v.x, v.z);
    out[id] = [
      THREE.MathUtils.clamp(Math.atan2(v.x, v.z) / 0.8, -1, 1),
      THREE.MathUtils.clamp(Math.atan2(v.y, flat) / 0.6, -1, 1),
    ];
  }
  return out;
}

/** Depth of field per shot: the shot's own `dof`, else a soft background on close shots (picture < 5.5 studs tall at
 *  the target, like the reference's close-ups), else the story LOOK. */
function shotDof(shots: CameraShot[], frame: number, base: number) {
  let s = shots[shots.length - 1];
  for (let i = shots.length - 1; i >= 0; i--) {
    if (frame >= shots[i].startFrame) {
      s = shots[i];
      break;
    }
  }
  if (!s) return base;
  if (s.dof !== undefined) return s.dof;
  const m = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const d = (m(s.fromPos, s.fromTarget) + m(s.toPos, s.toTarget)) / 2;
  const h = 2 * d * Math.tan(((s.fov ?? 50) * Math.PI) / 360);
  return h < 5.5 ? Math.max(base, 2.2) : base;
}

const EASES: Record<NonNullable<CameraShot['ease']>, (x: number) => number> = {
  linear: (x) => x,
  gentle: (x) => 0.45 * x + 0.55 * smooth(x),
  inOut: easeInOutCubic,
  in: (x) => x * x * x,
  out: (x) => 1 - Math.pow(1 - x, 3),
  // hard snap: 85 % of the move in the first third (on the key word), then a slow creep
  snap: (x) => (x < 1 / 3 ? 0.85 * (1 - Math.pow(1 - 3 * x, 3)) : 0.85 + 0.15 * ((x - 1 / 3) / (2 / 3))),
};

/** Layered incommensurate sines: deterministic "camera operator" drift. */
const drift = (f: number, seed: number) =>
  Math.sin(f * 0.031 + seed) * 0.6 + Math.sin(f * 0.077 + seed * 2.3) * 0.3 + Math.sin(f * 0.191 + seed * 4.1) * 0.1;

/** Pose of one shot at a frame: eased from/to, orbit, a minimum creep (every hold drifts in, the "pushK" of the
 *  cartoon pipeline), handheld drift and a decaying impact shake. */
function shotPose(s: CameraShot, frame: number) {
  const L = THREE.MathUtils.lerp;
  const raw = interpolate(frame, [s.startFrame, Math.max(s.startFrame + 1, s.endFrame)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const progress = EASES[s.ease ?? 'gentle'](raw);
  const local = frame - s.startFrame;
  const target = new THREE.Vector3(...s.fromTarget).lerp(new THREE.Vector3(...s.toTarget), progress);
  const pos = new THREE.Vector3(...s.fromPos).lerp(new THREE.Vector3(...s.toPos), progress);
  if (s.orbit) {
    const ang = THREE.MathUtils.degToRad(s.orbit) * (progress - 0.5);
    pos.sub(target).applyAxisAngle(new THREE.Vector3(0, 1, 0), ang).add(target);
  }
  // creep: a shot that barely moves still pushes in ~3 % over its length, so no frame is ever dead still
  const moved = new THREE.Vector3(...s.fromPos).distanceTo(new THREE.Vector3(...s.toPos));
  const creep = s.creep ?? (moved < 0.15 ? 0.03 : 0);
  if (creep) pos.lerp(target, creep * raw);
  const hh = s.handheld ?? 0.05;
  const shakeAmp = (s.shake ?? 0) * (0.3 + 0.7 * Math.exp(-local / 9));
  pos.x += drift(frame, 1.3) * hh + (shakeAmp ? Math.sin(frame * 1.9) * shakeAmp : 0);
  pos.y += drift(frame, 4.7) * hh * 0.7 + (shakeAmp ? Math.cos(frame * 2.3) * shakeAmp : 0);
  target.x += drift(frame, 7.9) * hh * 0.5;
  target.y += drift(frame, 2.2) * hh * 0.4;
  const roll = s.roll === undefined ? 0 : Array.isArray(s.roll) ? L(s.roll[0], s.roll[1], progress) : s.roll;
  return { pos, target, fov: s.fov ?? 46, roll };
}

const smootherstep = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

const CameraRig: React.FC<{ shots: CameraShot[]; frame: number }> = ({ shots, frame }) => {
  const { camera } = useThree();
  let idx = 0;
  for (let i = shots.length - 1; i >= 0; i--) {
    if (frame >= shots[i].startFrame) {
      idx = i;
      break;
    }
  }
  const active = shots[idx] ?? shots[shots.length - 1];
  let { pos, target, fov, roll } = shotPose(active, frame);

  // glide: instead of a hard cut, travel from where the previous shot ended (smootherstep, `glide` frames)
  const prev = idx > 0 ? shots[idx - 1] : undefined;
  if (active.glide && prev && frame - active.startFrame < active.glide) {
    const k = smootherstep((frame - active.startFrame) / active.glide);
    const p = shotPose(prev, prev.endFrame);
    pos = p.pos.lerp(pos, k);
    target = p.target.lerp(target, k);
    fov = THREE.MathUtils.lerp(p.fov, fov, k);
    roll = THREE.MathUtils.lerp(p.roll, roll, k);
  }

  CAM_TARGET.copy(target); // depth of field focuses here
  camera.position.copy(pos);
  if ('fov' in camera) {
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(target);
  if (roll) camera.rotateZ(THREE.MathUtils.degToRad(roll));
  return null;
};

const ActorList: React.FC<{
  actors: Partial<Record<CharacterId, CharacterKeyframe[]>>;
  cast?: Record<string, CharacterLookInput>;
  frame: number;
}> = ({ actors, cast, frame }) => {
  const states: Record<string, ActorState> = {};
  const scales: Record<string, number> = {};
  for (const [id, keys] of Object.entries(actors) as [string, CharacterKeyframe[]][]) {
    if (!keys || keys.length === 0) continue;
    states[id] = evaluateCharacterKeyframes(keys, frame);
    scales[id] = (lookForActor(id, cast).scale ?? 1) * (states[id].scale ?? 1);
  }
  const aims = resolveReach(states, scales);
  const gazes = resolveGaze(states, scales);
  return (
  <>
    {Object.entries(states).map(([charId, state]) => {
      return (
        <R6Character
          key={charId}
          actorId={charId}
          look={lookForActor(charId, cast)}
          scaleOverride={scales[charId]}
          position={state.position}
          rotationY={state.rotationY}
          rotationX={state.rotationX}
          rotationZ={state.rotationZ}
          anim={state.anim}
          prevAnim={state.prevAnim}
          blend={state.blend}
          gaitDistance={state.gaitDistance}
          expression={state.expression}
          prop={state.prop}
          propScale={state.propScale}
          animTime={state.animTime}
          animU={state.animU}
          poseAdd={state.pose}
          aim={aims[charId]}
          gaze={gazes[charId]}
        />
      );
    })}
  </>
  );
};

const FutureMirror: React.FC<{
  spec: MirrorSpec;
  cast?: Record<string, CharacterLookInput>;
  frame: number;
}> = ({ spec, cast, frame }) => {
  const tint = spec.tint ?? '#38BDF8';
  const backdrop = spec.backdrop ?? '#0B172A';
  const badge = textTex(
    [{ text: spec.label ?? '+5 MIN FUTURE', color: '#FFFFFF', size: 84 }],
    { w: 760, h: 166, bg: '#0F172A', border: tint, borderWidth: 16 }
  );

  return (
    <group position={spec.position ?? [-2.4, 0, -4.4]} rotation={[0, spec.rotationY ?? 0.22, 0]}>
      <pointLight position={[0, 8.0, 1.6]} intensity={10} distance={14} color="#F8FAFC" />
      <Box p={[0, 0.2, -0.68]} s={[7.1, 0.4, 2.35]} c="#334155" metal={0.35} rough={0.4} shadow />
      <Box p={[0, 0.41, -0.68]} s={[6.0, 0.04, 1.9]} c="#1E293B" rough={0.25} />
      {[-1, 1].map((s) => (
        <React.Fragment key={s}>
          <Box p={[s * 3.22, 4.4, -0.68]} s={[0.45, 8.4, 2.15]} c="#475569" metal={0.4} shadow />
          <Box p={[s * 3.08, 4.37, 0.42]} s={[0.14, 7.9, 0.14]} c={tint} e={tint} ei={0.9} />
        </React.Fragment>
      ))}
      <Box p={[0, 8.45, -0.68]} s={[6.9, 0.5, 2.15]} c="#475569" metal={0.4} shadow />
      <Box p={[0, 8.32, 0.42]} s={[6.55, 0.14, 0.14]} c={tint} e={tint} ei={0.9} />
      <Box p={[0, 0.42, 0.42]} s={[6.55, 0.14, 0.14]} c={tint} e={tint} ei={0.9} />
      <Box p={[0, 4.35, -1.68]} s={[6.1, 8.0, 0.16]} c={backdrop} e={tint} ei={0.14} rough={0.85} />
      <Box p={[-1.9, 4.4, -1.56]} s={[0.32, 7.2, 0.02]} c={tint} e={tint} ei={0.4} opacity={0.32} />
      <Box p={[-1.25, 4.4, -1.56]} s={[0.14, 7.2, 0.02]} c={tint} e={tint} ei={0.35} opacity={0.24} />
      <Panel p={[0, 9.25, 0.45]} w={4.4} h={0.96} map={badge} glow={0.45} />
      <ActorList actors={spec.actors} cast={cast} frame={frame} />
      <mesh position={[0, 4.35, 0.36]}>
        <planeGeometry args={[5.95, 7.8]} />
        <meshBasicMaterial color={tint} transparent opacity={0.09} depthWrite={false} />
      </mesh>
    </group>
  );
};

function moveProgress(frame: number, moveStart?: number, moveEnd?: number): number {
  const s = moveStart ?? 0;
  const e = Math.max(s + 1, moveEnd ?? s + 30);
  return smooth(Math.min(1, Math.max(0, (frame - s) / (e - s))));
}

function lerpVec3(from: [number, number, number], to: [number, number, number] | undefined, u: number): [number, number, number] {
  if (!to) return from;
  const L = THREE.MathUtils.lerp;
  return [L(from[0], to[0], u), L(from[1], to[1], u), L(from[2], to[2], u)];
}

const CloudList: React.FC<{ clouds?: CloudSpec[]; frame: number }> = ({ clouds, frame }) => {
  if (!clouds || clouds.length === 0) return null;
  const t = frame / 30;
  return (
    <>
      {clouds.map((cl, i) => {
        const u = cl.toPosition ? moveProgress(frame, cl.moveStartFrame, cl.moveEndFrame) : 0;
        const p = lerpVec3(cl.position, cl.toPosition, u);
        return (
          <CloudProp
            key={cl.id ?? `${cl.kind}-${i}`}
            kind={cl.kind}
            p={p}
            rY={cl.rotationY ?? 0}
            scale={cl.scale ?? 1}
            t={t}
            seed={i * 1.7}
          />
        );
      })}
    </>
  );
};

const StagePropList: React.FC<{ props?: StagePropSpec[]; frame: number }> = ({ props, frame }) => {
  if (!props || props.length === 0) return null;
  return (
    <>
      {props.map((sp, i) => {
        if ((sp.showFrom !== undefined && frame < sp.showFrom) || (sp.showUntil !== undefined && frame > sp.showUntil)) return null;
        const u = moveProgress(frame, sp.moveStartFrame, sp.moveEndFrame);
        const p = lerpVec3(sp.position, sp.toPosition, u);
        const s0 = sp.scale ?? 1;
        const sc = sp.toScale !== undefined ? THREE.MathUtils.lerp(s0, sp.toScale, u) : s0;
        return <WorldProp key={sp.id ?? `${sp.kind}-${i}`} spec={sp} p={p} scale={sc} />;
      })}
    </>
  );
};

export const RobloxShortComposition: React.FC<{ story?: RobloxShortStory; editor?: EditorHooks }> = ({
  story = CURRENT_STORY,
  editor,
}) => {
  const frame = useStoryFrame();
  const { width, height } = useVideoConfig();

  const currentScene =
    story.scenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ||
    story.scenes[story.scenes.length - 1];

  const envVersion = currentScene.envVersion ?? story.envVersion ?? 'v1';
  const exterior = LOCATION_INFO[currentScene.location as LocationId]?.exterior ?? false;
  const overview = currentScene.location === 'town_overview' || currentScene.location === 'downtown_overview';
  // the downtown avenue is ~450 studs long: the skyline at its end must stay crisp, not fade into the sky
  const city = ['downtown', 'plaza', 'downtown_overview'].includes(currentScene.location);
  const v3 = envVersion === 'v3' || envVersion === 'v4' || envVersion === 'senja'; // v4 + senja share the Bayview sky + light rig
  const night = !!currentScene.isNight || currentScene.mood === 'night';
  const blocky = isBlockyLocation(currentScene.location);
  const mood = currentScene.mood ?? (night ? 'night' : 'day');
  const skyColor = blocky ? blockyFogColor(mood) :
    currentScene.skyColor ||
    (v3 && exterior ? (night ? '#16224A' : '#CFEFFF') : night ? '#090D16' : exterior ? '#38BDF8' : '#1E293B');
  const fogRange: [number, number] = city
    ? [420, 1500]
    : v3
    ? overview ? [220, 560] : exterior ? [90, 380] : [30, 80]
    : overview ? [140, 360] : exterior ? [55, 190] : [26, 68];

  const look = story.look ?? {};
  const actorAt = (id: string) => {
    const keys = currentScene.characters[id];
    if (!keys?.length) return null;
    const s = evaluateCharacterKeyframes(keys, frame);
    return { pos: s.position, rotY: s.rotationY, scale: (lookForActor(id, story.cast).scale ?? 1) * (s.scale ?? 1) };
  };

  const picture = (
    <AbsoluteFill style={{ backgroundColor: skyColor }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={editor?.dpr}
        camera={{ fov: 46, near: 0.1, far: 1600, position: [0, 5, 10] }}
      >
        <color attach="background" args={[skyColor]} />
        {!blocky && <fog attach="fog" args={[skyColor, fogRange[0], fogRange[1]]} />}

        {/* Dynamic Camera Rig */}
        {editor?.freeCam ? <EditorCam view={editor.view} /> : <CameraRig shots={currentScene.cameraShots} frame={frame} />}
        {editor?.gizmo && <EditorGizmo {...editor.gizmo} />}
        {editor?.rigs && <CameraRigs {...editor.rigs} />}
        {editor?.scene && <SceneGrab out={editor.scene} />}

        {blocky ? (
          <BlockyWorld set={currentScene.location.slice(2) as BlockySetName} mood={mood} frame={frame} opts={currentScene.setOpts ?? (currentScene.boardText ? { board: currentScene.boardText.join('\n') } : undefined)} />
        ) : (
          <>
          {/* Roblox Studio Style Lighting */}
          {v3 && exterior && <SkyDome night={night} />}
          <ambientLight
            // night stays readable: faces keep their skin tone instead of turning blue-grey
            intensity={night ? 0.85 : v3 ? 0.62 : 0.85}
            color={night ? '#CBD5E1' : '#F8FAFC'}
          />
          <hemisphereLight
            args={v3 ? (night ? ['#A5B4FC', '#1E293B', 0.75] : ['#BAE6FD', '#A16207', 0.85]) : ['#FFFFFF', '#334155', 0.65]}
            position={[0, 25, 0]}
          />
          <directionalLight
            key={overview ? 'sun-overview' : exterior ? 'sun-exterior' : 'sun-interior'}
            position={
              v3
                ? overview ? [-90, 80, 70] : exterior ? [-28, 30, 26] : [12, 22, 14]
                : overview ? [60, 110, 70] : exterior ? [24, 44, 28] : [12, 22, 14]
            }
            intensity={night ? 1.6 : v3 ? 2.5 : 2.1}
            color={night ? '#E2E8F0' : v3 ? '#FFE2B0' : '#FFFBEB'}
            castShadow
            shadow-mapSize-width={overview ? 2048 : 1024}
            shadow-mapSize-height={overview ? 2048 : 1024}
            shadow-camera-left={overview ? -110 : exterior ? -30 : -18}
            shadow-camera-right={overview ? 110 : exterior ? 30 : 18}
            shadow-camera-top={overview ? 110 : exterior ? 30 : 18}
            shadow-camera-bottom={overview ? -110 : exterior ? -30 : -18}
            shadow-camera-far={overview ? 260 : 120}
            shadow-bias={-0.0004}
          />

          {/* Active 3D location (town anchor or interior set) */}
          <EnvironmentSwitch
            location={currentScene.location as LocationId}
            isNight={currentScene.isNight}
            variant={currentScene.variant}
            boardText={currentScene.boardText}
            schoolName={currentScene.schoolName}
            envVersion={envVersion}
            mood={mood}
            bare={!!currentScene.props?.some((p) => p.kind === 'bakery_front' || p.kind === 'swap_house')}
          />
          </>
        )}

        {/* Active R6 Characters, clouds & optional future-mirror stage in Scene */}
        {currentScene.mirror && (
          <FutureMirror spec={currentScene.mirror} cast={story.cast} frame={frame} />
        )}
        <CloudList clouds={currentScene.clouds} frame={frame} />
        <StagePropList props={currentScene.props} frame={frame} />
        <ActorList actors={currentScene.characters} cast={story.cast} frame={frame} />
        <VfxLayer specs={currentScene.vfx} frame={frame} actorAt={actorAt} />
        <PostFX look={{ ...look, dof: shotDof(currentScene.cameraShots, frame, look.dof ?? 1) }} overview={overview} night={night} />
      </ThreeCanvas>
      <ScreenVfx specs={currentScene.vfx} frame={frame} width={width} height={height} />
      <BlockyOverlays specs={currentScene.overlays} frame={frame} sceneEnd={currentScene.endFrame} width={width} height={height} />
    </AbsoluteFill>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: skyColor }}>
      {look.motionBlur ? (
        <CameraMotionBlur samples={look.motionBlur} shutterAngle={180}>
          {picture}
        </CameraMotionBlur>
      ) : (
        picture
      )}

      {/* 2D Shorts Captions, Leaderboard & Chat Bubbles (outside the motion blur so text stays sharp) */}
      <ShortsHUD story={story} />

      {/* Voice + music + SFX, mixed by scripts/generate-kokoro-tts.py */}
      <Audio src={staticFile('soundtrack.wav')} />
    </AbsoluteFill>
  );
};
