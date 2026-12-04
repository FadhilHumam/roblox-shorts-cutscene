import React, { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Shared building kit for all locations: cached procedural textures + tiny mesh helpers.
 * Everything is procedural (no external assets) and deterministic per frame.
 */

export type V3 = [number, number, number];

// ---------------------------------------------------------------------------
// Texture cache
// ---------------------------------------------------------------------------

const texCache = new Map<string, THREE.Texture>();

export function cached(key: string, make: () => THREE.Texture): THREE.Texture {
  let t = texCache.get(key);
  if (!t) {
    t = make();
    texCache.set(key, t);
  }
  return t;
}

export function canvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// HD painted textures (technique from the "Opus 5.5 Video" paint.ts): 512 px tiles, every brick / plank / tile gets
// its own colour jitter, a light top lip and a dark bottom edge, plus sparse weathering blotches, all seamless.
// Same signatures as before, so every caller got the upgrade.
// ---------------------------------------------------------------------------

const _c = new THREE.Color();
const _h = { h: 0, s: 0, l: 0 };
/** per-tile colour jitter in HSL: lightness x(1 +- dv), hue +- dh deg, saturation x(1 +- ds) */
function jitter(r: () => number, hex: string, dv = 0.1, dh = 4, ds = 0.12) {
  _c.set(hex).getHSL(_h);
  const k = (a: number) => 1 + (r() * 2 - 1) * a;
  _c.setHSL((_h.h + ((r() * 2 - 1) * dh) / 360 + 1) % 1, Math.min(1, _h.s * k(ds)), Math.min(0.97, _h.l * k(dv)));
  return `#${_c.getHexString()}`;
}
function shadeHex(hex: string, k: number) {
  _c.set(hex).getHSL(_h);
  _c.setHSL(_h.h, _h.s, Math.min(0.95, _h.l * k));
  return `#${_c.getHexString()}`;
}
function seeded(key: string) {
  let seed = 7;
  for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) % 2147483647;
  seed = seed || 1;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}
/** soft dark blotches, drawn 9x so the tile stays seamless */
function weather(ctx: CanvasRenderingContext2D, r: () => number, size: number, n: number, rgb: string, a: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * size, y = r() * size, rad = size * (0.06 + r() * 0.14);
    for (const ox of [-size, 0, size])
      for (const oy of [-size, 0, size]) {
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
        g.addColorStop(0, `rgba(${rgb},${a})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x + ox - rad, y + oy - rad, 2 * rad, 2 * rad);
      }
  }
}
/** fine grain so flat areas never read as a single printed colour */
function grain(ctx: CanvasRenderingContext2D, r: () => number, size: number, n: number, a: number) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(r() * size, r() * size, 2, 2);
  }
}
function tiled(key: string, size: number, draw: (ctx: CanvasRenderingContext2D, r: () => number) => void, rx: number, ry: number) {
  return cached(key, () => {
    const t = canvasTex(size, size, (ctx) => draw(ctx, seeded(key)), [rx, ry]);
    t.anisotropy = 8;
    return t;
  });
}

/** Classic Roblox baseplate stud tile, painted: each stud cell has its own shade, studs have a lit top. */
export function studTex(base: string, line: string, rx: number, ry = rx) {
  return tiled(`stud:${base}:${line}:${rx}:${ry}`, 512, (ctx, r) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const c = jitter(r, base, 0.05, 2, 0.06);
        ctx.fillStyle = c;
        ctx.fillRect(x * 128, y * 128, 128, 128);
        ctx.strokeStyle = line;
        ctx.lineWidth = 4;
        ctx.strokeRect(x * 128 + 2, y * 128 + 2, 124, 124);
        const cx = x * 128 + 64, cy = y * 128 + 64;
        ctx.fillStyle = shadeHex(c, 0.86);
        ctx.beginPath();
        ctx.arc(cx + 3, cy + 4, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = shadeHex(c, 1.06);
        ctx.beginPath();
        ctx.arc(cx, cy, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = line;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.ellipse(cx - 9, cy - 10, 11, 6, -0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    grain(ctx, r, 512, 2200, 0.035);
  }, rx, ry);
}

export function brickTex(base: string, mortar: string, rx: number, ry: number) {
  return tiled(`brick:${base}:${mortar}:${rx}:${ry}`, 512, (ctx, r) => {
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 16; row++)
      for (let i = 0; i < 8; i++) {
        const u = r();
        let c = jitter(r, base, 0.18, 5, 0.14);
        if (u < 0.12) c = shadeHex(c, 0.72);
        else if (u > 0.9) c = shadeHex(c, 1.18);
        const x = i * 64 + (row % 2) * 32 + 2, y = row * 32 + 2;
        for (const ox of [0, -512]) {
          ctx.fillStyle = c;
          ctx.fillRect(x + ox, y, 60, 28);
          ctx.fillStyle = 'rgba(255,240,220,0.16)';
          ctx.fillRect(x + ox + 2, y, 56, 3);
          ctx.fillStyle = 'rgba(60,30,20,0.16)';
          ctx.fillRect(x + ox + 2, y + 25, 56, 3);
        }
      }
    weather(ctx, r, 512, 8, '70,45,35', 0.12);
  }, rx, ry);
}

export function sidingTex(base: string, rx: number, ry: number) {
  return tiled(`siding:${base}:${rx}:${ry}`, 512, (ctx, r) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      const c = jitter(r, base, 0.04, 2, 0.05);
      const g = ctx.createLinearGradient(0, y, 0, y + 64);
      g.addColorStop(0, shadeHex(c, 1.06));
      g.addColorStop(1, shadeHex(c, 0.9));
      ctx.fillStyle = g;
      ctx.fillRect(0, y, 512, 64);
      ctx.fillStyle = shadeHex(c, 0.68);
      ctx.fillRect(0, y + 58, 512, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(0, y, 512, 3);
    }
    weather(ctx, r, 512, 5, '60,55,50', 0.08);
    grain(ctx, r, 512, 1500, 0.03);
  }, rx, ry);
}

export function shingleTex(base: string, rx: number, ry: number) {
  return tiled(`shingle:${base}:${rx}:${ry}`, 512, (ctx, r) => {
    ctx.fillStyle = shadeHex(base, 0.55);
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 16; row++)
      for (let i = -1; i < 9; i++) {
        const x = i * 64 + (row % 2) * 32, y = row * 32;
        const c = jitter(r, base, 0.09, 3, 0.08);
        ctx.fillStyle = c;
        ctx.strokeStyle = 'rgba(40,30,40,0.7)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 2, y);
        ctx.lineTo(x + 62, y);
        ctx.lineTo(x + 62, y + 22);
        ctx.quadraticCurveTo(x + 32, y + 36, x + 2, y + 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(x + 6, y + 3, 50, 5);
      }
    weather(ctx, r, 512, 5, '30,25,25', 0.1);
  }, rx, ry);
}

export function plankTex(base: string, rx: number, ry: number) {
  return tiled(`plank:${base}:${rx}:${ry}`, 512, (ctx, r) => {
    ctx.fillStyle = shadeHex(base, 0.6);
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 8; row++) {
      let x = -r() * 200;
      while (x < 512) {
        const len = 160 + r() * 220;
        const c = jitter(r, base, 0.1, 4, 0.1);
        for (const ox of [0, -512, 512]) {
          ctx.fillStyle = c;
          ctx.fillRect(x + ox + 2, row * 64 + 2, len - 4, 60);
          // grain lines
          ctx.strokeStyle = shadeHex(c, 0.84);
          ctx.lineWidth = 1.4;
          for (let k = 0; k < 5; k++) {
            const yy = row * 64 + 8 + k * 11 + r() * 4;
            ctx.beginPath();
            ctx.moveTo(x + ox + 6, yy);
            ctx.bezierCurveTo(x + ox + len * 0.3, yy + (r() - 0.5) * 6, x + ox + len * 0.7, yy + (r() - 0.5) * 6, x + ox + len - 6, yy);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(255,240,220,0.14)';
          ctx.fillRect(x + ox + 2, row * 64 + 2, len - 4, 4);
          // nail heads
          ctx.fillStyle = 'rgba(40,30,25,0.55)';
          ctx.fillRect(x + ox + 8, row * 64 + 28, 4, 4);
          ctx.fillRect(x + ox + len - 12, row * 64 + 28, 4, 4);
        }
        x += len;
      }
    }
    weather(ctx, r, 512, 4, '50,35,25', 0.1);
  }, rx, ry);
}

export function tileTex(base: string, line: string, rx: number, ry: number) {
  return tiled(`tile:${base}:${line}:${rx}:${ry}`, 512, (ctx, r) => {
    ctx.fillStyle = line;
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const c = jitter(r, base, 0.05, 2, 0.06);
        const g = ctx.createLinearGradient(x * 128, y * 128, x * 128 + 128, y * 128 + 128);
        g.addColorStop(0, shadeHex(c, 1.05));
        g.addColorStop(1, shadeHex(c, 0.95));
        ctx.fillStyle = g;
        ctx.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(x * 128 + 3, y * 128 + 3, 122, 4);
      }
    weather(ctx, r, 512, 4, '60,60,60', 0.06);
    grain(ctx, r, 512, 1200, 0.025);
  }, rx, ry);
}

/** Asphalt road surface: dark speckled tar with lighter worn patches (tile ~8 studs). */
export function asphaltTex(base: string, rx: number, ry: number) {
  return tiled(`asphalt:${base}:${rx}:${ry}`, 512, (ctx, r) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    weather(ctx, r, 512, 10, '255,255,255', 0.05);
    weather(ctx, r, 512, 8, '0,0,0', 0.12);
    for (let i = 0; i < 9000; i++) {
      const v = r();
      ctx.fillStyle = v < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect(r() * 512, r() * 512, 2, 2);
    }
    // a few hairline cracks
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      let x = r() * 512, y = r() * 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (r() - 0.5) * 50;
        y += (r() - 0.5) * 50;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }, rx, ry);
}

/** Paving slabs (sidewalks, plazas): offset stone courses with chipped edges. */
export function pavingTex(base: string, rx: number, ry: number) {
  return tiled(`paving:${base}:${rx}:${ry}`, 512, (ctx, r) => {
    ctx.fillStyle = shadeHex(base, 0.7);
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 4; row++)
      for (let i = -1; i < 5; i++) {
        const x = i * 128 + (row % 2) * 64, y = row * 128;
        const c = jitter(r, base, 0.07, 3, 0.08);
        for (const ox of [0, -512, 512]) {
          ctx.fillStyle = c;
          ctx.fillRect(x + ox + 3, y + 3, 122, 122);
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(x + ox + 3, y + 3, 122, 4);
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(x + ox + 3, y + 121, 122, 4);
        }
      }
    weather(ctx, r, 512, 6, '70,65,55', 0.1);
    grain(ctx, r, 512, 2500, 0.03);
  }, rx, ry);
}

/** Painted lawn: soft patches, thousands of blade strokes, a few flowers (tile ~6 studs). */
export function grassTex(base: string, rx: number, ry: number) {
  return tiled(`grass:${base}:${rx}:${ry}`, 512, (ctx, r) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = r() < 0.5 ? `${shadeHex(base, 0.86)}55` : `${shadeHex(base, 1.12)}55`;
      ctx.beginPath();
      ctx.ellipse(r() * 512, r() * 512, 30 + r() * 60, 18 + r() * 30, r() * 3, 0, 7);
      ctx.fill();
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 2600; i++) {
      const x = r() * 512, y = r() * 512, l = 5 + r() * 8;
      ctx.strokeStyle = shadeHex(base, 0.82 + r() * 0.36);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (r() - 0.5) * 4, y - l);
      ctx.stroke();
    }
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = ['#fff7d0', '#ffe066', '#ffb3c8'][i % 3];
      ctx.beginPath();
      ctx.arc(r() * 512, r() * 512, 3, 0, 7);
      ctx.fill();
    }
  }, rx, ry);
}

export interface TextLine {
  text: string;
  color?: string;
  size?: number; // px at 1024 width
  font?: string;
}

/** Canvas sign / board texture with centered text lines. */
export function textTex(
  lines: TextLine[],
  opts: { w?: number; h?: number; bg?: string; border?: string; borderWidth?: number; radius?: number } = {}
) {
  const { w = 1024, h = 256, bg = '#FFFFFF', border, borderWidth = 24, radius = 0 } = opts;
  const key = `text:${JSON.stringify(lines)}:${w}:${h}:${bg}:${border}:${borderWidth}:${radius}`;
  return cached(key, () =>
    canvasTex(w, h, (ctx) => {
      ctx.fillStyle = bg;
      if (radius) {
        ctx.beginPath();
        ctx.roundRect(0, 0, w, h, radius);
        ctx.fill();
      } else ctx.fillRect(0, 0, w, h);
      if (border) {
        ctx.strokeStyle = border;
        ctx.lineWidth = borderWidth;
        ctx.strokeRect(borderWidth / 2, borderWidth / 2, w - borderWidth, h - borderWidth);
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const total = lines.reduce((a, l) => a + (l.size ?? 80) * 1.25, 0);
      let y = h / 2 - total / 2;
      for (const l of lines) {
        const size = l.size ?? 80;
        ctx.font = l.font ?? `900 ${size}px "Segoe UI", Arial, sans-serif`;
        ctx.fillStyle = l.color ?? '#111827';
        y += (size * 1.25) / 2;
        ctx.fillText(l.text, w / 2, y);
        y += (size * 1.25) / 2;
      }
    })
  );
}

export function stripeTex(a: string, b: string, n: number) {
  return cached(`stripe:${a}:${b}:${n}`, () =>
    canvasTex(256, 64, (ctx) => {
      const sw = 256 / n;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = i % 2 ? b : a;
        ctx.fillRect(i * sw, 0, sw, 64);
      }
    })
  );
}

// ---------------------------------------------------------------------------
// Mesh helpers
// ---------------------------------------------------------------------------

export interface BoxProps {
  p?: V3;
  s: V3;
  c?: string;
  r?: V3;
  map?: THREE.Texture;
  e?: string; // emissive color
  ei?: number; // emissive intensity
  rough?: number;
  metal?: number;
  opacity?: number;
  shadow?: boolean;
  receive?: boolean;
}

export const Box: React.FC<BoxProps> = ({
  p = [0, 0, 0],
  s,
  c = '#FFFFFF',
  r,
  map,
  e,
  ei = 1,
  rough = 0.65,
  metal = 0,
  opacity,
  shadow = false,
  receive = true,
}) => (
  <mesh position={p} rotation={r} castShadow={shadow} receiveShadow={receive}>
    <boxGeometry args={s} />
    <meshStandardMaterial
      color={map ? '#FFFFFF' : c}
      map={map}
      emissive={e ?? '#000000'}
      emissiveIntensity={e ? ei : 0}
      roughness={rough}
      metalness={metal}
      transparent={opacity !== undefined}
      opacity={opacity ?? 1}
    />
  </mesh>
);

export const Cyl: React.FC<{
  p?: V3;
  r?: V3;
  rt: number;
  rb?: number;
  h: number;
  c: string;
  seg?: number;
  e?: string;
  ei?: number;
  rough?: number;
  metal?: number;
  shadow?: boolean;
}> = ({ p = [0, 0, 0], r, rt, rb, h, c, seg = 16, e, ei = 1, rough = 0.6, metal = 0, shadow = false }) => (
  <mesh position={p} rotation={r} castShadow={shadow} receiveShadow>
    <cylinderGeometry args={[rt, rb ?? rt, h, seg]} />
    <meshStandardMaterial color={c} emissive={e ?? '#000000'} emissiveIntensity={e ? ei : 0} roughness={rough} metalness={metal} />
  </mesh>
);

export const Ball: React.FC<{ p?: V3; rad: number; c: string; sc?: V3; rough?: number; e?: string; ei?: number; shadow?: boolean }> = ({
  p = [0, 0, 0],
  rad,
  c,
  sc,
  rough = 0.6,
  e,
  ei = 1,
  shadow = false,
}) => (
  <mesh position={p} scale={sc} castShadow={shadow} receiveShadow>
    <sphereGeometry args={[rad, 18, 14]} />
    <meshStandardMaterial color={c} roughness={rough} emissive={e ?? '#000000'} emissiveIntensity={e ? ei : 0} />
  </mesh>
);

/** Flat textured panel (sign, poster, board) facing +Z. */
export const Panel: React.FC<{ p?: V3; r?: V3; w: number; h: number; map: THREE.Texture; glow?: number }> = ({
  p = [0, 0, 0],
  r,
  w,
  h,
  map,
  glow = 0,
}) => (
  <mesh position={p} rotation={r}>
    <planeGeometry args={[w, h]} />
    <meshStandardMaterial map={map} emissive={glow ? '#FFFFFF' : '#000000'} emissiveMap={glow ? map : null} emissiveIntensity={glow} roughness={0.6} />
  </mesh>
);

/** Triangular prism (gable attic) — ridge along X, triangle in the ZY plane. */
export const Prism: React.FC<{ p?: V3; width: number; depth: number; height: number; c?: string; map?: THREE.Texture }> = ({
  p = [0, 0, 0],
  width,
  depth,
  height,
  c = '#FFFFFF',
  map,
}) => {
  const geo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-depth / 2, 0);
    shape.lineTo(depth / 2, 0);
    shape.lineTo(0, height);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
    g.translate(0, 0, -width / 2);
    g.rotateY(Math.PI / 2);
    return g;
  }, [width, depth, height]);
  return (
    <mesh geometry={geo} position={p} castShadow receiveShadow>
      <meshStandardMaterial color={map ? '#FFFFFF' : c} map={map} roughness={0.7} />
    </mesh>
  );
};

/** Two sloped roof slabs over a gable (ridge along X). */
export const GableRoof: React.FC<{ p?: V3; width: number; depth: number; height: number; color: string; overhang?: number }> = ({
  p = [0, 0, 0],
  width,
  depth,
  height,
  color,
  overhang = 0.8,
}) => {
  const half = depth / 2 + overhang;
  const angle = Math.atan2(height, depth / 2);
  const len = half / Math.cos(angle);
  const map = shingleTex(color, Math.round(width / 2), Math.round(len / 1.5));
  return (
    <group position={p}>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[0, height / 2 - (overhang * Math.tan(angle)) / 2 + 0.15, (s * (half - overhang)) / 2 + (s * overhang) / 2]}
          rotation={[s * angle, 0, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[width + overhang * 2, 0.3, len]} />
          <meshStandardMaterial map={map} roughness={0.8} />
        </mesh>
      ))}
      <Box p={[0, height + 0.12, 0]} s={[width + overhang * 2 + 0.05, 0.3, 0.5]} c={new THREE.Color(color).multiplyScalar(0.7).getStyle()} />
    </group>
  );
};

/** Window with trim frame, sill, cross bars, and glass that glows warm at night. */
export const Window: React.FC<{
  p: V3;
  r?: V3;
  w?: number;
  h?: number;
  trim?: string;
  night?: boolean;
  glass?: string;
  shutters?: string;
  bars?: boolean;
}> = ({ p, r, w = 2.2, h = 2.2, trim = '#F8FAFC', night = false, glass = '#7DD3FC', shutters, bars = true }) => (
  <group position={p} rotation={r}>
    <Box p={[0, 0, 0]} s={[w + 0.36, h + 0.36, 0.16]} c={trim} />
    <Box
      p={[0, 0, 0.06]}
      s={[w, h, 0.1]}
      c={night ? '#FDE68A' : glass}
      e={night ? '#FBBF24' : '#38BDF8'}
      ei={night ? 0.9 : 0.15}
      rough={0.1}
      metal={0.2}
    />
    {bars && (
      <>
        <Box p={[0, 0, 0.13]} s={[w, 0.12, 0.06]} c={trim} />
        <Box p={[0, 0, 0.13]} s={[0.12, h, 0.06]} c={trim} />
      </>
    )}
    <Box p={[0, -h / 2 - 0.22, 0.18]} s={[w + 0.6, 0.16, 0.4]} c={trim} />
    {shutters &&
      [-1, 1].map((s) => <Box key={s} p={[s * (w / 2 + 0.55), 0, 0.02]} s={[0.7, h + 0.3, 0.12]} c={shutters} />)}
  </group>
);

/** Panel door with knob; faces +Z. */
export const Door: React.FC<{ p: V3; r?: V3; w?: number; h?: number; color: string; trim?: string; glassTop?: boolean }> = ({
  p,
  r,
  w = 2.4,
  h = 4.4,
  color,
  trim = '#F8FAFC',
  glassTop = false,
}) => (
  <group position={p} rotation={r}>
    <Box p={[0, h / 2, 0]} s={[w + 0.4, h + 0.3, 0.16]} c={trim} />
    <Box p={[0, h / 2 - 0.1, 0.08]} s={[w, h, 0.14]} c={color} />
    <Box p={[0, h * 0.7, 0.17]} s={[w * 0.66, h * 0.3, 0.04]} c={glassTop ? '#BAE6FD' : new THREE.Color(color).multiplyScalar(0.85).getStyle()} />
    <Box p={[0, h * 0.28, 0.17]} s={[w * 0.66, h * 0.3, 0.04]} c={new THREE.Color(color).multiplyScalar(0.85).getStyle()} />
    <Ball p={[w * 0.36, h * 0.48, 0.24]} rad={0.13} c="#FACC15" rough={0.2} />
  </group>
);
