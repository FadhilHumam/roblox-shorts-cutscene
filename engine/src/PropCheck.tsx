import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import React from 'react';
import { AbsoluteFill } from 'remotion';
import * as THREE from 'three';
import { BlockyObjectId, BlockyProp } from './blocky/BlockyProps';
import { buildLook, CharacterLookInput, lookForActor } from './characters/look';
import { R6Character } from './components/R6Character';
import { WorldProp } from './environments/town/props';
import { StudioModel } from './environments/v4/StudioModel';
import { useStoryFrame } from './storyTime';
import { PropId, StagePropSpec } from './types/schema';

/**
 * Close-up check of ONE prop before it goes into a scene: front, three-quarter and side view in one image, each next to
 * an R6 character (mc, ~5.4 studs tall) for scale, on a stud grid with neutral light.
 *   1. write the props to check into out/propcheck.json, e.g.
 *        {"kind": "bakery_front", "label": "TOKO ROTI"}       (a stage prop, StagePropSpec)
 *        {"held": "bloxy_cola", "anim": "hold_up"}            (a prop held / worn by a character)
 *        {"blocky": "b_cat"}                                  (a blocky object)
 *        {"model": "test_cat"}                                (a public/models/<name>.obj StudioModel)
 *   2. npx.cmd remotion still src/index.ts PropCheck out/preview/prop-<name>.png --props=out/propcheck.json --gl=angle
 */
export interface PropCheckProps {
  kind?: StagePropSpec['kind'];
  label?: string;
  variant?: StagePropSpec['variant'];
  held?: PropId;
  anim?: string;
  /** Held props: pose offsets in degrees (e.g. {"rShoulderX": -90} = arm held out forward). */
  pose?: Record<string, number>;
  blocky?: BlockyObjectId;
  model?: string;
  scale?: number;
  frame?: number;
  /** Override the framing for small stage props: width of one view and visible height, in studs. */
  width?: number;
  viewHeight?: number;
  /** Held mode: check a costume / cast look instead of mc (CharacterLookInput, e.g. {"extends": "alya", "roblox": {"hideHair": true}}). */
  look?: CharacterLookInput;
}

const ANGLES = [0, 0.75, Math.PI / 2];

/** Frames the three views: span = total width in studs, height = tallest thing in studs. */
const FixedCamera: React.FC<{ span: number; height: number }> = ({ span, height }) => {
  const { camera, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const vfov = THREE.MathUtils.degToRad(cam.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * (size.width / size.height));
  const d = Math.max(span / 2 / Math.tan(hfov / 2), (height * 1.3) / 2 / Math.tan(vfov / 2));
  cam.position.set(0, height * 0.55 + d * 0.08, d);
  cam.lookAt(0, height * 0.45, 0);
  return null;
};

export const PropCheck: React.FC<PropCheckProps> = (props) => {
  const storyFrame = useStoryFrame();
  const frame = props.frame ?? storyFrame;
  const mc = lookForActor('mc');
  const actorLook = props.look ? buildLook(props.look) : mc;

  const one = (rotY: number) => {
    if (props.held) {
      return (
        <R6Character look={actorLook} position={[0, 0, 0]} rotationY={rotY} anim={(props.anim ?? 'idle') as never} expression="smile" prop={props.held} poseAdd={props.pose} />
      );
    }
    if (props.model) {
      return (
        <group rotation={[0, rotY, 0]}>
          <StudioModel name={props.model} scale={props.scale ?? 1} />
        </group>
      );
    }
    const spec: StagePropSpec = { kind: props.kind ?? 'block_sign', position: [0, props.kind === 'receipt_scroll' ? 3.4 : 0, 0], label: props.label, variant: props.variant };
    const p0: [number, number, number] = [0, spec.position[1], 0];
    return (
      <group rotation={[0, rotY, 0]}>
        {props.blocky ? <BlockyProp id={props.blocky} t={frame / 30} /> : <WorldProp spec={spec} p={p0} scale={1} />}
      </group>
    );
  };

  // the three views sit side by side; each prop's mc stand-in stays clear of it
  const width = props.width ?? (props.held || props.model ? 5 : props.blocky ? 4 : 30);
  return (
    <AbsoluteFill style={{ background: '#DCEFFB' }}>
      <ThreeCanvas width={1920} height={1080} shadows camera={{ fov: 30, near: 0.1, far: 2000 }}>
        <color attach="background" args={['#DCEFFB']} />
        <ambientLight intensity={0.7} />
        <hemisphereLight args={['#FFFFFF', '#94A3B8', 0.6]} />
        <directionalLight position={[20, 40, 30]} intensity={2.2} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[400, 400]} />
          <meshStandardMaterial color="#B7D9A8" />
        </mesh>
        <gridHelper args={[400, 400, '#8FB98A', '#A7CDA0']} position={[0, 0.01, 0]} />
        <group>
          {ANGLES.map((a, i) => {
            const x = (i - 1) * (width + (props.held ? 2 : 9));
            return (
              <group key={i} position={[x, 0, 0]}>
                {one(a)}
                {!props.held && (
                  <R6Character look={mc} position={[-(width / 2) - 3.2, 0, 1.5]} rotationY={0.3} anim="idle" expression="smile" />
                )}
              </group>
            );
          })}
        </group>
        <FixedCamera span={3 * (width + (props.held ? 2 : 9)) + 8} height={props.viewHeight ?? (props.kind && !props.blocky && !props.model ? 24 : 6)} />
      </ThreeCanvas>
      <div style={{ position: 'absolute', top: 18, left: 24, font: '700 30px Arial', color: '#0F172A' }}>
        {props.model ?? props.held ?? props.blocky ?? props.kind} · front / 3-4 / side · mc for scale (5.4 studs)
      </div>
    </AbsoluteFill>
  );
};
