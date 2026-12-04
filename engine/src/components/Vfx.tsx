import React, { useMemo } from 'react';
import * as THREE from 'three';
import { VfxSpec } from '../types/schema';

/**
 * Effects layer (3D, inside the ThreeCanvas). Each effect is deterministic from (frame, seed), so stills and
 * renders match. Effects attach to an actor (`actor`, follows the head / feet) or sit at a stage point (`at`).
 * Which effect fits which moment is documented in SKILL.md "VFX" — pick by meaning, not by habit.
 */

type V3 = [number, number, number];
export interface ActorAnchor {
  pos: V3;
  rotY: number;
  scale: number;
}

const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---- glyph sprites drawn once on canvases (no web fonts / emoji needed in headless Chrome) ----
const glyphCache = new Map<string, THREE.Texture>();
function glyph(kind: string, color: string): THREE.Texture {
  const key = `${kind}|${color}`;
  const hit = glyphCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const outline = (draw: () => void) => {
    g.strokeStyle = '#111827';
    g.lineWidth = 14;
    draw();
    g.stroke();
    g.fillStyle = color;
    draw();
    g.fill();
  };
  if (kind === 'Z' || kind === '?' || kind === '!') {
    g.font = 'bold 104px Arial Black, Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 12;
    g.strokeStyle = '#111827';
    g.strokeText(kind, 64, 70);
    g.fillStyle = color;
    g.fillText(kind, 64, 70);
  } else if (kind === 'heart') {
    outline(() => {
      g.beginPath();
      g.moveTo(64, 108);
      g.bezierCurveTo(10, 72, 14, 18, 64, 40);
      g.bezierCurveTo(114, 18, 118, 72, 64, 108);
      g.closePath();
    });
  } else if (kind === 'star') {
    outline(() => {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? 16 : 54;
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
      }
      g.closePath();
    });
  } else if (kind === 'anger') {
    // the manga "pulsing vein" cross
    g.strokeStyle = color;
    g.lineWidth = 16;
    for (const [a, b, cx, cy] of [
      [0.2, 1.35, 44, 44],
      [1.8, 2.95, 84, 44],
      [3.35, 4.5, 84, 84],
      [4.9, 6.05, 44, 84],
    ]) {
      g.beginPath();
      g.arc(cx, cy, 26, a, b);
      g.stroke();
    }
  } else if (kind === 'drop') {
    outline(() => {
      g.beginPath();
      g.moveTo(64, 14);
      g.bezierCurveTo(64, 14, 100, 66, 100, 84);
      g.arc(64, 84, 36, 0, Math.PI);
      g.bezierCurveTo(28, 66, 64, 14, 64, 14);
      g.closePath();
    });
  } else {
    // soft round puff (dust / smoke)
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, color);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  glyphCache.set(key, t);
  return t;
}

const Sprite: React.FC<{ tex: THREE.Texture; p: V3; s: number; o?: number; rot?: number }> = ({ tex, p, s, o = 1, rot = 0 }) => (
  <sprite position={p} scale={[s, s, s]}>
    <spriteMaterial map={tex} transparent opacity={o} depthWrite={false} rotation={rot} />
  </sprite>
);

const DEFAULT_COLOR: Record<string, string> = {
  shockwave: '#FFF7D6', impact: '#FDE047', sparkle: '#FDE68A', zzz: '#E0F2FE', tears: '#60A5FA', sweat: '#7DD3FC',
  anger: '#EF4444', hearts: '#F472B6', question: '#FACC15', exclaim: '#F87171', dust: '#D6D3D1', smoke: '#57534E',
  confetti: '#F43F5E', paper: '#F8FAFC', money: '#4ADE80', glow: '#FDE047',
};

/** One effect at its anchor; `f` = frames since the effect started, `life` = its length in frames. */
const Effect: React.FC<{ spec: VfxSpec; f: number; life: number; base: V3; rotY: number; scale: number }> = ({
  spec,
  f,
  life,
  base,
  rotY,
  scale,
}) => {
  const color = spec.color ?? DEFAULT_COLOR[spec.type] ?? '#FFFFFF';
  const k = spec.scale ?? 1;
  const seed = spec.seed ?? 1;
  const t = f / 30;
  const n = spec.count;
  const [bx, by, bz] = base;
  const head = by + 4.4 * scale;
  const fwd: V3 = [Math.sin(rotY), 0, Math.cos(rotY)]; // the way the actor faces
  const side: V3 = [Math.cos(rotY), 0, -Math.sin(rotY)];
  const fade = Math.min(1, f / 4, (life - f) / 6);

  switch (spec.type) {
    case 'shockwave': {
      // expanding ring that faces the camera, repeats every 0.6 s while active
      const ph = (f % 18) / 18;
      const r = (0.6 + ph * 3.2) * k;
      return (
        <sprite position={[bx, spec.actor ? head : by, bz]} scale={[r * 2, r * 2, 1]}>
          <spriteMaterial map={ringTex()} transparent opacity={(1 - ph) * 0.9 * fade} depthWrite={false} color={color} />
        </sprite>
      );
    }
    case 'impact': {
      // sharp sparks bursting out once (hit, slam, landing a punch)
      const cnt = n ?? 10;
      const ph = Math.min(1, f / 10);
      return (
        <group position={[bx, spec.actor ? by + 3.2 * scale : by, bz]}>
          {Array.from({ length: cnt }, (_, i) => {
            const a = (i / cnt) * Math.PI * 2 + rand(seed + i) * 0.4;
            const d = (0.4 + ph * 2.4) * k;
            return (
              <mesh key={i} position={[Math.cos(a) * d, Math.sin(a) * d, 0]} rotation={[0, 0, a]}>
                <boxGeometry args={[0.7 * (1 - ph) * k + 0.05, 0.12 * k, 0.12 * k]} />
                <meshBasicMaterial color={color} transparent opacity={1 - ph} />
              </mesh>
            );
          })}
        </group>
      );
    }
    case 'sparkle':
    case 'glow': {
      // twinkling stars around the anchor (magic, rich, "new!", a reveal)
      const cnt = n ?? (spec.type === 'glow' ? 6 : 10);
      return (
        <group position={[bx, spec.actor ? by + 2.6 * scale : by, bz]}>
          {Array.from({ length: cnt }, (_, i) => {
            const a = rand(seed + i) * Math.PI * 2;
            const r = (1.2 + rand(seed + i * 3) * 1.6) * k;
            const y = (rand(seed + i * 5) * 4 - 1.2) * k + Math.sin(t * 2 + i) * 0.2;
            const tw = Math.max(0, Math.sin(t * 6 + i * 1.7));
            return <Sprite key={i} tex={glyph('star', color)} p={[Math.cos(a) * r, y, Math.sin(a) * r]} s={(0.25 + tw * 0.45) * k} o={fade} />;
          })}
        </group>
      );
    }
    case 'zzz': {
      return (
        <group position={[bx + side[0] * 0.6, head + 0.4, bz + side[2] * 0.6]}>
          {[0, 1, 2].map((i) => {
            const ph = ((t * 0.7 + i / 3) % 1);
            return <Sprite key={i} tex={glyph('Z', color)} p={[ph * 0.9, ph * 2.2, 0]} s={(0.35 + ph * 0.5) * k} o={Math.sin(ph * Math.PI) * fade} />;
          })}
        </group>
      );
    }
    case 'tears': {
      // real 3D tears (no sprites): a wet streak down each cheek + glossy drops that slide down the face, then fall
      const cnt = n ?? 3;
      const water = { color: '#BFE6FF', roughness: 0.05, metalness: 0.15, transparent: true, emissive: '#5AAFE8' };
      const ry = Math.atan2(fwd[0], fwd[2]);
      return (
        <group position={[bx, head, bz]} rotation={[0, ry, 0]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[0.26 * s * scale, 0.08 * scale, 0.66 * scale]}>
              {/* wet streak on the cheek */}
              <mesh position={[0, -0.26 * scale, 0.01]}>
                <boxGeometry args={[0.07 * scale, 0.5 * scale, 0.01]} />
                <meshStandardMaterial {...water} opacity={0.55 * fade} emissiveIntensity={0.25} />
              </mesh>
              {Array.from({ length: cnt }, (_, i) => {
                const ph = (t * 0.9 + i / cnt + (s > 0 ? 0.37 : 0)) % 1;
                // slide down the cheek (0..0.6), then drip off the chin and fall with gravity
                const y = ph < 0.6 ? -ph * 0.9 : -0.54 - ((ph - 0.6) / 0.4) ** 2 * 2.2;
                const z = ph < 0.6 ? 0.02 : 0.02 + (ph - 0.6) * 0.5;
                const stretch = ph < 0.6 ? 1.3 : 1.7;
                return (
                  <mesh key={i} position={[0, y * scale, z * scale]} scale={[1, stretch, 1]}>
                    <sphereGeometry args={[0.065 * k * scale, 12, 10]} />
                    <meshStandardMaterial {...water} opacity={0.9 * fade * (ph < 0.6 ? 1 : 1 - (ph - 0.6) / 0.4)} emissiveIntensity={0.35} />
                  </mesh>
                );
              })}
            </group>
          ))}
        </group>
      );
    }
    case 'sweat': {
      // one nervous drop sliding down the side of the head, repeating
      const ph = (t * 0.9) % 1;
      return (
        <Sprite
          tex={glyph('drop', color)}
          p={[bx + side[0] * 0.75 * scale + fwd[0] * 0.3, head + 0.45 * scale - ph * 0.9 * scale, bz + side[2] * 0.75 * scale + fwd[2] * 0.3]}
          s={0.32 * k * scale}
          o={Math.min(1, (1 - ph) * 2) * fade}
        />
      );
    }
    case 'anger': {
      const pulse = 1 + Math.max(0, Math.sin(t * 9)) * 0.25;
      return (
        <Sprite
          tex={glyph('anger', color)}
          p={[bx - side[0] * 0.7 * scale, head + 0.75 * scale, bz - side[2] * 0.7 * scale]}
          s={0.65 * k * pulse * scale}
          o={fade}
        />
      );
    }
    case 'question':
    case 'exclaim': {
      // pops in with a small overshoot, bobs above the head
      const pop = f < 6 ? 1.3 * Math.sin((f / 6) * Math.PI * 0.5) : 1 + Math.sin(t * 5) * 0.05;
      return (
        <Sprite
          tex={glyph(spec.type === 'question' ? '?' : '!', color)}
          p={[bx, head + 1.25 * scale + Math.sin(t * 3) * 0.08, bz]}
          s={0.9 * k * pop * scale}
          o={fade}
        />
      );
    }
    case 'hearts': {
      const cnt = n ?? 5;
      return (
        <group position={[bx, head, bz]}>
          {Array.from({ length: cnt }, (_, i) => {
            const ph = (t * 0.5 + i / cnt) % 1;
            const x = (rand(seed + i) - 0.5) * 2.2 * k + Math.sin(t * 3 + i) * 0.2;
            return <Sprite key={i} tex={glyph('heart', color)} p={[x, ph * 2.6, 0]} s={(0.3 + rand(seed + i * 2) * 0.25) * k} o={Math.sin(ph * Math.PI) * fade} />;
          })}
        </group>
      );
    }
    case 'dust':
    case 'smoke': {
      // dust: low puffs that spread at the feet; smoke: puffs that rise and grow
      const cnt = n ?? 8;
      const rise = spec.type === 'smoke';
      return (
        <group position={[bx, by + 0.2, bz]}>
          {Array.from({ length: cnt }, (_, i) => {
            const ph = rise ? (t * 0.45 + i / cnt) % 1 : Math.min(1, (f + i) / 22);
            const a = rand(seed + i) * Math.PI * 2;
            const d = (rise ? 0.3 + ph * 0.6 : 0.5 + ph * 2.2) * k;
            return (
              <Sprite
                key={i}
                tex={glyph('puff', color)}
                p={[Math.cos(a) * d, rise ? ph * 4 * k : 0.3 + ph * 0.5, Math.sin(a) * d]}
                s={(rise ? 1 + ph * 2.2 : 0.9 + ph * 1.4) * k}
                o={(rise ? Math.sin(ph * Math.PI) * 0.8 : (1 - ph) * 0.85) * fade}
              />
            );
          })}
        </group>
      );
    }
    case 'confetti':
    case 'paper':
    case 'money': {
      // flat pieces tumbling down (confetti) or blown sideways (paper / money, `dir` = travel direction)
      const cnt = n ?? (spec.type === 'confetti' ? 40 : 14);
      const palette = spec.type === 'confetti' ? ['#F43F5E', '#FACC15', '#22C55E', '#3B82F6', '#A855F7', '#FB923C'] : [color];
      const dir = spec.dir ?? [1, 0, 0];
      const area = 6 * k;
      return (
        <group position={[bx, by, bz]}>
          {Array.from({ length: cnt }, (_, i) => {
            const r0 = rand(seed + i);
            const r1 = rand(seed + i * 7);
            const ph = (t * (spec.type === 'confetti' ? 0.35 : 0.6) + r0) % 1;
            const sx = (r1 - 0.5) * area;
            const sz = (rand(seed + i * 11) - 0.5) * area * 0.6;
            const pos: V3 =
              spec.type === 'confetti'
                ? [sx + Math.sin(t * 3 + i) * 0.4, 9 * k - ph * 9 * k, sz]
                : [sx * 0.3 + dir[0] * (ph - 0.5) * 14 * k, 1 + r0 * 5 * k + Math.sin(t * 4 + i) * 0.5, sz * 0.5 + dir[2] * (ph - 0.5) * 14 * k];
            const w = spec.type === 'money' ? 0.55 : spec.type === 'paper' ? 0.5 : 0.22;
            const h = spec.type === 'money' ? 0.28 : spec.type === 'paper' ? 0.68 : 0.12;
            return (
              <mesh key={i} position={pos} rotation={[t * (3 + r0 * 4) + i, t * (2 + r1 * 3), i]}>
                <planeGeometry args={[w * k, h * k]} />
                <meshStandardMaterial color={palette[i % palette.length]} side={THREE.DoubleSide} transparent opacity={fade} />
              </mesh>
            );
          })}
        </group>
      );
    }
    default:
      return null;
  }
};

let ring: THREE.Texture | null = null;
function ringTex() {
  if (ring) return ring;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.strokeStyle = '#FFFFFF';
  g.lineWidth = 14;
  g.shadowColor = '#FFFFFF';
  g.shadowBlur = 18;
  g.beginPath();
  g.arc(128, 128, 104, 0, Math.PI * 2);
  g.stroke();
  ring = new THREE.CanvasTexture(c);
  return ring;
}

export const VfxLayer: React.FC<{
  specs?: VfxSpec[];
  frame: number;
  actorAt: (id: string) => ActorAnchor | null;
}> = ({ specs, frame, actorAt }) => {
  const live = useMemo(() => specs ?? [], [specs]);
  return (
    <>
      {live.map((s, i) => {
        if (frame < s.startFrame || frame >= s.endFrame || SCREEN_VFX.has(s.type)) return null;
        const a = s.actor ? actorAt(s.actor) : null;
        if (s.actor && !a) return null;
        const base: V3 = a ? a.pos : s.at ?? [0, 0, 0];
        return (
          <Effect
            key={i}
            spec={{ ...s, seed: s.seed ?? i + 1 }}
            f={frame - s.startFrame}
            life={s.endFrame - s.startFrame}
            base={base}
            rotY={a?.rotY ?? 0}
            scale={a?.scale ?? 1}
          />
        );
      })}
    </>
  );
};

/** Effects drawn over the picture (2D) instead of in the 3D world. */
export const SCREEN_VFX = new Set(['speed_lines', 'flash']);

export const ScreenVfx: React.FC<{ specs?: VfxSpec[]; frame: number; width: number; height: number }> = ({
  specs,
  frame,
  width,
  height,
}) => (
  <>
    {(specs ?? []).map((s, i) => {
      if (frame < s.startFrame || frame >= s.endFrame || !SCREEN_VFX.has(s.type)) return null;
      const f = frame - s.startFrame;
      if (s.type === 'flash') {
        const o = Math.max(0, 1 - f / 6) * 0.85;
        return <div key={i} style={{ position: 'absolute', inset: 0, background: s.color ?? '#FFFFFF', opacity: o }} />;
      }
      // speed_lines: anime focus lines converging on the centre, redrawn every 2 frames for jitter
      const cnt = s.count ?? 46;
      const cx = width / 2;
      const cy = height * 0.42;
      const R = Math.hypot(width, height);
      const step = Math.floor(f / 2);
      return (
        <svg key={i} width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
          {Array.from({ length: cnt }, (_, j) => {
            const a = (j / cnt) * Math.PI * 2 + rand(j * 13 + step) * 0.12;
            const inner = R * (0.26 + rand(j + step * 7) * 0.12);
            const w = 3 + rand(j * 3 + step) * 9;
            const p = (r: number, da: number) => `${cx + Math.cos(a + da) * r},${cy + Math.sin(a + da) * r}`;
            return (
              <polygon
                key={j}
                points={`${p(inner, 0)} ${p(R, w / R * 6)} ${p(R, -w / R * 6)}`}
                fill={s.color ?? '#FFFFFF'}
                opacity={0.75}
              />
            );
          })}
        </svg>
      );
    })}
  </>
);
