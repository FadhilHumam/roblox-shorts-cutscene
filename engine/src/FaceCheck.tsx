import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { lookForActor } from './characters/look';
import { R6Character } from './components/R6Character';
import { ExpressionId } from './types/schema';

/**
 * Animated anime face (faceRig) of one girl in all 8 expressions, front view. Frames 0-299 show blinks and eye darts:
 *   npx.cmd remotion still src/index.ts FaceCheck out/preview/faces.png --gl=angle --frame=0 --props='{"id":"alya"}'
 */
const EXPR: ExpressionId[] = ['smile', 'laugh', 'shocked', 'panic', 'angry', 'cool', 'deadpan', 'sleeping'];

const Cam: React.FC = () => {
  const { camera } = useThree();
  camera.position.set(0, 5.5, 34);
  camera.lookAt(0, 5.5, 0);
  return null;
};

export const FaceCheck: React.FC<{ id?: string }> = ({ id = 'alya' }) => (
  <AbsoluteFill style={{ background: '#BAE6FD' }}>
    <ThreeCanvas width={1920} height={1080} camera={{ fov: 8 }}>
      <Cam />
      <ambientLight intensity={0.9} />
      <directionalLight position={[6, 12, 30]} intensity={2} />
      {EXPR.map((e, i) => (
        <R6Character
          key={e}
          actorId={`${id}${i}`}
          look={lookForActor(id)}
          position={[((i % 4) - 1.5) * 2.0, i < 4 ? 1.8 : 0, i < 4 ? -3 : 0]}
          rotationY={0}
          anim="idle"
          expression={e}
        />
      ))}
    </ThreeCanvas>
  </AbsoluteFill>
);
