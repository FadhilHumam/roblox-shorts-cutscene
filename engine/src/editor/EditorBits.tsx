import { TransformControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CAM_TARGET } from '../components/PostFX';
import type { CameraShot } from '../types/schema';

/**
 * Hooks the 3D editor app (F:/.AI/ShortRoblox/3DEditor) passes into RobloxShortComposition. Renders never set it.
 * dpr: render resolution factor (the editor previews at < 1 so it stays smooth).
 * freeCam: a Roblox Studio style fly camera replaces the story camera (the workspace view).
 * rigs: draw the scene's camera shots as 3D cameras (start, end, path, look-at points).
 * gizmo: move/turn arrows on one actor keyframe or one camera point; onChange fires when a drag ends.
 */
export interface EditorHooks {
  dpr?: number;
  freeCam?: boolean;
  rigs?: { shots: CameraShot[]; selected?: number };
  /** filled with the live three.js scene, so the editor can export it to Blender (glTF) */
  scene?: { current: THREE.Scene | null };
  view?: { current: { camera: THREE.PerspectiveCamera; target: THREE.Vector3 } | null };
  gizmo?: {
    position: [number, number, number];
    rotationY: number;
    mode: 'translate' | 'rotate';
    /** actor: footprint ring; point: a small ball (camera position / look-at handle) */
    marker?: 'actor' | 'point';
    onChange: (position: [number, number, number], rotationY: number) => void;
  };
}

/** Roblox Studio style fly camera: hold right mouse to look, W/A/S/D move, Q/E down/up, Shift = fast, wheel = dolly. */
export const EditorCam: React.FC<{ view?: EditorHooks['view'] }> = ({ view }) => {
  const { camera, gl } = useThree();
  const keys = useRef(new Set<string>());
  const target = useRef(new THREE.Vector3());
  const euler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  useEffect(() => {
    // start a little behind and above the story camera, so its 3D camera rig is in view
    camera.lookAt(CAM_TARGET);
    camera.translateZ(16);
    camera.position.y += 7;
    camera.lookAt(CAM_TARGET);
    euler.current.setFromQuaternion(camera.quaternion, 'YXZ');
    euler.current.z = 0;
    const el = gl.domElement;
    let looking = false;
    const typing = (e: Event) => !!(e.target as HTMLElement)?.closest?.('input, textarea, select');
    const down = (e: KeyboardEvent) => !typing(e) && keys.current.add(e.code);
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    // the Player lays other elements over the canvas, so hits are tested against the canvas rectangle
    const inside = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    };
    const md = (e: MouseEvent) => {
      if (e.button === 2 && inside(e)) looking = true;
    };
    const mu = (e: MouseEvent) => {
      if (e.button === 2) looking = false;
    };
    const mm = (e: MouseEvent) => {
      if (!looking) return;
      euler.current.y -= e.movementX * 0.004;
      euler.current.x = THREE.MathUtils.clamp(euler.current.x - e.movementY * 0.004, -1.5, 1.5);
      camera.quaternion.setFromEuler(euler.current);
    };
    const wheel = (e: WheelEvent) => {
      if (!inside(e)) return;
      e.preventDefault();
      camera.translateZ(e.deltaY * 0.02);
    };
    const menu = (e: MouseEvent) => {
      if (inside(e)) e.preventDefault();
    };
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    addEventListener('blur', () => keys.current.clear());
    addEventListener('mousedown', md);
    addEventListener('mouseup', mu);
    addEventListener('mousemove', mm);
    addEventListener('wheel', wheel, { passive: false });
    addEventListener('contextmenu', menu);
    return () => {
      removeEventListener('keydown', down);
      removeEventListener('keyup', up);
      removeEventListener('mousedown', md);
      removeEventListener('mouseup', mu);
      removeEventListener('mousemove', mm);
      removeEventListener('wheel', wheel);
      removeEventListener('contextmenu', menu);
    };
  }, [camera, gl]);
  useFrame((_, dt) => {
    const k = keys.current;
    const v = (k.has('ShiftLeft') || k.has('ShiftRight') ? 60 : 18) * Math.min(dt, 0.1);
    if (k.has('KeyW')) camera.translateZ(-v);
    if (k.has('KeyS')) camera.translateZ(v);
    if (k.has('KeyA')) camera.translateX(-v);
    if (k.has('KeyD')) camera.translateX(v);
    if (k.has('KeyE')) camera.position.y += v;
    if (k.has('KeyQ')) camera.position.y -= v;
    target.current.set(0, 0, -10).applyQuaternion(camera.quaternion).add(camera.position);
  });
  useEffect(() => {
    if (view) view.current = { camera: camera as THREE.PerspectiveCamera, target: target.current };
    return () => {
      if (view) view.current = null;
    };
  }, [camera, view]);
  return null;
};

export const EditorGizmo: React.FC<NonNullable<EditorHooks['gizmo']>> = ({ position, rotationY, mode, marker = 'actor', onChange }) => {
  const obj = useRef<THREE.Group>(null);
  return (
    <>
      <group ref={obj} position={position} rotation={[0, rotationY, 0]} userData={{ editorOnly: true }}>
        {marker === 'point' ? (
          <mesh>
            <sphereGeometry args={[0.45, 16, 12]} />
            <meshBasicMaterial color="#FACC15" depthTest={false} />
          </mesh>
        ) : (
        <>
        {/* footprint ring + facing arrow so the selected keyframe reads even inside a crowd */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
          <ringGeometry args={[1.5, 1.8, 40]} />
          <meshBasicMaterial color="#FACC15" depthTest={false} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0, 0.08, 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.35, 3]} />
          <meshBasicMaterial color="#FACC15" depthTest={false} />
        </mesh>
        </>
        )}
      </group>
      <TransformControls
        object={obj as any}
        mode={mode}
        showX={mode === 'translate'}
        showY={mode === 'rotate'}
        showZ={mode === 'translate'}
        onMouseUp={() => {
          const o = obj.current;
          if (o) onChange([+o.position.x.toFixed(2), +o.position.y.toFixed(2), +o.position.z.toFixed(2)], +o.rotation.y.toFixed(3));
        }}
      />
    </>
  );
};

const _up = new THREE.Vector3(0, 1, 0);

/** One camera body (box + lens + frustum lines) at `pos`, looking at `target`. */
const CamBody: React.FC<{ pos: number[]; target: number[]; fov: number; color: string; label: string }> = ({ pos, target, fov, color }) => {
  const q = React.useMemo(() => {
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...pos), new THREE.Vector3(...target), _up);
    return new THREE.Quaternion().setFromRotationMatrix(m);
  }, [pos, target]);
  const frustum = React.useMemo(() => {
    // 9:16 picture 3 studs in front of the lens
    const d = 3;
    const h = Math.tan(THREE.MathUtils.degToRad(fov) / 2) * d;
    const w = (h * 9) / 16;
    const c = [[-w, -h], [w, -h], [w, h], [-w, h]];
    const pts: number[] = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = c[i];
      const [x2, y2] = c[(i + 1) % 4];
      pts.push(0, 0, 0, x, y, -d, x, y, -d, x2, y2, -d);
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  }, [fov]);
  return (
    <group position={pos as [number, number, number]} quaternion={q}>
      <mesh position={[0, 0, 0.9]}>
        <boxGeometry args={[1.4, 1.0, 1.8]} />
        <meshBasicMaterial color={color} depthTest={false} transparent opacity={0.9} />
      </mesh>
      <lineSegments geometry={frustum}>
        <lineBasicMaterial color={color} depthTest={false} transparent opacity={0.9} />
      </lineSegments>
    </group>
  );
};

const Line: React.FC<{ a: number[]; b: number[]; color: string; opacity?: number }> = ({ a, b, color, opacity = 0.8 }) => {
  const g = React.useMemo(() => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b], 3)), [a, b]);
  return (
    <lineSegments geometry={g}>
      <lineBasicMaterial color={color} depthTest={false} transparent opacity={opacity} />
    </lineSegments>
  );
};

/** The scene's camera shots drawn in the workspace: start camera, end camera, the move between them, look-at points. */
export const CameraRigs: React.FC<NonNullable<EditorHooks['rigs']>> = ({ shots, selected }) => (
  <group userData={{ noink: true, editorOnly: true }}>
    {shots.map((s, i) => {
      const on = i === selected;
      if (!on && selected !== undefined && Math.abs(i - selected) > 1) return null; // keep the view readable
      const col = on ? '#38BDF8' : '#64748B';
      return (
        <group key={i}>
          <CamBody pos={s.fromPos} target={s.fromTarget} fov={s.fov ?? 50} color={on ? '#22C55E' : col} label="awal" />
          <CamBody pos={s.toPos} target={s.toTarget} fov={s.fov ?? 50} color={on ? '#EF4444' : col} label="akhir" />
          <Line a={s.fromPos} b={s.toPos} color={col} opacity={on ? 1 : 0.5} />
          {on && (
            <>
              <Line a={s.fromPos} b={s.fromTarget} color="#22C55E" opacity={0.5} />
              <Line a={s.toPos} b={s.toTarget} color="#EF4444" opacity={0.5} />
              {[s.fromTarget, s.toTarget].map((t, k) => (
                <mesh key={k} position={t as [number, number, number]}>
                  <sphereGeometry args={[0.25, 12, 8]} />
                  <meshBasicMaterial color={k ? '#EF4444' : '#22C55E'} depthTest={false} />
                </mesh>
              ))}
            </>
          )}
        </group>
      );
    })}
  </group>
);

/** Hands the live scene to the editor (export to Blender). */
export const SceneGrab: React.FC<{ out: NonNullable<EditorHooks['scene']> }> = ({ out }) => {
  const { scene } = useThree();
  useEffect(() => {
    out.current = scene;
    return () => {
      out.current = null;
    };
  }, [scene, out]);
  return null;
};
