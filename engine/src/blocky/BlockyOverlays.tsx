// 2D pop-in graphics from the blocky-shorts engine (src/blocky/overlays.js), drawn on a canvas over the 3D picture.
// The draw functions are tuned for a 720 px wide frame, so the canvas is scaled to the real video width.
import React, { useLayoutEffect, useRef } from 'react';
// @ts-expect-error plain JS module from the blocky-shorts engine
import { drawSign, drawStamp, drawTitle, drawFloatIcon, drawBubble, drawSparkles, drawGlint, drawBurst, flash } from './overlays.js';
import { useBlockyFonts } from './BlockyWorld';

export type OverlayType = 'sign' | 'stamp' | 'title' | 'banner' | 'icon' | 'bubble' | 'sparkles' | 'glint' | 'burst' | 'flash';

export interface OverlaySpec {
  type: OverlayType;
  startFrame: number;
  /** Default: sign/stamp stay to the scene end, title 1.2 s, icon/bubble 1.2 s, flash 0.25 s. */
  endFrame?: number;
  /** sign/stamp/title/banner/bubble text ("\n" = new line). */
  text?: string;
  /** icon name (exclaim, question, interrobang, zzz, anger, heart, sweat, dots, note, dollar, star, skull, check,
   *  cross, fire, bulb, clap, clock, phone, stop, yawn, sneeze, laugh, face); sign: the crossed-out icon or 'none'. */
  icon?: string;
  color?: string;
  bg?: string;
  /** Screen point 0..1 (icon, bubble, sparkles, glint, burst; sign/stamp/banner use y only). */
  x?: number;
  y?: number;
  size?: number;
}

const BASE_W = 720;

export const BlockyOverlays: React.FC<{ specs?: OverlaySpec[]; frame: number; sceneEnd: number; width: number; height: number }> = ({
  specs, frame, sceneEnd, width, height,
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const ready = useBlockyFonts();
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!ready || !specs) return;
    const k = width / BASE_W;
    const W = BASE_W, H = height / k;
    ctx.scale(k, k);
    const t = frame / 30;
    for (const o of specs) {
      const t0 = o.startFrame / 30;
      const defEnd = o.type === 'sign' || o.type === 'stamp' ? sceneEnd : o.type === 'flash' ? o.startFrame + 8 : o.startFrame + 36;
      const end = o.endFrame ?? defEnd;
      if (frame < o.startFrame || frame >= end) continue;
      const dur = (end - o.startFrame) / 30;
      const p = { x: (o.x ?? 0.5) * W, y: (o.y ?? 0.32) * H };
      switch (o.type) {
        case 'sign': drawSign(ctx, W, H, t, t0, { text: o.text, icon: o.icon, color: o.color, bg: o.bg, y: o.y !== undefined ? o.y * H : undefined }); break;
        case 'stamp': drawStamp(ctx, W, H, t, t0, { text: o.text, color: o.color, y: o.y }); break;
        case 'title': drawTitle(ctx, W, H, t, t0, dur, { text: o.text, color: o.color, bg: o.bg, size: o.size }); break;
        case 'banner': drawTitle(ctx, W, H, t, t0, dur, { text: o.text, color: o.color, bg: o.bg, size: o.size, style: 'banner', y: o.y !== undefined ? o.y * H : undefined }); break;
        case 'icon': drawFloatIcon(ctx, t, t0, dur, p, o.icon ?? 'exclaim', o.size ?? 90); break;
        case 'bubble': drawBubble(ctx, W, H, t, t0, dur, p, o.text ?? '...', { color: o.color, bg: o.bg, size: o.size }); break;
        case 'sparkles': drawSparkles(ctx, t, t0, p, (o.size ?? 100) / 100); break;
        case 'glint': drawGlint(ctx, t, t0, p); break;
        case 'burst': drawBurst(ctx, t, t0, p, (o.size ?? 100) / 100); break;
        case 'flash': flash(ctx, W, H, 1 - (frame - o.startFrame) / Math.max(1, end - o.startFrame), o.color ?? '#ffffff'); break;
      }
    }
  });
  return <canvas ref={ref} width={width} height={height} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />;
};
