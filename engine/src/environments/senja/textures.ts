import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const _c = new THREE.Color();
const _hsl = { h: 0, s: 0, l: 0 };

function jitterHex(r: () => number, hex: string, dl = 0.06, ds = 0.06, dh = 3): string {
  _c.set(hex).getHSL(_hsl);
  const h = (_hsl.h + ((r() * 2 - 1) * dh) / 360 + 1) % 1;
  const s = THREE.MathUtils.clamp(_hsl.s + (r() * 2 - 1) * ds, 0, 1);
  const l = THREE.MathUtils.clamp(_hsl.l + (r() * 2 - 1) * dl, 0.04, 0.96);
  _c.setHSL(h, s, l);
  return `#${_c.getHexString()}`;
}

function shadeHex(hex: string, factor: number): string {
  _c.set(hex).getHSL(_hsl);
  _c.setHSL(_hsl.h, _hsl.s, THREE.MathUtils.clamp(_hsl.l * factor, 0.03, 0.97));
  return `#${_c.getHexString()}`;
}

export interface TextureSet {
  grassStud: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  limestone: THREE.CanvasTexture;
  brick: THREE.CanvasTexture;
  planks: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  clockFace: THREE.CanvasTexture;
  stucco: (hex: string, repeatX?: number, repeatY?: number) => THREE.CanvasTexture;
  roofTile: (hex: string, repeatX?: number, repeatY?: number) => THREE.CanvasTexture;
  awningStripe: (c1: string, c2: string, repeatX?: number) => THREE.CanvasTexture;
  signText: (text: string, bg: string, fg: string) => THREE.CanvasTexture;
  tileChecker: (c1: string, c2: string, repeatX?: number, repeatY?: number) => THREE.CanvasTexture;
  boardText: (lines: string[], bg: string, border: string, fg: string) => THREE.CanvasTexture;
  windowSky: (isNight: boolean) => THREE.CanvasTexture;
  dispose: () => void;
}

export function createTextureSet(): TextureSet {
  const owned: THREE.CanvasTexture[] = [];
  const cache = new Map<string, THREE.CanvasTexture>();

  function makeCanvasTex(
    key: string,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, r: () => number) => void,
    repeat?: [number, number],
  ): THREE.CanvasTexture {
    const existing = cache.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    draw(ctx, mulberry32(hashKey(key)));

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat[0], repeat[1]);
    }
    tex.needsUpdate = true;
    cache.set(key, tex);
    owned.push(tex);
    return tex;
  }

  // Subtle 4x4 raised stud bevel on calm sage grass (low contrast so characters pop).
  const grassStud = makeCanvasTex(
    'grassStud',
    256,
    256,
    (ctx, r) => {
      const base = '#6BB36B';
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 256, 256);

      const cell = 64; // 4x4 cells per tile
      const pad = 18;
      const stud = cell - pad * 2;
      for (let gy = 0; gy < 4; gy++) {
        for (let gx = 0; gx < 4; gx++) {
          const x = gx * cell;
          const y = gy * cell;
          ctx.fillStyle = jitterHex(r, base, 0.02, 0.02, 2);
          ctx.fillRect(x, y, cell, cell);

          // Stud bevel: lit top/left rim, shaded bottom/right rim, gentle top cap.
          const sx = x + pad;
          const sy = y + pad;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.fillRect(sx - 2, sy - 2, stud + 4, 2);
          ctx.fillRect(sx - 2, sy - 2, 2, stud + 4);
          ctx.fillStyle = 'rgba(20, 48, 22, 0.16)';
          ctx.fillRect(sx - 2, sy + stud, stud + 4, 2);
          ctx.fillRect(sx + stud, sy - 2, 2, stud + 4);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
          ctx.fillRect(sx, sy, stud, stud);
        }
      }
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.028)' : 'rgba(18,40,18,0.032)';
        ctx.fillRect(r() * 256, r() * 256, 2, 2);
      }
    },
    [32, 32],
  );

  const asphalt = makeCanvasTex(
    'asphalt',
    256,
    256,
    (ctx, r) => {
      ctx.fillStyle = '#3A404D';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1800; i++) {
        ctx.fillStyle = r() < 0.45 ? 'rgba(255,255,255,0.045)' : 'rgba(12,15,22,0.075)';
        ctx.fillRect(r() * 256, r() * 256, 2, 2);
      }
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = 'rgba(22, 26, 34, 0.08)';
        ctx.beginPath();
        ctx.arc(r() * 256, r() * 256, 6 + r() * 14, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    [14, 2],
  );

  const limestone = makeCanvasTex(
    'limestone',
    256,
    256,
    (ctx, r) => {
      ctx.fillStyle = '#CFC5AD';
      ctx.fillRect(0, 0, 256, 256);
      const rows = 4;
      const cols = 4;
      const w = 256 / cols;
      const h = 256 / rows;
      for (let row = 0; row < rows; row++) {
        const offset = row % 2 === 1 ? w * 0.5 : 0;
        for (let col = -1; col <= cols; col++) {
          const x = col * w + offset;
          const y = row * h;
          ctx.fillStyle = jitterHex(r, '#E6DEC8', 0.045, 0.03, 2);
          ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(x + 2, y + 2, w - 4, 2);
          ctx.fillStyle = 'rgba(110,96,75,0.14)';
          ctx.fillRect(x + 2, y + h - 4, w - 4, 2);
        }
      }
      for (let i = 0; i < 360; i++) {
        ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(90,78,60,0.035)';
        ctx.fillRect(r() * 256, r() * 256, 2, 2);
      }
    },
    [8, 8],
  );

  const brick = makeCanvasTex(
    'brick',
    256,
    256,
    (ctx, r) => {
      ctx.fillStyle = '#EAE0D2';
      ctx.fillRect(0, 0, 256, 256);
      const rows = 8;
      const cols = 4;
      const bw = 256 / cols;
      const bh = 256 / rows;
      for (let row = 0; row < rows; row++) {
        const off = row % 2 === 1 ? bw * 0.5 : 0;
        for (let col = -1; col <= cols; col++) {
          const x = col * bw + off;
          const y = row * bh;
          ctx.fillStyle = jitterHex(r, '#C95D48', 0.06, 0.06, 4);
          ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(x + 2, y + 2, bw - 4, 2);
        }
      }
    },
    [4, 3],
  );

  const planks = makeCanvasTex(
    'planks',
    256,
    256,
    (ctx, r) => {
      ctx.fillStyle = '#734B30';
      ctx.fillRect(0, 0, 256, 256);
      const rows = 6;
      const ph = 256 / rows;
      for (let row = 0; row < rows; row++) {
        const y = row * ph;
        ctx.fillStyle = jitterHex(r, '#A9744F', 0.055, 0.05, 3);
        ctx.fillRect(0, y + 1, 256, ph - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        ctx.fillRect(0, y + 1, 256, 2);
        // Subtle wood grain lines
        ctx.fillStyle = 'rgba(72, 42, 22, 0.14)';
        for (let g = 0; g < 3; g++) {
          ctx.fillRect(0, y + 8 + g * 11 + r() * 4, 256, 1.5);
        }
        const joint = Math.floor(r() * 200) + 28;
        ctx.fillStyle = '#6D452B';
        ctx.fillRect(joint, y + 1, 2, ph - 2);
      }
    },
    [4, 4],
  );

  const water = makeCanvasTex(
    'water',
    256,
    256,
    (ctx, r) => {
      ctx.fillStyle = '#29A9B8';
      ctx.fillRect(0, 0, 256, 256);
      // Soft caustic wave bands wrapping cleanly at tile edges
      for (let y = 0; y < 256; y += 24) {
        ctx.strokeStyle = 'rgba(176, 244, 252, 0.28)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let x = 0; x <= 256; x += 16) {
          const wy = y + Math.sin((x / 256) * Math.PI * 4 + y * 0.08) * 4;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 24; i++) {
        const x = r() * 256;
        const y = r() * 256;
        const rad = 10 + r() * 18;
        for (const ox of [-256, 0, 256]) {
          for (const oy of [-256, 0, 256]) {
            ctx.fillStyle = 'rgba(215, 252, 255, 0.14)';
            ctx.beginPath();
            ctx.ellipse(x + ox, y + oy, rad, rad * 0.45, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    },
    [16, 2],
  );

  const clockFace = makeCanvasTex('clockFace', 256, 256, (ctx) => {
    ctx.fillStyle = '#F5A623';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#FFF9EE';
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#334155';
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const inner = i % 3 === 0 ? 82 : 90;
      const outer = 104;
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = i % 3 === 0 ? 6 : 3.5;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * inner, 128 + Math.sin(a) * inner);
      ctx.lineTo(128 + Math.cos(a) * outer, 128 + Math.sin(a) * outer);
      ctx.stroke();
    }
    ctx.fillStyle = '#F5A623';
    ctx.beginPath();
    ctx.arc(128, 128, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  const stucco = (hex: string, repeatX = 2, repeatY = 2) =>
    makeCanvasTex(
      `stucco:${hex}:${repeatX}x${repeatY}`,
      256,
      256,
      (ctx, r) => {
        ctx.fillStyle = hex;
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 1200; i++) {
          ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(40,30,20,0.035)';
          ctx.fillRect(r() * 256, r() * 256, 2 + r() * 3, 2 + r() * 3);
        }
        // Subtle horizontal plaster trowel pass
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(0, 126, 256, 4);
      },
      [repeatX, repeatY],
    );

  const roofTile = (hex: string, repeatX = 4, repeatY = 3) =>
    makeCanvasTex(
      `roofTile:${hex}:${repeatX}x${repeatY}`,
      256,
      256,
      (ctx, r) => {
        ctx.fillStyle = shadeHex(hex, 0.85);
        ctx.fillRect(0, 0, 256, 256);
        const rows = 8;
        const cols = 8;
        const tw = 256 / cols;
        const th = 256 / rows;
        for (let row = 0; row < rows; row++) {
          const y = row * th;
          const off = row % 2 === 1 ? tw * 0.5 : 0;
          for (let col = -1; col <= cols; col++) {
            const x = col * tw + off;
            ctx.fillStyle = jitterHex(r, hex, 0.05, 0.04, 3);
            ctx.fillRect(x + 1, y + 1, tw - 2, th - 3);
            ctx.fillStyle = 'rgba(255,255,255,0.14)';
            ctx.fillRect(x + 1, y + 1, tw - 2, 2);
            ctx.fillStyle = 'rgba(0,0,0,0.16)';
            ctx.fillRect(x + 1, y + th - 3, tw - 2, 2);
          }
        }
      },
      [repeatX, repeatY],
    );

  const awningStripe = (c1: string, c2: string, repeatX = 3) =>
    makeCanvasTex(
      `awning:${c1}:${c2}:${repeatX}`,
      128,
      128,
      (ctx) => {
        ctx.fillStyle = c1;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = c2;
        ctx.fillRect(0, 0, 64, 128);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(0, 118, 128, 10);
      },
      [repeatX, 1],
    );

  const signText = (text: string, bg: string, fg: string) =>
    makeCanvasTex(`sign:${text}:${bg}:${fg}`, 512, 128, (ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = fg;
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, 496, 112);
      ctx.fillStyle = fg;
      ctx.font = 'bold 54px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 256, 66, 468);
    });

  const tileChecker = (c1: string, c2: string, repeatX = 8, repeatY = 6) =>
    makeCanvasTex(
      `checker:${c1}:${c2}:${repeatX}x${repeatY}`,
      256,
      256,
      (ctx, r) => {
        ctx.fillStyle = '#B8AF9E';
        ctx.fillRect(0, 0, 256, 256);
        const s = 64;
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 4; col++) {
            const base = (row + col) % 2 === 0 ? c1 : c2;
            ctx.fillStyle = jitterHex(r, base, 0.025, 0.02, 1.5);
            ctx.fillRect(col * s + 2, row * s + 2, s - 4, s - 4);
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(col * s + 2, row * s + 2, s - 4, 2);
          }
        }
      },
      [repeatX, repeatY],
    );

  const boardText = (lines: string[], bg: string, border: string, fg: string) =>
    makeCanvasTex(`board:${lines.join('|')}:${bg}:${border}:${fg}`, 768, 384, (ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 768, 384);
      ctx.strokeStyle = border;
      ctx.lineWidth = 18;
      ctx.strokeRect(9, 9, 750, 366);
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const count = Math.max(1, lines.length);
      const step = 280 / count;
      lines.forEach((line, i) => {
        ctx.font = i === 0 ? 'bold 48px system-ui, sans-serif' : 'bold 36px system-ui, sans-serif';
        ctx.fillText(line, 384, 70 + step * (i + 0.5), 690);
      });
    });

  const windowSky = (isNight: boolean) =>
    makeCanvasTex(`winsk:${isNight}`, 256, 256, (ctx, r) => {
      const gr = ctx.createLinearGradient(0, 0, 0, 256);
      if (isNight) {
        gr.addColorStop(0, '#070E26');
        gr.addColorStop(1, '#1E2F66');
      } else {
        gr.addColorStop(0, '#46A0ED');
        gr.addColorStop(0.75, '#B7E5FF');
        gr.addColorStop(1, '#79C46F');
      }
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, 256, 256);
      if (isNight) {
        ctx.fillStyle = '#FFF9D6';
        ctx.beginPath();
        ctx.arc(190, 56, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 36; i++) ctx.fillRect(r() * 256, r() * 190, 2.5, 2.5);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        for (const [cx, cy, rad] of [
          [64, 70, 24],
          [92, 62, 30],
          [122, 72, 22],
          [184, 108, 20],
          [208, 102, 24],
        ]) {
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

  return {
    grassStud,
    asphalt,
    limestone,
    brick,
    planks,
    water,
    clockFace,
    stucco,
    roofTile,
    awningStripe,
    signText,
    tileChecker,
    boardText,
    windowSky,
    dispose: () => {
      for (const t of owned) t.dispose();
      cache.clear();
    },
  };
}
