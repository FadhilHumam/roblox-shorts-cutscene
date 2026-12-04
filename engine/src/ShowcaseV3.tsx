import React from 'react';
import { RobloxShortComposition } from './RobloxShortComposition';
import { CameraShot, CharacterKeyframe, RobloxShortStory } from './types/schema';

/**
 * 10 s motion test of Bayview (v3) + the new camera rig (ease, orbit, crane, roll, handheld)
 * and the blended character anims (walk -> idle, hop with anticipation, wave, dance).
 *   npx.cmd remotion render src/index.ts ShowcaseV3 out/showcase_v3.mp4 --gl=angle
 */

const k = (
  frame: number,
  position: [number, number, number],
  rotationY: number,
  anim: CharacterKeyframe['anim'],
  expression: CharacterKeyframe['expression']
): CharacterKeyframe => ({ frame, position, rotationY, anim, expression });

const cam = (
  startFrame: number,
  endFrame: number,
  fromPos: [number, number, number],
  toPos: [number, number, number],
  fromTarget: [number, number, number],
  toTarget: [number, number, number],
  fov: number,
  extra: Partial<CameraShot> = {}
): CameraShot => ({ startFrame, endFrame, fromPos, toPos, fromTarget, toTarget, fov, ...extra });

export const SHOWCASE_V3_STORY: RobloxShortStory = {
  title: 'Bayview showcase',
  fps: 30,
  durationInFrames: 300,
  width: 1080,
  height: 1920,
  envVersion: 'v3',
  scenes: [
    {
      id: 'aerial',
      location: 'town_overview',
      startFrame: 0,
      endFrame: 75,
      cameraShots: [cam(0, 75, [66, 80, 262], [52, 52, 205], [45, 0, -50], [40, 4, -40], 55, { orbit: 10, ease: 'inOut' })],
      characters: {},
    },
    {
      id: 'beach-park',
      location: 'playground',
      startFrame: 75,
      endFrame: 150,
      cameraShots: [cam(75, 150, [0, 5.5, 15], [0, 5.5, 15], [0, 5, -1], [0, 6.5, -1], 54, { orbit: 40, ease: 'inOut' })],
      characters: {
        kid_boy: [k(75, [-2.6, 0, 0.5], 0.25, 'jump', 'laugh')],
        kid_girl: [k(75, [2.6, 0, 0.5], -0.25, 'idle', 'smile'), k(95, [2.6, 0, 0.5], -0.25, 'wave', 'laugh')],
      },
    },
    {
      id: 'main-street',
      location: 'street',
      startFrame: 150,
      endFrame: 225,
      cameraShots: [cam(150, 225, [-2, 2.4, 16], [-1, 9.5, 14], [-2, 4.6, 0], [-1, 4.0, -2], 56, { ease: 'inOut' })],
      characters: {
        kid_boy: [
          k(150, [-9, 0, 0.5], Math.PI / 2, 'walk', 'smile'),
          k(196, [-2.5, 0, 0.5], Math.PI / 2, 'walk', 'smile'),
          k(197, [-2.5, 0, 0.5], 0, 'idle', 'cool'),
        ],
        kid_girl: [k(150, [2.5, 0, 0.5], -0.3, 'idle', 'smile'), k(200, [2.5, 0, 0.5], -0.3, 'point', 'shocked')],
      },
    },
    {
      id: 'crossroads-dance',
      location: 'crossroads',
      startFrame: 225,
      endFrame: 300,
      cameraShots: [cam(225, 300, [6, 4.6, 11], [2, 5.2, 9], [0, 4.4, 0], [0, 4.6, 0], 50, { roll: [-6, 3], handheld: 0.09 })],
      characters: {
        kid_boy: [k(225, [-2.6, 0, 0], 0.3, 'dance', 'laugh')],
        kid_girl: [k(225, [2.6, 0, 0], -0.3, 'celebrate', 'laugh')],
      },
    },
  ],
  captions: [],
};

export const ShowcaseV3: React.FC = () => <RobloxShortComposition story={SHOWCASE_V3_STORY} />;
