import { RENDER_FPS, STORY_FPS } from './storyTime';
import React from 'react';
import { Composition } from 'remotion';
import { RobloxShortComposition } from './RobloxShortComposition';
import { CURRENT_STORY } from './story/currentStory';
import { GALLERY_PAGES, LocationGallery, LocationGalleryV2, LocationGalleryV3, LocationGalleryV4 } from './LocationGallery';
import { ShowcaseV3, SHOWCASE_V3_STORY } from './ShowcaseV3';
import { StudioModelsCheck } from './StudioModelsCheck';
import { AnimLineup, RobloxAnimLineup } from './AnimLineup';
import { HeadCheck } from './HeadCheck';
import { FaceCheck } from './FaceCheck';
import { CastSheet } from './CastSheet';
import { PropCheck } from './PropCheck';
import { CharacterLineup, FRAMES_PER_PAGE, LINEUP_PAGES } from './CharacterLineup';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="RobloxShort"
        component={RobloxShortComposition}
        // stories are timed in 30-unit story frames; the video renders at RENDER_FPS (60) for smooth motion
        durationInFrames={Math.ceil((CURRENT_STORY.durationInFrames * RENDER_FPS) / STORY_FPS)}
        fps={RENDER_FPS}
        width={CURRENT_STORY.width}
        height={CURRENT_STORY.height}
      />
      <Composition
        id="CharacterLineup"
        component={CharacterLineup}
        durationInFrames={FRAMES_PER_PAGE * LINEUP_PAGES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="LocationGallery"
        component={LocationGallery}
        durationInFrames={GALLERY_PAGES.length}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LocationGalleryV2"
        component={LocationGalleryV2}
        durationInFrames={GALLERY_PAGES.length}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LocationGalleryV3"
        component={LocationGalleryV3}
        durationInFrames={GALLERY_PAGES.length}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition id="PropCheck" component={PropCheck} durationInFrames={60} fps={30} width={1920} height={1080} defaultProps={{ kind: 'bakery_front', label: 'TOKO ROTI' }} />
      <Composition id="CastSheet" component={CastSheet} durationInFrames={1} fps={30} width={1920} height={1080} />
      <Composition id="HeadCheck" component={HeadCheck} durationInFrames={1} fps={30} width={1920} height={1080} />
      <Composition id="FaceCheck" component={FaceCheck} durationInFrames={300} fps={30} width={1920} height={1080} defaultProps={{ id: 'alya' }} />
      <Composition id="RobloxAnimLineup" component={RobloxAnimLineup} durationInFrames={300} fps={30} width={1920} height={1080} />
      <Composition id="AnimLineup" component={AnimLineup} durationInFrames={60} fps={30} width={1920} height={1080} />
      <Composition id="StudioModelsCheck" component={StudioModelsCheck} durationInFrames={4} fps={30} width={1920} height={1080} />
      <Composition
        id="LocationGalleryV4"
        component={LocationGalleryV4}
        durationInFrames={GALLERY_PAGES.length}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ShowcaseV3"
        component={ShowcaseV3}
        durationInFrames={SHOWCASE_V3_STORY.durationInFrames}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
