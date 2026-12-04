import { useStoryFrame } from './storyTime';
import { ThreeCanvas } from '@remotion/three';
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { StudioModel } from './environments/v4/StudioModel';

/** Orientation check of the Studio exports: frame n turns every model by n * 90 deg. */
const NAMES = ['House', 'House2', 'House3', 'PizzaShop'];
export const StudioModelsCheck: React.FC = () => {
  const f = useStoryFrame();
  return (
    <AbsoluteFill style={{ background: '#BAE6FD' }}>
      <ThreeCanvas width={1920} height={1080} camera={{ position: [0, 40, 120], fov: 40 }} onCreated={({ camera }) => camera.lookAt(0, 10, 0)}>
        <ambientLight intensity={0.6} />
        <hemisphereLight args={['#FFFFFF', '#64748B', 0.8]} />
        <directionalLight position={[30, 60, 50]} intensity={2.2} />
        {NAMES.map((n, i) => (
          <StudioModel key={n} name={n} position={[(i - 1.5) * 32, 0, 0]} rotationY={(f * Math.PI) / 2} />
        ))}
      </ThreeCanvas>
      <div style={{ position: 'absolute', top: 20, left: 30, fontSize: 40, fontWeight: 800 }}>rotY = {f * 90} deg · {NAMES.join(' / ')}</div>
    </AbsoluteFill>
  );
};
