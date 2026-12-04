import { useCurrentFrame, useVideoConfig } from 'remotion';

/**
 * Story time runs at 30 units per second: every keyframe, camera shot, caption and VFX frame in a story is in these
 * units (scripts/shorts FPS = 30). Videos render at RENDER_FPS (60) for smooth motion, so components read a
 * fractional story frame instead of the raw video frame.
 */
export const STORY_FPS = 30;
export const RENDER_FPS = 60;

export const useStoryFrame = (): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (frame * STORY_FPS) / fps;
};
