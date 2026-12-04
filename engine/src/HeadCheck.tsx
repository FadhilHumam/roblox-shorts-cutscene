import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { lookForActor } from './characters/look';
import { ROBLOX_CAST } from './characters/robloxCast';
import { R6Character } from './components/R6Character';

/**
 * Close-up of every Studio character's head (front, 3/4, side) in one canvas, to check that hair sits on the head:
 *   npx.cmd remotion still src/index.ts HeadCheck out/preview/heads.png --gl=angle [--props='{"ids":["mc","fufu"]}']
 */
const IDS = Object.keys(ROBLOX_CAST);
const ANGLES = [0, 0.7, 1.57];
const COLS = 9; // 3 characters x 3 angles per row
const SX = 3.6;
const SY = 6.4;
const rows = Math.ceil((IDS.length * ANGLES.length) / COLS);

const Cam: React.FC = () => {
  const { camera } = useThree();
  const midY = 4.4 - ((rows - 1) * SY) / 2;
  camera.position.set(0, midY, 60);
  camera.lookAt(0, midY, 0);
  return null;
};

export const HeadCheck: React.FC<{ ids?: string[] }> = ({ ids }) => (
  <AbsoluteFill style={{ background: '#BAE6FD' }}>
    <ThreeCanvas width={1920} height={1080} camera={{ fov: 26 }}>
      <Cam />
      <ambientLight intensity={0.9} />
      <directionalLight position={[10, 20, 30]} intensity={2} />
      {(ids ?? IDS).flatMap((id, i) =>
        ANGLES.map((a, j) => {
          const n = i * ANGLES.length + j;
          const x = ((n % COLS) - (COLS - 1) / 2) * SX;
          const y = -Math.floor(n / COLS) * SY;
          return (
            <R6Character key={`${id}${a}`} look={lookForActor(id)} position={[x, y, 0]} rotationY={a} anim="idle" expression="smile" />
          );
        })
      )}
    </ThreeCanvas>
  </AbsoluteFill>
);
