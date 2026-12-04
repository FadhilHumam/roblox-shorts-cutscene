import { useStoryFrame } from './storyTime';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { lookForActor } from './characters/look';
import { R6Character } from './components/R6Character';
import { AnimationMode } from './types/schema';
import { ROBLOX_ANIMS } from './anims/robloxClip';

/**
 * Every anim side by side (3/4 view), one row per canvas, for checking poses:
 *   npx.cmd remotion still src/index.ts AnimLineup out/preview/anims.png --frame=12 --gl=angle
 */
export const ANIMS: AnimationMode[] = [
  'idle', 'walk', 'sprint', 'jump', 'wave', 'point', 'dance', 'celebrate',
  'panting', 'knocked', 'sleep', 'sit', 'kneel', 'cry', 'facepalm', 'punch',
  'hug', 'shrug', 'think', 'clap', 'cower', 'talk', 'stomp', 'pray',
  'shear', 'gaze_up', 'zap', 'carry_walk', 'read_map', 'peek_edge', 'check_watch', 'reach_grab',
  'hold_up', 'sip_tea', 'cling', 'float_up',
  'sit_fidget', 'bounce_stir', 'sleep_kick', 'press_button',
  'hover_fly', 'climb_pole', 'perch_proud', 'limp_drag', 'magnet_brace',
];

const SP = 5.0;
const ACTORS = ['mc', 'murid_teman', 'ellen', 'rb_dad'];

const Cam: React.FC = () => {
  const { camera } = useThree();
  camera.position.set(0, 5.5, 36);
  camera.lookAt(0, 2.6, 0);
  return null;
};

export const AnimLineup: React.FC<{ anims?: AnimationMode[]; cols?: number }> = ({ anims = ANIMS, cols: COLS = 12 }) => {
  const frame = useStoryFrame();
  const rows = Math.ceil(anims.length / COLS);
  const h = 1080 / rows;
  return (
    <AbsoluteFill style={{ background: '#BAE6FD' }}>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} style={{ position: 'absolute', top: r * h, left: 0, width: 1920, height: h }}>
          <ThreeCanvas width={1920} height={h} shadows camera={{ fov: 22, near: 0.1, far: 200 }}>
            <Cam />
            <color attach="background" args={['#BAE6FD']} />
            <ambientLight intensity={0.8} />
            <hemisphereLight args={['#FFFFFF', '#64748B', 0.7]} />
            <directionalLight position={[20, 30, 25]} intensity={2.1} castShadow />
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[80, 30]} />
              <meshStandardMaterial color="#86EFAC" />
            </mesh>
            {anims.slice(r * COLS, r * COLS + COLS).map((a, i) => (
              <R6Character
                key={a}
                look={lookForActor(ACTORS[(r * COLS + i) % ACTORS.length])}
                position={[(i - (COLS - 1) / 2) * SP, 0, 0]}
                rotationY={0.5}
                anim={a}
                expression={a === 'cry' || a === 'cower' ? 'panic' : a === 'stomp' || a === 'punch' ? 'angry' : 'smile'}
              />
            ))}
          </ThreeCanvas>
          {anims.slice(r * COLS, r * COLS + COLS).map((a, i) => (
            <div
              key={a}
              style={{
                position: 'absolute',
                bottom: 8,
                // visible width at the actors: 2 * 36 * tan(11 deg) * (1920 / h) studs
                left: `${50 + (((i - (COLS - 1) / 2) * SP) / (2 * 36 * Math.tan((11 * Math.PI) / 180) * (1920 / h))) * 100}%`,
                transform: 'translateX(-50%)',
                fontFamily: 'Arial, sans-serif',
                fontWeight: 800,
                fontSize: 24,
                background: 'rgba(255,255,255,0.85)',
                padding: '2px 10px',
                borderRadius: 8,
              }}
            >
              {a}
            </div>
          ))}
        </div>
      ))}
      <div style={{ position: 'absolute', right: 12, top: 6, fontSize: 22 }}>t = {(frame / 30).toFixed(2)} s</div>
    </AbsoluteFill>
  );
};

/** The 24 clips imported from Roblox Studio (rb_*):
 *   npx.cmd remotion still src/index.ts RobloxAnimLineup out/preview/rb-anims.png --frame=15 --gl=angle */
export const RobloxAnimLineup: React.FC = () => <AnimLineup anims={ROBLOX_ANIMS as AnimationMode[]} cols={8} />;
