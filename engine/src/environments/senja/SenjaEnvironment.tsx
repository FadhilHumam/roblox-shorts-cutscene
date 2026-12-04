import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useStoryFrame } from '../../storyTime';
import type { BuiltProceduralMap, MapMood } from './buildSenjaTerrace';
import { BACKUP_LOCATIONS, BackupLocationId, loadBackupLocation } from './index';

/**
 * ENV_VERSION = "senja": the Senja world (17 locations, from F:/.AI/ShortRoblox/Backup/senja_terrace) in the engine.
 * Each location's stage is the spot where its builder placed an R6 scale reference (hidden here), in front of the
 * location's camera spot; the world is turned so the stage sits at the origin and the camera side is +Z, like every
 * other location. Ambient animation (traffic, clouds, windmill, water) is driven by the story frame.
 */
export const isSenjaLocation = (l: string): l is BackupLocationId => BACKUP_LOCATIONS.some((b) => b.id === l);

/** Per-location corrections, world axes: `fwd` = the way the default camera looks, `shift` = stage move. */
const FIX: Partial<Record<BackupLocationId, { fwd?: [number, number]; shift?: [number, number] }>> = {
  // the avenue runs along Z; the spot's diagonal put the default camera under the shop awnings
  downtown: { fwd: [0, -1], shift: [-2.5, 0] },
};

type Built = { map: BuiltProceduralMap; p: THREE.Vector3; yaw: number };

function build(location: BackupLocationId): Built {
  const { entry, map } = loadBackupLocation(location, null, null);
  const spot = map.spots.find((s) => s.id === entry.defaultSpot) ?? map.spots[0];
  const fix = FIX[location];
  const fwd = fix?.fwd
    ? new THREE.Vector3(fix.fwd[0], 0, fix.fwd[1]).normalize()
    : new THREE.Vector3(spot.target[0] - spot.pos[0], 0, spot.target[2] - spot.pos[2]).normalize();
  const probe = new THREE.Vector3(spot.pos[0], 0, spot.pos[2]).addScaledVector(fwd, 18);
  // the builder's R6 scale references mark where actors stand; pick the one in front of this location's camera
  const refs: THREE.Object3D[] = [];
  map.root.traverse((o) => o.name === 'R6ScaleRef' && refs.push(o));
  for (const r of refs) r.visible = false;
  let p = probe.clone();
  let best = 25;
  for (const r of refs) {
    const d = Math.hypot(r.position.x - probe.x, r.position.z - probe.z);
    if (d < best) [best, p] = [d, r.position.clone()];
  }
  if (best === 25) {
    // no reference near: stand on whatever is below the probe point
    map.root.updateMatrixWorld(true);
    const hit = new THREE.Raycaster(new THREE.Vector3(probe.x, 200, probe.z), new THREE.Vector3(0, -1, 0))
      .intersectObject(map.root, true)
      .find((h) => h.object.visible);
    p.y = hit ? hit.point.y : 0;
  }
  if (fix?.shift) p.add(new THREE.Vector3(fix.shift[0], 0, fix.shift[1]));
  // stage local -Z looks the way the location's camera looks
  return { map, p, yaw: Math.atan2(-fwd.x, -fwd.z) };
}

export const SenjaEnvironment: React.FC<{ location: BackupLocationId; mood: MapMood }> = ({ location, mood }) => {
  const frame = useStoryFrame();
  // one build per mounted location (the editor shows two players: a three.js object can only have one parent)
  const b = useMemo(() => build(location), [location]);
  useEffect(() => () => b.map.dispose(), [b]);
  useMemo(() => b.map.setMood(mood), [b, mood]);
  b.map.update(1 / 30, frame / 30);
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -b.yaw);
  const pos = b.p.clone().applyQuaternion(q).multiplyScalar(-1);
  return (
    <group rotation={[0, -b.yaw, 0]} position={[pos.x, pos.y, pos.z]}>
      <primitive object={b.map.root} />
    </group>
  );
};
