import { ROBLOX_CAST } from './characters/robloxCast';
import React from 'react';
import { RobloxShortComposition } from './RobloxShortComposition';
import { cameraFor, LOCATION_INFO, LocationId, HouseVariantId } from './environments/locations';
import { CharacterKeyframe, EnvVersion, RobloxShortStory, SceneSegment } from './types/schema';

/**
 * One frame per location page (1080×1920), rendered through the real short composition
 * with each location's default camera and two sample actors for scale.
 *   npx.cmd remotion render src/index.ts LocationGallery out/locations --sequence --image-format=png --gl=angle
 */

interface Page {
  location: LocationId;
  variant?: HouseVariantId;
  night?: boolean;
  label?: string;
}

export const GALLERY_PAGES: Page[] = [
  { location: 'town_overview' },
  { location: 'street' },
  { location: 'crossroads' },
  { location: 'school_exterior' },
  { location: 'house', variant: 'blue' },
  { location: 'house', variant: 'yellow' },
  { location: 'house', variant: 'red' },
  { location: 'house', variant: 'white' },
  { location: 'house', variant: 'green' },
  { location: 'shop' },
  { location: 'playground' },
  { location: 'classroom' },
  { location: 'hallway' },
  { location: 'living_room', variant: 'blue' },
  { location: 'kitchen', variant: 'yellow' },
  { location: 'bedroom', variant: 'red' },
  { location: 'street', night: true, label: 'Main Street (night)' },
  { location: 'house', variant: 'blue', night: true, label: 'Blue house (night)' },
  { location: 'bedroom', variant: 'blue', night: true, label: 'Bedroom (night)' },
];

const kf = (pos: [number, number, number], ry: number, expression: CharacterKeyframe['expression']): CharacterKeyframe[] => [
  { frame: 0, position: pos, rotationY: ry, anim: 'idle', expression },
];

const STUDIO_IDS = Object.keys(ROBLOX_CAST);

const buildScenes = (envVersion: EnvVersion): SceneSegment[] =>
  GALLERY_PAGES.map((pg, i) => {
    const cam = cameraFor(pg.location, envVersion);
    return {
      id: `gallery-${envVersion}-${i}`,
      location: pg.location,
      variant: pg.variant,
      isNight: pg.night,
      envVersion,
      startFrame: i,
      endFrame: i + 1,
      cameraShots: [
        {
          startFrame: i,
          endFrame: i + 1,
          fromPos: cam.pos,
          toPos: cam.pos,
          fromTarget: cam.target,
          toTarget: cam.target,
          fov: cam.fov,
        },
      ],
      characters:
        pg.location === 'town_overview'
          ? {}
          : envVersion === 'v4'
          ? // v4 shows the Studio-imported cast (robloxCast.ts), a different pair on every page
            {
              [STUDIO_IDS[(2 * i) % STUDIO_IDS.length]]: kf([-2.4, 0, 1], 0.2, 'smile'),
              [STUDIO_IDS[(2 * i + 1) % STUDIO_IDS.length]]: kf([2.4, 0, 1], -0.2, 'laugh'),
            }
          : { kid_boy: kf([-2.2, 0, 1], 0.2, 'smile'), kid_girl: kf([2.2, 0, 1], -0.2, 'laugh') },
    };
  });

const makeStory = (title: string, envVersion: EnvVersion): RobloxShortStory => ({
  title,
  fps: 30,
  durationInFrames: GALLERY_PAGES.length,
  width: 1080,
  height: 1920,
  envVersion,
  scenes: buildScenes(envVersion),
  captions: GALLERY_PAGES.map((pg, i) => ({
    startFrame: i,
    endFrame: i,
    text:
      (envVersion !== 'v1' ? `[${envVersion}] ` : '') +
      (pg.label ??
        ((pg.variant && pg.location === 'house' ? `${pg.variant} house` : LOCATION_INFO[pg.location].label) +
          (pg.variant && pg.location !== 'house' ? ` (${pg.variant})` : ''))),
  })),
});

export const GALLERY_STORY: RobloxShortStory = makeStory('Location gallery', 'v1');
export const GALLERY_V2_STORY: RobloxShortStory = makeStory('Location gallery v2', 'v2');

export const LocationGallery: React.FC = () => <RobloxShortComposition story={GALLERY_STORY} />;
export const LocationGalleryV2: React.FC = () => <RobloxShortComposition story={GALLERY_V2_STORY} />;
export const GALLERY_V3_STORY: RobloxShortStory = makeStory('Location gallery v3', 'v3');
export const LocationGalleryV3: React.FC = () => <RobloxShortComposition story={GALLERY_V3_STORY} />;
export const GALLERY_V4_STORY: RobloxShortStory = makeStory('Location gallery v4', 'v4');
export const LocationGalleryV4: React.FC = () => <RobloxShortComposition story={GALLERY_V4_STORY} />;
