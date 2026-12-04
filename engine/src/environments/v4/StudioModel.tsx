import React, { useMemo, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import * as THREE from 'three';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * A building exported from Roblox Studio ("Export Selection" -> public/models/<name>.obj + .mtl + pngs).
 * Re-centred so its footprint centre sits on the origin and its lowest point on y = 0 (units = studs).
 * Roblox MTLs carry SurfaceAppearance extras (emissive = 1, map_d = colour map) that wash everything out
 * in three.js, so every material is rebuilt as a plain MeshStandardMaterial (colour map + normal map).
 */
const cache = new Map<string, THREE.Group>();
const pending = new Map<string, Promise<THREE.Group>>();

function fixTex(t: THREE.Texture | null | undefined, srgb: boolean) {
  if (!t) return null;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function convert(m: THREE.Material): THREE.Material {
  const p = m as THREE.MeshPhongMaterial;
  const map = fixTex(p.map, true);
  const glass = /glaz|glass|window/i.test(m.name);
  return new THREE.MeshStandardMaterial({
    name: m.name,
    map,
    // the export's Kd is a dim grey multiplier meant for Roblox lighting; textures carry the real colour
    color: map ? '#FFFFFF' : p.color,
    normalMap: fixTex(p.bumpMap ?? p.normalMap, false),
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: glass ? 0.15 : 0.82,
    metalness: glass ? 0.2 : 0,
    // MTL "d" < 1 (soft eye shading on dynamic heads) stays see-through
    transparent: glass || p.opacity < 1,
    opacity: glass ? 0.55 : p.opacity,
    depthWrite: !(glass || p.opacity < 1),
    // exported accessories (hair caps, brims) are single-sided shells: render both faces so they never look hollow
    side: /^handle/i.test(m.name) ? THREE.DoubleSide : THREE.FrontSide,
    // map_d (alpha from the colour map) cuts out eyelashes, eye whites and hair strands
    alphaTest: !glass && (p.alphaMap || p.transparent) ? 0.5 : 0,
  });
}

const raw = new Map<string, Promise<THREE.Group>>();

/** MTLLoader fills texture images asynchronously; wait for every one so no frame renders untextured. */
function texturesReady(g: THREE.Group): Promise<void> {
  const texs = new Set<THREE.Texture>();
  g.traverse((o) => {
    const mats = (o as THREE.Mesh).material;
    for (const m of Array.isArray(mats) ? mats : mats ? [mats] : []) {
      const sm = m as THREE.MeshStandardMaterial;
      for (const t of [sm.map, sm.normalMap]) if (t) texs.add(t);
    }
  });
  const deadline = Date.now() + 60000;
  return new Promise((resolve) => {
    const check = () => {
      const done = [...texs].every((t) => {
        const img = t.image as HTMLImageElement | undefined;
        return img && (img.complete === undefined || img.complete);
      });
      // a missing png never arrives; stop waiting after a minute rather than hang the render
      if (done || Date.now() > deadline) resolve();
      else setTimeout(check, 30);
    };
    check();
  });
}

/** Parse public/models/<name>.obj with its .mtl, materials rebuilt, in Studio world coordinates. */
export function loadObjRaw(name: string): Promise<THREE.Group> {
  if (!raw.has(name)) {
    const dir = staticFile('models/');
    raw.set(
      name,
      new MTLLoader()
        .setResourcePath(dir)
        .loadAsync(staticFile(`models/${name}.mtl`))
        .then((mtl) => {
          mtl.preload();
          return new OBJLoader().setMaterials(mtl).loadAsync(staticFile(`models/${name}.obj`));
        })
        .then((g) => {
          g.traverse((o) => {
            const mesh = o as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.material = Array.isArray(mesh.material) ? mesh.material.map(convert) : convert(mesh.material);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          });
          return texturesReady(g).then(() => g);
        })
    );
  }
  return raw.get(name)!;
}

/** Kenney CC0 kit model (public/models/kenney/<name>.glb), shadows on, materials kept (they are already stylised). */
function loadGlbRaw(name: string): Promise<THREE.Group> {
  return new GLTFLoader().loadAsync(staticFile(`models/${name}.glb`)).then((gltf) => {
    gltf.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    return gltf.scene as unknown as THREE.Group;
  });
}

function loadModel(name: string): Promise<THREE.Group> {
  if (!pending.has(name)) {
    pending.set(
      name,
      // "kenney/<name>" (CC0 Kenney) or "blender/<name>" (our Blender props) = .glb; anything else = Studio .obj export
      (name.startsWith('kenney/') || name.startsWith('blender/') ? loadGlbRaw(name) : loadObjRaw(name)).then((g) => {
          const box = new THREE.Box3().setFromObject(g);
          const c = box.getCenter(new THREE.Vector3());
          g.position.set(-c.x, -box.min.y, -c.z);
          const wrap = new THREE.Group();
          wrap.add(g);
          wrap.userData.size = box.getSize(new THREE.Vector3()).toArray();
          cache.set(name, wrap);
          return wrap;
        })
    );
  }
  return pending.get(name)!;
}

export const StudioModel: React.FC<{
  name: string;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}> = ({ name, position = [0, 0, 0], rotationY = 0, scale = 1 }) => {
  const [, bump] = useState(0);
  const src = cache.get(name);
  if (!src) {
    const h = delayRender(`studio model ${name}`, { timeoutInMilliseconds: 120000 });
    loadModel(name)
      .then(() => bump((n) => n + 1))
      .catch((e) => console.error('studio model failed', name, e))
      .finally(() => continueRender(h));
  }
  // clone shares geometry + materials, so several copies stay cheap
  const obj = useMemo(() => src?.clone(), [src]);
  if (!obj) return null;
  return <primitive object={obj} position={position} rotation={[0, rotationY, 0]} scale={scale} />;
};
