// Props from the blocky-shorts engine (src/blocky/props.js): hand-held items (b_phone, b_book...) and scene
// objects / animals (b_dog, b_chicken, b_car, b_sign...). Built once per mount, scaled to R6 size.
import React, { useMemo } from 'react';
// @ts-expect-error plain JS module from the blocky-shorts engine
import { makeProp } from './props.js';
import { BLOCKY_SCALE, useBlockyFonts } from './BlockyWorld';

export const BLOCKY_HELD = ['phone', 'book', 'paper', 'cup', 'pizza', 'trophy', 'money', 'gavel', 'mic', 'balloon', 'sword', 'pepper', 'bulb'] as const;
export const BLOCKY_OBJECTS = [
  'cake', 'alarm', 'laptop', 'sign', 'box', 'ball', 'car', 'chicken', 'rooster', 'dog', 'cat', 'tv', 'table', 'chair',
  'podium', 'bed', 'tree', 'rock',
] as const;
export type BlockyHeldId = `b_${(typeof BLOCKY_HELD)[number]}`;
export type BlockyObjectId = `b_${(typeof BLOCKY_HELD)[number] | (typeof BLOCKY_OBJECTS)[number]}`;
export const isBlockyProp = (p: string | undefined): p is BlockyObjectId => !!p && p.startsWith('b_');

type Built = { obj: import('three').Object3D; hold?: { pos: number[]; rot: number[] }; update?: (t: number) => void };

/** One blocky prop. hand: place it in a hand with the prop's own grip (inside an R6 arm group, at the hand). */
export const BlockyProp: React.FC<{ id: BlockyObjectId; t: number; hand?: boolean; opts?: Record<string, unknown>; scale?: number }> = ({
  id, t, hand = false, opts, scale = 1,
}) => {
  const ready = useBlockyFonts();
  const built = useMemo(() => (ready ? (makeProp(id.slice(2), opts ?? {}) as Built | null) : null), [ready, id, JSON.stringify(opts ?? {})]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!built) return null;
  built.update?.(t);
  const g = hand ? built.hold ?? { pos: [0, 0, 0.4], rot: [0, 0, 0] } : { pos: [0, 0, 0], rot: [0, 0, 0] };
  return (
    <group scale={BLOCKY_SCALE * scale}>
      <group position={g.pos as [number, number, number]} rotation={g.rot as [number, number, number]}>
        <primitive object={built.obj} />
      </group>
    </group>
  );
};
