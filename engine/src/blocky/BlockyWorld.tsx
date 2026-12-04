// Blocky sets (ported from the blocky-shorts skill) with their own sky, light rig and day/sunset/night moods.
// The sets were built for ~4-stud toy characters; BLOCKY_SCALE grows them to Roblox R6 size (~5 studs).
import React, { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { continueRender, delayRender, staticFile } from 'remotion';
// @ts-expect-error plain JS module from the blocky-shorts engine
import { SETS } from './sets.js';
// @ts-expect-error plain JS module from the blocky-shorts engine
import { rng } from './util.js';

export const BLOCKY_SCALE = 1.25;
export type BlockyMood = 'day' | 'sunset' | 'night';
export const BLOCKY_SETS = ['plaza', 'street', 'living_room', 'bedroom', 'classroom', 'office', 'farm', 'clinic', 'studio'] as const;
export type BlockySetName = (typeof BLOCKY_SETS)[number];
export type BlockyLocationId = `b_${BlockySetName}`;
export const isBlockyLocation = (l: string): l is BlockyLocationId => l.startsWith('b_');

// Board/sign text in the sets is drawn with these fonts: load them before the first set is built.
let fontsReady: Promise<void> | null = null;
function loadFonts() {
  if (!fontsReady) {
    const faces = [
      new FontFace('BS Bold', `url(${staticFile('fonts/InterDisplay-ExtraBold.otf')})`, { weight: '800' }),
      new FontFace('BS Black', `url(${staticFile('fonts/InterDisplay-Black.otf')})`, { weight: '900' }),
    ];
    fontsReady = Promise.all(faces.map((f) => f.load().then((ff) => document.fonts.add(ff)))).then(() => undefined);
  }
  return fontsReady;
}
let fontsLoaded = false;
export function useBlockyFonts() {
  const [handle] = React.useState(() => (fontsLoaded ? null : delayRender('blocky fonts')));
  const [ready, setReady] = React.useState(fontsLoaded);
  React.useEffect(() => {
    if (handle === null) return;
    const done = () => { fontsLoaded = true; setReady(true); continueRender(handle); };
    loadFonts().then(done, done);
  }, [handle]);
  return ready;
}

type BuiltSet = { group: THREE.Group; interior?: boolean; noSky?: boolean; update?: (t: number) => void; setMood?: (m: BlockyMood) => void; nightLight?: { pos: number[]; color: string; intensity: number } };
const cache = new Map<string, BuiltSet>();
export function getBlockySet(name: BlockySetName, opts: Record<string, unknown> = {}): BuiltSet {
  const key = name + JSON.stringify(opts);
  let s = cache.get(key);
  if (!s) {
    s = SETS[name](opts) as BuiltSet;
    cache.set(key, s);
  }
  return s;
}

const MOODS: Record<BlockyMood, { top: string; hor: string; bot: string; fog: [string, number, number]; hemi: [string, string, number]; sun: [string, number, [number, number, number]]; exp: number }> = {
  day: { top: '#1548d6', hor: '#8cc3ff', bot: '#6aa8f0', fog: ['#a6cdff', 70, 320], hemi: ['#d4e8ff', '#77705e', 1.7], sun: ['#fff2d8', 3.3, [14, 26, 18]], exp: 1.0 },
  sunset: { top: '#2e2a78', hor: '#ff9a5c', bot: '#d97a50', fog: ['#f0a070', 60, 260], hemi: ['#ffd2b0', '#5a4050', 1.25], sun: ['#ffb070', 2.8, [-22, 10, 14]], exp: 1.0 },
  night: { top: '#010208', hor: '#0a1636', bot: '#050b1e', fog: ['#060c22', 30, 200], hemi: ['#2a3f8a', '#0a0d18', 0.9], sun: ['#7f9cff', 0.55, [-10, 26, 12]], exp: 1.05 },
};
export const blockyFogColor = (m: BlockyMood) => MOODS[m].fog[0];

// sky dome, stars, moon and far clouds (shared by every exterior set)
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, bot: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top,hor,bot; varying vec3 vP; void main(){ float h=vP.y; vec3 c = h>0. ? mix(hor,top,pow(clamp(h*1.6,0.,1.),.55)) : mix(hor,bot,clamp(-h*4.,0.,1.)); gl_FragColor=vec4(c,1.); }',
});
const skyGeo = new THREE.SphereGeometry(450, 32, 16);
const starsGeo = (() => {
  const r = rng(77); const p: number[] = [];
  for (let i = 0; i < 1500; i++) { const th = r() * Math.PI * 2, ph = Math.acos(r() * 0.95); p.push(400 * Math.sin(ph) * Math.cos(th), 400 * Math.cos(ph), 400 * Math.sin(ph) * Math.sin(th)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g;
})();
const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#dfe9ff', emissiveIntensity: 0.35, fog: false });
const clouds = (() => {
  const r = rng(5); const out: { p: [number, number, number]; puffs: [number, number, number, number][] }[] = [];
  for (let i = 0; i < 12; i++) {
    const a = r() * Math.PI * 2, d = 230 + r() * 120;
    const puffs: [number, number, number, number][] = [];
    for (let j = 0; j < 5; j++) puffs.push([(j - 2) * 12 + r() * 5, r() * 6, r() * 6, 11 + r() * 8]);
    out.push({ p: [Math.cos(a) * d, 45 + r() * 45, Math.sin(a) * d], puffs });
  }
  return out;
})();

const Sky: React.FC<{ mood: BlockyMood }> = ({ mood }) => {
  const m = MOODS[mood];
  skyMat.uniforms.top.value.set(m.top); skyMat.uniforms.hor.value.set(m.hor); skyMat.uniforms.bot.value.set(m.bot);
  cloudMat.emissive.set(mood === 'sunset' ? '#ffb090' : '#dfe9ff');
  const cam = useThree((s) => s.camera);
  // the dome follows the camera so it never clips
  return (
    <group position={[cam.position.x, 0, cam.position.z]}>
      <mesh geometry={skyGeo} material={skyMat} renderOrder={-1} />
      {mood === 'night' && (
        <>
          <points geometry={starsGeo}><pointsMaterial color="#cfe0ff" size={2.2} sizeAttenuation={false} fog={false} /></points>
          <mesh position={[-130, 150, -300]}><sphereGeometry args={[9, 24, 16]} /><meshBasicMaterial color="#f4f1d0" fog={false} /></mesh>
        </>
      )}
      {mood !== 'night' && clouds.map((c, i) => (
        <group key={i} position={c.p} rotation={[0, -Math.atan2(c.p[2], c.p[0]) - Math.PI / 2, 0]}>
          {c.puffs.map(([x, y, z, s], j) => (
            <mesh key={j} position={[x, y, z]} scale={[s, s * 0.6, s]} material={cloudMat}><sphereGeometry args={[1, 10, 8]} /></mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

export const BlockyWorld: React.FC<{ set: BlockySetName; mood: BlockyMood; frame: number; opts?: Record<string, unknown> }> = ({ set, mood, frame, opts }) => {
  const ready = useBlockyFonts();
  const built = useMemo(() => (ready ? getBlockySet(set, opts) : null), [ready, set, JSON.stringify(opts ?? {})]); // eslint-disable-line react-hooks/exhaustive-deps
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const m = MOODS[mood];
  const interior = !!built?.interior;

  useLayoutEffect(() => {
    const prev = [gl.toneMapping, gl.toneMappingExposure] as const;
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.toneMappingExposure = m.exp;
    return () => { gl.toneMapping = prev[0]; gl.toneMappingExposure = prev[1]; };
  }, [gl, m.exp]);
  useLayoutEffect(() => {
    const prev = scene.fog;
    scene.fog = new THREE.Fog(m.fog[0], m.fog[1] * BLOCKY_SCALE, (built?.noSky ? 2000 : m.fog[2]) * BLOCKY_SCALE);
    return () => { scene.fog = prev; };
  }, [scene, m, built?.noSky]);

  if (!built) return null;
  built.setMood?.(mood);
  // setMood resets the set's own lights every call; tame them here (ceiling glare under our bloom, scaled room)
  built.group.traverse((o) => {
    if ((o as THREE.PointLight).isPointLight) {
      const L = o as THREE.PointLight;
      // room lights hang ~0.8 under the ceiling: drop them so the ceiling doesn't burn out into a hot spot
      if (interior) { L.intensity *= 0.6; L.position.y = (L.userData.y0 ??= L.position.y) - 1.2; }
      L.distance = (L.userData.d0 ??= L.distance) * BLOCKY_SCALE;
    }
  });
  built.update?.(frame / 30);
  const sunDir = new THREE.Vector3(...m.sun[2]).normalize().multiplyScalar(60);
  const nl = mood === 'night' ? built.nightLight : undefined;

  return (
    <>
      {!built.noSky && <Sky mood={mood} />}
      <hemisphereLight args={[m.hemi[0], m.hemi[1], m.hemi[2] * (interior ? 0.8 : 1)]} />
      <directionalLight
        position={sunDir.toArray()}
        color={m.sun[0]}
        intensity={m.sun[1] * (interior ? 0.55 : 1)}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      {nl && <pointLight position={nl.pos.map((v) => v * BLOCKY_SCALE) as [number, number, number]} color={nl.color} intensity={nl.intensity * BLOCKY_SCALE * BLOCKY_SCALE} distance={50} decay={1.2} />}
      {mood === 'night' && <pointLight position={camera.position.toArray()} color="#9fb4ff" intensity={interior ? 5 : 7} distance={36} decay={1} />}
      <group scale={BLOCKY_SCALE}>
        <primitive object={built.group} />
      </group>
    </>
  );
};
