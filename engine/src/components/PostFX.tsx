import { Bloom, BrightnessContrast, DepthOfField, EffectComposer, HueSaturation, Vignette } from '@react-three/postprocessing';
import { useThree } from '@react-three/fiber';
import React, { useEffect, useMemo } from 'react';
import { InkPass, NOINK, noInkFallback } from './ink';
import * as THREE from 'three';
import { LookSpec } from '../types/schema';

/** Camera look-at point of the current frame, written by CameraRig; depth of field focuses on it. */
export const CAM_TARGET = new THREE.Vector3();

const GRADES: Record<NonNullable<LookSpec['grade']>, { hue: number; sat: number; bri: number; con: number }> = {
  // references sit around saturation 0.37 (eyes dna): keep colours calm, not candy-bright
  neutral: { hue: 0, sat: -0.06, bri: 0, con: 0.08 },
  cool: { hue: -0.02, sat: -0.14, bri: 0.02, con: 0.08 },
  warm: { hue: 0.03, sat: 0, bri: 0.02, con: 0.08 },
  none: { hue: 0, sat: 0, bri: 0, con: 0 },
};

/** Film look on top of the 3D render: soft background blur, glow on bright bits, grade and vignette. */
export const PostFX: React.FC<{ look: LookSpec; overview: boolean; night: boolean }> = ({ look, overview, night }) => {
  const dof = overview ? 0 : look.dof ?? 1; // aerial shots stay sharp
  const bloom = look.bloom ?? 0.45;
  const g = GRADES[look.grade ?? 'neutral'];
  const ink = look.ink ?? true;
  const { scene, camera } = useThree();
  const inkPass = useMemo(() => new InkPass(scene, camera as THREE.PerspectiveCamera), [scene, camera]);
  useEffect(() => () => inkPass.dispose(), [inkPass]);
  if (ink) {
    // characters (userData.noink), sky, sprites and effect cards go on NOINK: no outlines, still rendered
    camera.layers.enable(NOINK);
    scene.traverse((o) => {
      if (o.userData?.noink) o.traverse((c) => c.layers.set(NOINK));
    });
    noInkFallback(scene);
  }
  return (
    <EffectComposer multisampling={4}>
      <>{ink && <primitive object={inkPass} dispose={null} />}</>
      <>
        {/* soft lens blur: a stronger one also erases the world ink lines behind the actors */}
        {dof > 0 && <DepthOfField target={CAM_TARGET} focalLength={0.02} bokehScale={1.1 * dof} height={640} />}
      </>
      <>{bloom > 0 && <Bloom intensity={bloom * (night ? 1.6 : 1)} luminanceThreshold={0.82} luminanceSmoothing={0.2} mipmapBlur />}</>
      <HueSaturation hue={g.hue} saturation={g.sat} />
      <BrightnessContrast brightness={g.bri} contrast={g.con} />
      <Vignette offset={0.3} darkness={0.42} />
    </EffectComposer>
  );
};
