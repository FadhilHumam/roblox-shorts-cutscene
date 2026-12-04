import { useStoryFrame } from '../storyTime';
import { applyRobloxClip, clipLength, clipStride, GAIT_CLIP, isRobloxAnim } from '../anims/robloxClip';
import { animateStudioFace, mouthPath } from '../characters/StudioFace';
import { faceFor, LEFT_LIMB, RigPart, RIGHT_LIMB, TemplatePart, TORSO, useRobloxTexture, useStudioRig } from '../characters/RobloxBody';
import { loadObjRaw, StudioModel } from '../environments/v4/StudioModel';
import { PolaroidMesh } from '../environments/town/props';
import { BannerRoll, Bouquet, CoinsTwo, FriesBox, SingleFry, PaperFlower, PetitionBook, ReceiptRoll, SchoolBag, SoccerBall, WalletOpen } from '../environments/town/romcomProps';
import { DrinkGlass, Handbag, PhoneMode, PhoneScreen, SnackBag } from '../environments/town/partyProps';
import { BigLeaf, BlanketHeld, SketchPaper } from '../environments/town/islandProps';
import { PrizeApron, PrizeTicket, RaffleBox, StarBackpack } from '../environments/town/raffleProps';
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';

import { HairSystem } from './HairSystem';
import { AnimationMode, ExpressionId, PropId } from '../types/schema';
import { applyBlockyAction, blockyFace, isBlockyAnim } from '../blocky/r6pose';
import { BlockyProp, isBlockyProp } from '../blocky/BlockyProps';
import {
  CHARACTER_PRESETS,
  CharacterLook,
  normalizeAccessories,
  resolveColor,
  resolveHairColors,
  resolveSkin,
} from '../characters/look';
import { createJeansTexture, createSleeveTexture, createTopTexture, shade, sleeveColorFor } from '../characters/clothing';
import { FacialHairMesh, HeadAccessory } from '../characters/Accessories';
import { AlohaSleeve, AlohaTorso, Apron, Cloak, FlowerLei, HairFlower, Helmet, Hood, Tabard, HoodieSleeve, HoodieTorso, TrouserLeg } from '../characters/Costume';

interface R6CharacterProps {
  /** Full look from the character constructor (see src/characters/look.ts). */
  look?: CharacterLook;
  scaleOverride?: number;
  position: [number, number, number];
  rotationY: number;
  rotationX?: number;
  rotationZ?: number;
  anim: AnimationMode;
  /** Anim active before the latest switch; cross-faded out while `blend` goes 0 -> 1. */
  prevAnim?: AnimationMode;
  blend?: number;
  /** Studs walked so far along the current gait segment; drives the leg cycle so feet match the ground. */
  gaitDistance?: number;
  /** Prop size multiplier (1 = normal). */
  propScale?: number;
  /** Hand-made pose offsets for this moment, in degrees (keyframe `pose`). */
  poseAdd?: Record<string, number>;
  /** Arm aim points in this actor's own space (keyframe `reach`): the arm points its hand at them. */
  aim?: { r?: [number, number, number]; l?: [number, number, number] };
  /** Seconds since the current anim started and its 0..1 progress (one-shot blocky actions: bow, jump, yawn...). */
  animTime?: number;
  animU?: number;
  expression: ExpressionId;
  prop?: PropId;
  /** Story actor id: seeds the animated face (blink / eye darts) so two actors never blink together. */
  actorId?: string;
  /** Eye target in this actor's own view, [-1..1 right/left, -1..1 down/up] (keyframe `look`); none = idle darts. */
  gaze?: [number, number];
}

interface FaceExtras {
  freckles?: boolean;
  blush?: boolean;
  stubble?: string;
}

function createFaceTexture(skinColor: string, expression: ExpressionId, extras: FaceExtras = {}): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.52;

  if (extras.stubble) {
    ctx.fillStyle = extras.stubble;
    ctx.globalAlpha = 0.45;
    let sd = 7;
    const rnd = () => {
      sd = (sd * 16807) % 2147483647;
      return (sd - 1) / 2147483646;
    };
    for (let i = 0; i < 900; i++) {
      const a = rnd() * Math.PI;
      const r = Math.sqrt(rnd());
      const x = cx + Math.cos(a) * r * 190;
      const y = cy + 70 + Math.sin(a) * r * 150;
      if (Math.abs(x - cx) < 70 && y < cy + 110) continue; // keep the mouth clear
      ctx.fillRect(x, y, 3, 3);
    }
    ctx.globalAlpha = 1;
  }
  if (extras.blush) {
    ctx.fillStyle = '#F472B6';
    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    ctx.ellipse(cx - 118, cy + 22, 34, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 118, cy + 22, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (extras.freckles) {
    ctx.fillStyle = '#9A5B34';
    ctx.globalAlpha = 0.7;
    const dots = [[-128, 14], [-110, 26], [-96, 10], [-120, 36], [-90, 30], [128, 14], [110, 26], [96, 10], [120, 36], [90, 30]];
    for (const [dx, dy] of dots) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = '#141414';
  ctx.strokeStyle = '#141414';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (expression === 'sleeping') {
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx - 72, cy - 22, 30, 0.15 * Math.PI, 0.85 * Math.PI, false);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx + 72, cy - 22, 30, 0.15 * Math.PI, 0.85 * Math.PI, false);
    ctx.stroke();

    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 52);
    ctx.lineTo(cx + 28, cy + 52);
    ctx.stroke();
  } else if (expression === 'shocked' || expression === 'panic') {
    // Expressive Roblox terror/shock face like ref_1_t25
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.ellipse(cx - 70, cy - 34, 34, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx + 70, cy - 34, 34, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Constricted pupils
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.ellipse(cx - 70, cy - 34, 11, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 70, cy - 34, 11, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Raised worried eyebrows
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(cx - 108, cy - 88);
    ctx.lineTo(cx - 38, cy - 102);
    ctx.moveTo(cx + 108, cy - 88);
    ctx.lineTo(cx + 38, cy - 102);
    ctx.stroke();

    // Tall gasping mouth with white teeth bar like ref_1_t25
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(cx - 48, cy + 20, 96, 86, 24);
    ctx.fill();
    ctx.lineWidth = 13;
    ctx.stroke();
  } else if (expression === 'angry') {
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(cx - 105, cy - 84);
    ctx.lineTo(cx - 32, cy - 52);
    ctx.moveTo(cx + 105, cy - 84);
    ctx.lineTo(cx + 32, cy - 52);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx - 68, cy - 26, 20, 28, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 68, cy - 26, 20, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(cx, cy + 88, 52, 1.2 * Math.PI, 1.8 * Math.PI, false);
    ctx.stroke();
  } else if (expression === 'cool') {
    // Worried/smirk face with expressive brows like ref_5_t2
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(cx - 102, cy - 78);
    ctx.lineTo(cx - 40, cy - 92);
    ctx.moveTo(cx + 102, cy - 78);
    ctx.lineTo(cx + 40, cy - 92);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx - 66, cy - 32, 20, 28, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 66, cy - 32, 20, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.roundRect(cx - 64, cy + 24, 128, 54, 22);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 60, cy + 51);
    ctx.lineTo(cx + 60, cy + 51);
    ctx.stroke();
  } else if (expression === 'laugh') {
    // Happy curved-eye laugh like ref_5_t20
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx - 66, cy - 24, 28, 1.1 * Math.PI, 1.9 * Math.PI, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 66, cy - 24, 28, 1.1 * Math.PI, 1.9 * Math.PI, false);
    ctx.stroke();

    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.arc(cx, cy + 20, 68, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 58, cy + 20, 116, 20);
  } else if (expression === 'deadpan') {
    // Tired/unimpressed eyes like ref_3_t2 & ref_4_t2
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(cx - 100, cy - 42);
    ctx.lineTo(cx - 34, cy - 42);
    ctx.moveTo(cx + 34, cy - 42);
    ctx.lineTo(cx + 100, cy - 42);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx - 66, cy - 22, 16, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 66, cy - 22, 16, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx - 52, cy + 48);
    ctx.lineTo(cx + 52, cy + 48);
    ctx.stroke();
  } else {
    // Classic warm Roblox smile with eyebrows
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(cx - 66, cy - 58, 32, 1.2 * Math.PI, 1.8 * Math.PI, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 66, cy - 58, 32, 1.2 * Math.PI, 1.8 * Math.PI, false);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx - 66, cy - 30, 17, 27, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 66, cy - 30, 17, 27, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 78, 0.22 * Math.PI, 0.78 * Math.PI, false);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function applyBoxUVs(mesh: THREE.Mesh | null, sx: number, sy: number, sz: number) {
  if (!mesh || !mesh.geometry) return;
  const geo = mesh.geometry;
  if (geo.userData.boxUvApplied) return;
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (!pos || !norm || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (nz >= nx && nz >= ny) {
      uv.setXY(i, x / sx + 0.5, y / sy + 0.5);
    } else if (nx >= ny) {
      uv.setXY(i, z / sz + 0.5, y / sy + 0.5);
    } else {
      uv.setXY(i, x / sx + 0.5, z / sz + 0.5);
    }
  }
  uv.needsUpdate = true;
  geo.userData.boxUvApplied = true;
}

function createWordCounterTexture(prop: PropId): THREE.CanvasTexture | null {
  const configs: Partial<Record<PropId, { label: string; sub?: string; border: string; glow: string; textCol: string; pct?: number }>> = {
    counter_high: { label: '912,450', sub: 'WORDS LEFT', border: '#38BDF8', glow: '#0284C7', textCol: '#F8FAFC' },
    counter_mid: { label: '42,810', sub: 'WORDS LEFT', border: '#4ADE80', glow: '#16A34A', textCol: '#F8FAFC' },
    counter_bully: { label: '614,200', sub: 'WORDS LEFT', border: '#C084FC', glow: '#9333EA', textCol: '#F8FAFC' },
    mouth_tape: { label: '912,450', sub: 'WORDS LEFT', border: '#38BDF8', glow: '#0284C7', textCol: '#F8FAFC' },
    counter_3: { label: '3', sub: 'WORDS LEFT', border: '#F59E0B', glow: '#D97706', textCol: '#FDE047' },
    counter_2: { label: '2', sub: 'WORDS LEFT!', border: '#F97316', glow: '#EA580C', textCol: '#FFEDD5' },
    counter_1: { label: '1', sub: 'WORD LEFT!', border: '#EF4444', glow: '#DC2626', textCol: '#FEE2E2' },
    counter_0: { label: '0', sub: 'SILENT FOREVER', border: '#FACC15', glow: '#EAB308', textCol: '#FEF08A' },
    counter_100: { label: '100', sub: 'WORDS LEFT', border: '#38BDF8', glow: '#0284C7', textCol: '#F8FAFC' },
    counter_99: { label: '99', sub: 'WORDS LEFT', border: '#38BDF8', glow: '#0284C7', textCol: '#F8FAFC' },
    counter_98: { label: '98', sub: 'WORDS LEFT', border: '#4ADE80', glow: '#16A34A', textCol: '#F8FAFC' },
    counter_50: { label: '50', sub: 'WORDS LEFT', border: '#C084FC', glow: '#9333EA', textCol: '#F8FAFC' },
    counter_12: { label: '12', sub: 'WORDS LEFT', border: '#F97316', glow: '#EA580C', textCol: '#FFEDD5' },
    bat_100: { label: '100%', sub: 'FULL CHARGE', border: '#38BDF8', glow: '#0284C7', textCol: '#F8FAFC', pct: 1.0 },
    bat_full_green: { label: '100%', sub: 'PENUH', border: '#22C55E', glow: '#16A34A', textCol: '#ECFDF5', pct: 1.0 },
    bat_mid_green: { label: '45%', sub: 'TURUN', border: '#4ADE80', glow: '#16A34A', textCol: '#F0FDF4', pct: 0.45 },
    bat_96: { label: '96%', sub: 'BATTERY', border: '#4ADE80', glow: '#16A34A', textCol: '#F8FAFC', pct: 0.96 },
    bat_50: { label: '48%', sub: 'BATTERY', border: '#4ADE80', glow: '#16A34A', textCol: '#F8FAFC', pct: 0.48 },
    bat_10: { label: '10%', sub: 'LOW BATTERY!', border: '#F59E0B', glow: '#D97706', textCol: '#FDE047', pct: 0.14 },
    bat_red_dim: { label: '5%', sub: 'REDUP', border: '#DC2626', glow: '#991B1B', textCol: '#FEE2E2', pct: 0.08 },
    bat_3: { label: '3%', sub: 'KRITIS!', border: '#F97316', glow: '#EA580C', textCol: '#FFEDD5', pct: 0.06 },
    bat_1: { label: '1%', sub: 'MERAH!', border: '#EF4444', glow: '#DC2626', textCol: '#FEE2E2', pct: 0.04 },
    bat_0: { label: '0%', sub: 'MEMBEKU', border: '#94A3B8', glow: '#475569', textCol: '#E2E8F0', pct: 0.0 },
  };
  const cfg = configs[prop];
  if (!cfg) return null;

  const w = 512;
  const h = 220;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Dark rounded hologram pill with glowing border
  ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
  ctx.strokeStyle = cfg.border;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(16, 16, w - 32, h - 32, 48);
  ctx.fill();
  ctx.stroke();

  if (cfg.pct !== undefined) {
    // Draw battery icon silhouette on the left, percentage text on the right
    const bx = 54;
    const by = 58;
    const bw = 114;
    const bh = 98;
    ctx.strokeStyle = cfg.border;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 18);
    ctx.stroke();
    // Positive terminal nub on right of battery body
    ctx.fillStyle = cfg.border;
    ctx.fillRect(bx + bw + 4, by + 28, 14, 42);
    // Charge fill bar inside battery
    const pad = 12;
    const fillW = Math.round((bw - pad * 2) * Math.max(0, Math.min(1, cfg.pct)));
    if (fillW > 0) {
      ctx.fillStyle = cfg.border;
      ctx.beginPath();
      ctx.roundRect(bx + pad, by + pad, Math.max(10, fillW), bh - pad * 2, 8);
      ctx.fill();
    }
    ctx.fillStyle = cfg.textCol;
    ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.label, 336, h * 0.43);

    if (cfg.sub) {
      ctx.fillStyle = cfg.border;
      ctx.font = '800 28px "Segoe UI", Arial, sans-serif';
      ctx.fillText(cfg.sub, 336, h * 0.78);
    }
  } else {
    // Main number
    ctx.fillStyle = cfg.textCol;
    ctx.font = cfg.label.length <= 2 ? '900 112px "Segoe UI", Arial, sans-serif' : '900 84px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.label, w / 2, h * 0.44);

    // Subtitle label
    if (cfg.sub) {
      ctx.fillStyle = cfg.border;
      ctx.font = '800 28px "Segoe UI", Arial, sans-serif';
      ctx.fillText(cfg.sub, w / 2, h * 0.80);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Smoothly beveled Roblox cylinder head geometry (rounded top and bottom rims).
 */
function buildBeveledHeadGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const r = 0.62;
  const h = 1.15;
  const bevel = 0.16;
  const halfH = h / 2;

  pts.push(new THREE.Vector2(0, -halfH));
  // Bottom bevel
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - bevel + Math.cos(a) * bevel, -halfH + bevel + Math.sin(a) * bevel));
  }
  // Top bevel
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - bevel + Math.cos(a) * bevel, halfH - bevel + Math.sin(a) * bevel));
  }
  pts.push(new THREE.Vector2(0, halfH));

  return new THREE.LatheGeometry(pts, 32);
}

// ---------------------------------------------------------------------------
// Body-part building blocks
// ---------------------------------------------------------------------------

const ArmSleeve: React.FC<{
  skin: string;
  sleeves: 'long' | 'short' | 'none';
  color: string;
  texture: THREE.Texture;
}> = ({ skin, sleeves, color, texture }) => {
  const long = sleeves === 'long';
  const cy = long ? -0.2 : 0.16;
  const hh = long ? 1.44 : 0.74;
  const th = long ? 1.34 : 0.66;
  // With sleeves the skin block only reaches a little inside the sleeve, so the
  // shoulder top is covered by clothing instead of showing a skin cap.
  const skinTop = sleeves === 'none' ? 0.5 : cy - hh / 2 + 0.2;
  const skinH = skinTop + 1.5;
  return (
    <>
      <RoundedBox position={[0, skinTop - skinH / 2, 0]} args={[0.98, skinH, 0.98]} radius={0.08} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial color={skin} roughness={0.4} />
      </RoundedBox>
      {sleeves !== 'none' && (
        <>
          <RoundedBox position={[0, cy, 0]} args={[1.03, hh, 1.03]} radius={0.07} smoothness={4} castShadow receiveShadow>
            <meshStandardMaterial color={color} roughness={0.48} />
          </RoundedBox>
          <mesh position={[0, cy, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.04, th, 0.94]} />
            <meshStandardMaterial map={texture} roughness={0.48} />
          </mesh>
          <mesh position={[0, cy, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.94, th, 1.04]} />
            <meshStandardMaterial map={texture} roughness={0.48} />
          </mesh>
        </>
      )}
    </>
  );
};

const Leg: React.FC<{
  bottomStyle: 'pants' | 'jeans' | 'shorts' | 'skirt';
  bottomColor: string;
  legColor: string;
  jeansTexture: THREE.Texture | null;
  shoeStyle: 'sneakers' | 'boots' | 'formal';
  shoeColor: string;
  soleColor: string;
}> = ({ bottomStyle, bottomColor, legColor, jeansTexture, shoeStyle, shoeColor, soleColor }) => {
  const fullPants = bottomStyle === 'pants' || bottomStyle === 'jeans';
  return (
    <>
      <RoundedBox position={[0, -0.84, 0]} args={[1.0, 1.68, 1.0]} radius={0.06} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial color={fullPants ? bottomColor : legColor} roughness={0.5} />
      </RoundedBox>
      {bottomStyle === 'jeans' && jeansTexture && (
        <>
          <mesh position={[0, -0.84, 0]}>
            <boxGeometry args={[1.005, 1.6, 0.95]} />
            <meshStandardMaterial map={jeansTexture} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.84, 0]}>
            <boxGeometry args={[0.95, 1.6, 1.005]} />
            <meshStandardMaterial map={jeansTexture} roughness={0.7} />
          </mesh>
        </>
      )}
      {bottomStyle === 'shorts' && (
        <RoundedBox position={[0, -0.38, 0]} args={[1.04, 0.8, 1.04]} radius={0.06} smoothness={4} castShadow receiveShadow>
          <meshStandardMaterial color={bottomColor} roughness={0.55} />
        </RoundedBox>
      )}
      {shoeStyle === 'boots' ? (
        <RoundedBox position={[0, -1.64, 0.03]} args={[1.05, 0.6, 1.08]} radius={0.06} castShadow>
          <meshStandardMaterial color={shoeColor} roughness={0.55} />
        </RoundedBox>
      ) : (
        <RoundedBox position={[0, -1.8, 0.02]} args={[1.01, 0.28, 1.04]} radius={0.05} castShadow>
          <meshStandardMaterial
            color={shoeColor}
            roughness={shoeStyle === 'formal' ? 0.18 : 0.45}
            metalness={shoeStyle === 'formal' ? 0.15 : 0}
          />
        </RoundedBox>
      )}
      <RoundedBox position={[0, -1.96, 0.02]} args={[1.02, 0.08, 1.05]} radius={0.02}>
        <meshStandardMaterial color={soleColor} roughness={0.4} />
      </RoundedBox>
    </>
  );
};

/** Flared skirt hanging from the hips (attached to the torso, so legs swing under it). */
const Skirt: React.FC<{ color: string }> = ({ color }) => (
  <group position={[0, -1.42, 0]} scale={[1, 1, 0.58]}>
    <mesh rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[1.43, 1.72, 0.92, 4, 1]} />
      <meshStandardMaterial color={color} roughness={0.55} flatShading />
    </mesh>
  </group>
);

const SHADOW_TIERS: Record<string, { radius: number; spikes: number; spikeLen: number; spikeRad: number; wisps: number; wispH: number; opacity?: number; monster?: boolean }> = {
  shadow_tiny: { radius: 0.85, spikes: 0, spikeLen: 0, spikeRad: 0, wisps: 0, wispH: 0, opacity: 0.65 },
  shadow_mid: { radius: 1.65, spikes: 6, spikeLen: 1.25, spikeRad: 0.22, wisps: 0, wispH: 0 },
  shadow_big: { radius: 2.35, spikes: 8, spikeLen: 1.65, spikeRad: 0.26, wisps: 4, wispH: 2.0 },
  shadow_giant: { radius: 2.95, spikes: 10, spikeLen: 1.85, spikeRad: 0.3, wisps: 6, wispH: 3.1 },
  shadow_monster: { radius: 3.45, spikes: 10, spikeLen: 1.9, spikeRad: 0.32, wisps: 6, wispH: 3.6, monster: true },
};

const ShadowAura: React.FC<{ prop: PropId; t: number }> = ({ prop, t }) => {
  const cfg = SHADOW_TIERS[prop];
  if (!cfg) return null;
  const matProps = cfg.opacity
    ? { color: '#09090B', transparent: true, opacity: cfg.opacity }
    : { color: '#040406' };

  return (
    <group position={[0, 0.13, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[cfg.radius, 32]} />
        <meshBasicMaterial {...matProps} />
      </mesh>
      {Array.from({ length: cfg.spikes }, (_, i) => {
        const ang = (i / cfg.spikes) * Math.PI * 2 + Math.sin(t * 3.5 + i) * 0.12;
        return (
          <mesh
            key={`s${i}`}
            position={[Math.cos(ang) * (cfg.radius + cfg.spikeLen * 0.35), 0.02, Math.sin(ang) * (cfg.radius + cfg.spikeLen * 0.35)]}
            rotation={[0, -ang, -Math.PI / 2]}
            scale={[0.35, 1, 1]}
          >
            <coneGeometry args={[cfg.spikeRad, cfg.spikeLen, 4]} />
            <meshBasicMaterial color="#040406" />
          </mesh>
        );
      })}
      {Array.from({ length: cfg.wisps }, (_, i) => {
        const spread = cfg.wisps > 1 ? -1.1 + (2.2 * i) / (cfg.wisps - 1) : 0;
        const ang = -Math.PI / 2 + spread;
        const dist = cfg.radius * 0.58;
        const sway = Math.sin(t * 4.5 + i * 1.3) * 0.14;
        return (
          <mesh
            key={`w${i}`}
            position={[Math.cos(ang) * dist, cfg.wispH * 0.45, Math.sin(ang) * dist]}
            rotation={[sway, 0, -spread * 0.25]}
          >
            <coneGeometry args={[0.38, cfg.wispH, 5]} />
            <meshBasicMaterial color="#050508" />
          </mesh>
        );
      })}
      {cfg.monster && (
        <group position={[0, 0, -1.75]}>
          {/* Looming shadow body behind character */}
          <mesh position={[0, 2.7, 0]}>
            <cylinderGeometry args={[1.15, 1.2, 5.4, 8]} />
            <meshBasicMaterial color="#030305" />
          </mesh>
          <mesh position={[0, 5.75, 0.05]}>
            <sphereGeometry args={[0.88, 16, 14]} />
            <meshBasicMaterial color="#030305" />
          </mesh>
          {[-1, 1].map((s) => (
            <React.Fragment key={`m${s}`}>
              {/* Shadow horns */}
              <mesh position={[s * 0.52, 6.65, 0.05]} rotation={[0.15, 0, -s * 0.35]}>
                <coneGeometry args={[0.24, 1.15, 5]} />
                <meshBasicMaterial color="#030305" />
              </mesh>
              {/* Looming shadow claws */}
              <mesh position={[s * 1.65, 4.1 + Math.sin(t * 3 + s) * 0.15, 0.65]} rotation={[0.45, 0, -s * 0.55]}>
                <coneGeometry args={[0.34, 2.8, 5]} />
                <meshBasicMaterial color="#030305" />
              </mesh>
              {/* Glowing red eyes */}
              <mesh position={[s * 0.34, 5.82, 0.85]}>
                <sphereGeometry args={[0.13, 10, 10]} />
                <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={2.2} />
              </mesh>
            </React.Fragment>
          ))}
        </group>
      )}
    </group>
  );
};

interface Pose {
  torsoOffsetX: number; torsoOffsetY: number; torsoRotX: number; torsoRotY: number; torsoRotZ: number;
  neckRotX: number; neckRotY: number; neckRotZ: number;
  rShoulderX: number; rShoulderZ: number; lShoulderX: number; lShoulderZ: number;
  rHipX: number; rHipZ: number; lHipX: number; lHipZ: number;
  /** blocky actions: arm yaw (shoulders turn in 'YXZ' order) and whole-body roll/fall/spin pivoting at the feet */
  rShoulderY: number; lShoulderY: number; bodyRotX: number; bodyRotY: number; bodyRotZ: number; bodyY: number;
  /** imported Roblox clips (rb_*): hip yaw, torso depth offset and limb pivot shifts */
  rHipY: number; lHipY: number; torsoOffsetZ: number;
  rShoulderDX: number; rShoulderDY: number; rShoulderDZ: number; lShoulderDX: number; lShoulderDY: number; lShoulderDZ: number; rHipDX: number; rHipDY: number; rHipDZ: number; lHipDX: number; lHipDY: number; lHipDZ: number;
}

function mixPose(a: Pose, b: Pose, k: number): Pose {
  const out = { ...b };
  (Object.keys(b) as (keyof Pose)[]).forEach((key) => {
    out[key] = a[key] + (b[key] - a[key]) * k;
  });
  return out;
}

/**
 * Procedural R6 pose per anim (30 fps, deterministic). Legs hang from the torso, so any torso
 * lean/tilt is cancelled on the hips to keep the feet planted.
 */
const smoothstep01 = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

function computePose(anim: AnimationMode, t: number, phase = t * 9, animT = t, animU = 1): Pose {
  // walk / sprint = the real Roblox Studio clip, its cycle driven by the distance walked (phase), so feet don't slide
  const gait = GAIT_CLIP[anim];
  if (gait && isRobloxAnim(gait)) {
    const dist = (phase / (Math.PI * 2)) * 4.4; // phase was built as distance / 4.4 * 2pi
    const len = clipLength(gait);
    const base = computePose('idle', 0, 0);
    applyRobloxClip(base as unknown as Record<string, number>, gait, t, (dist / clipStride(gait)) * len);
    return base;
  }
  if (isRobloxAnim(anim)) {
    const base = computePose('idle', 0, 0);
    // start from a neutral stand (idle at t=0), then the Studio clip drives every joint
    applyRobloxClip(base as unknown as Record<string, number>, anim, t, animT);
    return base;
  }
  if (isBlockyAnim(anim)) {
    const base = computePose('idle', t, phase);
    applyBlockyAction(base as unknown as Record<string, number>, anim, animT, animU);
    return base;
  }
  const p: Pose = {
    torsoOffsetX: 0, torsoOffsetY: 3.0, torsoRotX: 0, torsoRotY: 0, torsoRotZ: 0,
    neckRotX: 0, neckRotY: 0, neckRotZ: 0,
    rShoulderX: 0, rShoulderZ: 0, lShoulderX: 0, lShoulderZ: 0,
    rHipX: 0, rHipZ: 0, lHipX: 0, lHipZ: 0,
    rShoulderY: 0, lShoulderY: 0, bodyRotX: 0, bodyRotY: 0, bodyRotZ: 0, bodyY: 0,
    rHipY: 0, lHipY: 0, torsoOffsetZ: 0,
    rShoulderDX: 0, rShoulderDY: 0, rShoulderDZ: 0, lShoulderDX: 0, lShoulderDY: 0, lShoulderDZ: 0, rHipDX: 0, rHipDY: 0, rHipDZ: 0, lHipDX: 0, lHipDY: 0, lHipDZ: 0,
  };
  const plant = () => {
    p.rHipZ -= p.torsoRotZ;
    p.lHipZ -= p.torsoRotZ;
  };

  if (anim === 'idle') {
    const breath = Math.sin(t * 2.5);
    const sway = Math.sin(t * 0.9);
    p.torsoOffsetY = 3.0 + breath * 0.035;
    p.torsoOffsetX = sway * 0.05;
    p.torsoRotZ = sway * 0.03;
    p.torsoRotX = breath * 0.012;
    p.rShoulderZ = -0.06 - breath * 0.025 + sway * 0.03;
    p.lShoulderZ = 0.06 + breath * 0.025 + sway * 0.03;
    p.rShoulderX = Math.sin(t * 1.8) * 0.05;
    p.lShoulderX = -Math.sin(t * 1.8 + 0.4) * 0.05;
    p.neckRotY = Math.sin(t * 1.2) * 0.13;
    p.neckRotX = Math.sin(t * 0.7) * 0.04 - breath * 0.015;
    p.neckRotZ = -sway * 0.04;
    plant();
  } else if (anim === 'sleep') {
    const snore = Math.sin(t * 3.0);
    p.torsoOffsetY = 3.0 + snore * 0.04;
    p.rShoulderZ = -0.15;
    p.lShoulderZ = 0.15;
    p.neckRotX = 0.1 + snore * 0.08;
  } else if (anim === 'walk' || anim === 'sprint') {
    // Roblox default R6 gait (references/*.mp4): torso upright and still, straight arms and legs
    // swinging ~1 rad in opposition. `phase` comes from distance travelled, so feet never slide.
    const run = anim === 'sprint';
    const swing = Math.sin(phase);
    const bounce = Math.abs(Math.cos(phase));
    const amp = run ? 1.15 : 0.88;
    p.torsoOffsetY = 3.0 + bounce * (run ? 0.14 : 0.05);
    p.rShoulderX = swing * amp;
    p.lShoulderX = -swing * amp;
    p.rShoulderZ = run ? -0.08 : -0.04;
    p.lShoulderZ = run ? 0.08 : 0.04;
    p.rHipX = -swing * amp;
    p.lHipX = swing * amp;
    p.torsoRotX = run ? 0.14 : 0.03;
    p.torsoRotY = -swing * (run ? 0.1 : 0.04);
    p.neckRotX = run ? -0.1 : -0.02;
    p.rHipX -= p.torsoRotX;
    p.lHipX -= p.torsoRotX;
  } else if (anim === 'jump') {
    // hop loop: crouch (anticipation) -> launch -> airborne arc -> squash on landing
    const P = 0.9;
    const ph = (t % P) / P;
    if (ph < 0.16) {
      const k = Math.sin((ph / 0.16) * Math.PI);
      p.torsoOffsetY = 3.0 - 0.32 * k;
      p.torsoRotX = 0.18 * k;
      p.rShoulderX = 0.55 * k;
      p.lShoulderX = 0.55 * k;
      p.rHipX = -0.18 * k;
      p.lHipX = -0.18 * k;
      p.neckRotX = 0.1 * k;
    } else if (ph < 0.82) {
      const a = (ph - 0.16) / 0.66;
      p.torsoOffsetY = 3.0 + Math.sin(a * Math.PI) * 1.7;
      p.rShoulderX = -2.85;
      p.lShoulderX = -2.85;
      p.rShoulderZ = -0.25;
      p.lShoulderZ = 0.25;
      p.rHipX = -0.45;
      p.lHipX = 0.45;
      p.neckRotX = -0.18;
    } else {
      const k = Math.sin(((ph - 0.82) / 0.18) * Math.PI);
      p.torsoOffsetY = 3.0 - 0.22 * k;
      p.torsoRotX = 0.1 * k;
      p.rShoulderX = -1.2 * (1 - k);
      p.lShoulderX = -1.2 * (1 - k);
      p.rShoulderZ = -0.3 * k;
      p.lShoulderZ = 0.3 * k;
    }
  } else if (anim === 'wave') {
    p.torsoOffsetY = 3.0 + Math.abs(Math.sin(t * 6.0)) * 0.03;
    p.torsoRotZ = 0.06;
    p.rShoulderX = -2.75;
    p.rShoulderZ = -0.25 + Math.sin(t * 12.0) * 0.4;
    p.lShoulderX = Math.sin(t * 2.0) * 0.08;
    p.lShoulderZ = 0.08;
    p.neckRotY = -0.15;
    p.neckRotZ = -0.08;
    plant();
  } else if (anim === 'point') {
    p.torsoRotY = -0.14;
    p.torsoRotX = 0.05;
    p.rShoulderX = -1.55 + Math.sin(t * 6.0) * 0.08;
    p.rShoulderZ = -0.1;
    p.lShoulderX = 0.18;
    p.lShoulderZ = 0.1;
    p.neckRotY = -0.12;
    p.rHipX = -p.torsoRotX;
    p.lHipX = -p.torsoRotX;
  } else if (anim === 'panting') {
    const heave = Math.sin(t * 9.0);
    p.torsoOffsetY = 2.92 + heave * 0.08;
    p.torsoRotX = 0.35 + heave * 0.06;
    p.rShoulderX = 0.35;
    p.lShoulderX = 0.35;
    p.neckRotX = -0.2 + heave * 0.08;
  } else if (anim === 'knocked') {
    p.torsoRotY = t * 10.0;
    p.torsoRotZ = 0.35;
    p.rShoulderX = -2.2;
    p.lShoulderX = -2.2;
    p.rHipX = 0.5;
    p.lHipX = -0.5;
  // ---- gesture library (Roblox R6 style: straight limbs, readable silhouettes) --------------
  // Joint signs: shoulderX/hipX < 0 swings the limb forward/up (-PI/2 = straight ahead);
  // rShoulderZ < 0 / lShoulderZ > 0 lifts the arm out sideways, the opposite sign brings it across the chest.
  // neckRotX > 0 looks down. torsoOffsetY = torso centre height (3.0 standing).
  } else if (anim === 'sit') {
    // sitting on the ground (or on a seat: raise the actor's y by the seat height), legs straight ahead
    const b = Math.sin(t * 2.2);
    p.torsoOffsetY = 1.5 + b * 0.02;
    p.rHipX = -Math.PI / 2;
    p.lHipX = -Math.PI / 2;
    p.rHipZ = 0.06;
    p.lHipZ = -0.06;
    p.rShoulderX = -0.35 + b * 0.03;
    p.lShoulderX = -0.35 - b * 0.03;
    p.neckRotY = Math.sin(t * 0.9) * 0.15;
  } else if (anim === 'kneel') {
    // one knee down (back leg reaches the floor), front leg raised like a proposal / exhausted kneel
    const b = Math.sin(t * 2.0);
    p.torsoOffsetY = 2.0 + b * 0.02;
    p.rHipX = -Math.PI / 2;
    p.lHipX = 1.05;
    p.rShoulderX = -0.25;
    p.lShoulderX = 0.15;
    p.neckRotX = 0.12 + b * 0.03;
  } else if (anim === 'cry') {
    // hands over the eyes, head down, shoulders shake with sobs
    const sob = Math.sin(t * 13) * Math.max(0, Math.sin(t * 2.4));
    p.torsoOffsetY = 2.96 + sob * 0.05;
    p.torsoRotX = 0.12;
    p.neckRotX = 0.3 + sob * 0.05;
    p.rShoulderX = -2.45 + sob * 0.06;
    p.lShoulderX = -2.45 - sob * 0.06;
    p.rShoulderZ = 0.42;
    p.lShoulderZ = -0.42;
    p.rHipX = -p.torsoRotX;
    p.lHipX = -p.torsoRotX;
  } else if (anim === 'facepalm') {
    // right hand slaps the face, slow disappointed head shake
    p.neckRotX = 0.22;
    p.neckRotY = Math.sin(t * 3) * 0.18;
    p.rShoulderX = -2.55;
    p.rShoulderZ = 0.45;
    p.lShoulderX = 0.05;
    p.lShoulderZ = 0.05;
    p.torsoRotX = 0.06;
    p.rHipX = -p.torsoRotX;
    p.lHipX = -p.torsoRotX;
  } else if (anim === 'punch') {
    // 0.6 s loop: guard -> wind back (anticipation) -> snap jab -> recover
    const P = 0.6;
    const ph = (t % P) / P;
    const jab = ph < 0.3 ? -smoothstep01(ph / 0.3) * 0.5 : ph < 0.42 ? -0.5 + smoothstep01((ph - 0.3) / 0.12) * 2.1 : 1.6 - smoothstep01((ph - 0.42) / 0.58) * 1.6;
    p.rShoulderX = -1.1 - jab * 0.6; // back to -0.8 on wind-up, out to -2.06 at the hit
    p.rShoulderZ = 0.15;
    p.lShoulderX = -1.4;
    p.lShoulderZ = -0.35;
    p.torsoRotY = -jab * 0.22;
    p.torsoRotX = 0.1;
    p.rHipX = 0.25 - p.torsoRotX;
    p.lHipX = -0.3 - p.torsoRotX;
    p.neckRotY = jab * 0.12;
  } else if (anim === 'hug') {
    // arms wrapped forward around someone ~1.5 studs ahead, gentle rocking
    const r = Math.sin(t * 2.2);
    p.rShoulderX = -1.45;
    p.lShoulderX = -1.45;
    p.rShoulderZ = 0.55;
    p.lShoulderZ = -0.55;
    p.torsoRotZ = r * 0.05;
    p.torsoRotX = 0.08;
    p.neckRotZ = 0.12;
    p.rHipX = -p.torsoRotX;
    p.lHipX = -p.torsoRotX;
    plant();
  } else if (anim === 'shrug') {
    // "I don't know": shoulders pop up twice a second, palms out
    const pop = Math.max(0, Math.sin(t * 6.5));
    p.torsoOffsetY = 3.0 + pop * 0.08;
    p.rShoulderX = -0.55;
    p.lShoulderX = -0.55;
    p.rShoulderZ = -0.55 - pop * 0.15;
    p.lShoulderZ = 0.55 + pop * 0.15;
    p.neckRotZ = 0.18;
    p.neckRotY = Math.sin(t * 1.3) * 0.08;
  } else if (anim === 'think') {
    // hand on chin, other arm folded, head tilted, eyes drifting
    p.rShoulderX = -2.2;
    p.rShoulderZ = 0.55;
    p.lShoulderX = -0.95;
    p.lShoulderZ = -0.45;
    p.neckRotZ = 0.14;
    p.neckRotX = -0.06;
    p.neckRotY = Math.sin(t * 0.8) * 0.2;
    p.torsoOffsetY = 3.0 + Math.sin(t * 2.0) * 0.02;
  } else if (anim === 'clap') {
    const c = Math.sin(t * 15);
    p.rShoulderX = -1.25;
    p.lShoulderX = -1.25;
    p.rShoulderZ = 0.3 + c * 0.2;
    p.lShoulderZ = -0.3 - c * 0.2;
    p.torsoOffsetY = 3.0 + Math.abs(Math.sin(t * 7.5)) * 0.05;
    p.neckRotX = -0.05;
  } else if (anim === 'cower') {
    // scared: crouched, arms shielding the face, trembling
    const tr = Math.sin(t * 34) * 0.03;
    p.torsoOffsetY = 2.62;
    p.torsoRotX = 0.32;
    p.rShoulderX = -2.6 + tr;
    p.lShoulderX = -2.6 - tr;
    p.rShoulderZ = 0.35;
    p.lShoulderZ = -0.35;
    p.neckRotX = 0.25 + tr;
    p.rHipX = -0.55 - p.torsoRotX * 0.2;
    p.lHipX = 0.25 - p.torsoRotX * 0.2;
    p.torsoOffsetX = tr;
  } else if (anim === 'talk') {
    // explaining: right hand gestures on the beat, small head nods
    const g = Math.sin(t * 4.6);
    p.rShoulderX = -0.75 + g * 0.3;
    p.rShoulderZ = -0.12 + Math.sin(t * 2.3) * 0.12;
    p.lShoulderX = -0.25 - Math.max(0, Math.sin(t * 2.3 + 1)) * 0.35;
    p.lShoulderZ = 0.1;
    p.neckRotX = Math.sin(t * 6.2) * 0.06;
    p.neckRotY = Math.sin(t * 1.4) * 0.12;
    p.torsoRotY = g * 0.05;
  } else if (anim === 'stomp') {
    // tantrum: fists down at the sides shaking, right foot stomps
    const ph = (t % 0.5) / 0.5;
    const lift = ph < 0.55 ? Math.sin((ph / 0.55) * Math.PI) : 0;
    p.rHipX = -lift * 0.7;
    p.torsoOffsetY = 3.0 + lift * 0.06 - (ph > 0.55 && ph < 0.65 ? 0.06 : 0);
    const sh = Math.sin(t * 22) * 0.05;
    p.rShoulderX = 0.15 + sh;
    p.lShoulderX = 0.15 - sh;
    p.rShoulderZ = -0.32;
    p.lShoulderZ = 0.32;
    p.torsoRotX = 0.1;
    p.neckRotX = 0.12;
    p.lHipX = -p.torsoRotX;
    p.rHipX -= p.torsoRotX;
  } else if (anim === 'pray') {
    // hands together in front of the chest, head bowed, slow breath
    const b = Math.sin(t * 1.8);
    p.rShoulderX = -1.15;
    p.lShoulderX = -1.15;
    p.rShoulderZ = 0.5;
    p.lShoulderZ = -0.5;
    p.neckRotX = 0.32 + b * 0.02;
    p.torsoOffsetY = 3.0 + b * 0.025;
  } else if (anim === 'shear') {
    // leaning forward snipping cloud wool cleanly with right-hand shears
    const snip = Math.sin(t * 14);
    p.torsoOffsetY = 2.97 + Math.abs(snip) * 0.03;
    p.torsoRotX = 0.24;
    p.rShoulderX = -1.35 + snip * 0.22;
    p.rShoulderZ = 0.14 + Math.cos(t * 7) * 0.06;
    p.lShoulderX = -1.15 - Math.sin(t * 7) * 0.06;
    p.lShoulderZ = -0.22;
    p.neckRotX = 0.2;
    p.neckRotY = Math.sin(t * 3.5) * 0.08;
    p.rHipX = -p.torsoRotX;
    p.lHipX = -p.torsoRotX;
  } else if (anim === 'gaze_up') {
    // tilting head up at descending clouds in wonder or dread
    const breath = Math.sin(t * 2.2);
    p.torsoOffsetY = 3.0 + breath * 0.025;
    p.torsoRotX = -0.08;
    p.neckRotX = -0.54;
    p.neckRotY = Math.sin(t * 1.1) * 0.14;
    p.rShoulderX = -2.1 + breath * 0.05;
    p.rShoulderZ = -0.26;
    p.lShoulderX = -0.22;
    p.lShoulderZ = 0.16;
    p.rHipX = -p.torsoRotX;
    p.lHipX = -p.torsoRotX;
    plant();
  } else if (anim === 'zap') {
    // struck by storm-cloud lightning: rigid flared limbs and high-frequency jolt
    const j = Math.sin(t * 42);
    p.torsoOffsetY = 3.04 + Math.abs(j) * 0.12;
    p.torsoOffsetX = j * 0.08;
    p.torsoRotX = -0.06 + j * 0.04;
    p.torsoRotZ = j * 0.08;
    p.neckRotX = -0.14 + j * 0.06;
    p.rShoulderX = -0.55 + j * 0.22;
    p.lShoulderX = -0.55 - j * 0.22;
    p.rShoulderZ = -1.05 + j * 0.18;
    p.lShoulderZ = 1.05 - j * 0.18;
    p.rHipX = 0.16 + j * 0.12;
    p.lHipX = -0.16 - j * 0.12;
    p.rHipZ = -0.14;
    p.lHipZ = 0.14;
  } else if (anim === 'carry_walk') {
    // walking or standing while cradling a crate/tray out in front with both hands
    const swing = Math.sin(phase) * 0.8;
    p.torsoOffsetY = 3.0 + Math.abs(Math.cos(phase)) * 0.04;
    p.rShoulderX = -1.15;
    p.lShoulderX = -1.15;
    p.rShoulderZ = 0.25;
    p.lShoulderZ = -0.25;
    p.rHipX = -swing;
    p.lHipX = swing;
  } else if (anim === 'read_map') {
    // holding an open map in both hands at chest height and scanning left-right
    const scan = Math.sin(t * 2.4);
    p.torsoOffsetY = 3.0 + Math.sin(t * 2.0) * 0.02;
    p.rShoulderX = -1.35 + Math.sin(t * 3.2) * 0.04;
    p.lShoulderX = -1.35 - Math.sin(t * 3.2) * 0.04;
    p.rShoulderZ = 0.26;
    p.lShoulderZ = -0.26;
    p.neckRotX = 0.16;
    p.neckRotY = scan * 0.28;
    plant();
  } else if (anim === 'peek_edge') {
    // leaning forward peering down off a drop-off, arms flared back for balance
    const sway = Math.sin(t * 4.5);
    p.torsoOffsetY = 2.94 + sway * 0.03;
    p.torsoRotX = 0.42;
    p.neckRotX = 0.32;
    p.neckRotY = Math.sin(t * 1.8) * 0.12;
    p.rShoulderX = 0.35 + sway * 0.12;
    p.rShoulderZ = -0.58;
    p.lShoulderX = 0.35 - sway * 0.12;
    p.lShoulderZ = 0.58;
    p.rHipX = -p.torsoRotX;
    p.lHipX = -p.torsoRotX;
    plant();
  } else if (anim === 'check_watch') {
    // right forearm lifted forward and angled slightly across chest to inspect wristwatch cleanly
    const glance = Math.sin(t * 5.2);
    p.torsoOffsetY = 2.98 + Math.sin(t * 2.4) * 0.02;
    p.torsoRotY = -0.14;
    p.rShoulderX = -1.25;
    p.rShoulderZ = 0.36 + Math.sin(t * 8) * 0.03;
    p.lShoulderX = 0.14;
    p.lShoulderZ = 0.12;
    p.neckRotX = 0.28 + glance * 0.14;
    p.neckRotY = -0.22 + Math.sin(t * 2.6) * 0.08;
    plant();
  } else if (anim === 'reach_grab') {
    // leaning forward excitedly to snatch the last loaf off the counter/shelf
    const lunge = Math.sin(t * 10);
    p.torsoOffsetY = 2.94 + Math.abs(lunge) * 0.03;
    p.torsoRotX = 0.28;
    p.rShoulderX = -1.72 - lunge * 0.18;
    p.rShoulderZ = 0.14;
    p.lShoulderX = -1.18 + lunge * 0.12;
    p.lShoulderZ = -0.18;
    p.neckRotX = -0.22;
    p.rHipX = -0.44 - p.torsoRotX;
    p.lHipX = 0.36 - p.torsoRotX;
    plant();
  } else if (anim === 'hold_up') {
    // holding a prized loaf / item proudly aloft beside the shoulder (clear of head & frame edge)
    const bob = Math.sin(t * 4.0);
    p.torsoOffsetY = 3.0 + bob * 0.025;
    p.torsoRotX = -0.05;
    p.rShoulderX = -2.48 + bob * 0.06;
    p.rShoulderZ = -0.08;
    p.lShoulderX = -0.2;
    p.lShoulderZ = 0.24;
    p.neckRotX = -0.08;
    p.rHipX = -p.torsoRotX;
    p.lHipX = -p.torsoRotX;
    plant();
  } else if (anim === 'sip_tea') {
    // seated sipping tea calmly from right-hand teacup (works upright or sideways on a wall!)
    const sip = Math.sin(t * 2.6);
    p.torsoOffsetY = 1.5 + Math.sin(t * 2.2) * 0.02;
    p.rHipX = -Math.PI / 2;
    p.lHipX = -Math.PI / 2;
    p.rHipZ = 0.06;
    p.lHipZ = -0.06;
    p.rShoulderX = -1.68 + sip * 0.16;
    p.rShoulderZ = 0.36;
    p.lShoulderX = -0.35;
    p.lShoulderZ = 0.08;
    p.neckRotX = 0.08 - sip * 0.05;
  } else if (anim === 'cling') {
    // gripping a bar/pole overhead while body & legs kick nervously (used inverted under upward gravity)
    const kick = Math.sin(t * 10);
    p.torsoOffsetY = 3.0;
    p.torsoRotX = -0.1;
    p.rShoulderX = -2.92;
    p.rShoulderZ = -0.18;
    p.lShoulderX = -2.92;
    p.lShoulderZ = 0.18;
    p.rHipX = -0.15 + kick * 0.3;
    p.lHipX = -0.15 - kick * 0.3;
    p.neckRotX = -0.16;
  } else if (anim === 'float_up') {
    // weightless panicked flailing while drifting skyward
    p.torsoOffsetY = 3.0 + Math.sin(t * 3.5) * 0.12;
    p.torsoRotX = Math.sin(t * 2.2) * 0.16;
    p.torsoRotZ = Math.cos(t * 2.7) * 0.15;
    p.rShoulderX = -1.6 + Math.sin(t * 8.5) * 0.5;
    p.rShoulderZ = -0.78;
    p.lShoulderX = -1.6 - Math.sin(t * 8.5) * 0.5;
    p.lShoulderZ = 0.78;
    p.rHipX = Math.sin(t * 7.5) * 0.45;
    p.lHipX = -Math.sin(t * 7.5) * 0.45;
    p.rHipZ = -0.12;
    p.lHipZ = 0.12;
    p.neckRotX = -0.18;
  } else if (anim === 'celebrate' || anim === 'dance') {
    const beat = t * 8.0;
    const sway = Math.sin(beat);
    p.torsoOffsetX = sway * 0.32;
    p.torsoOffsetY = 3.0 + Math.abs(Math.cos(beat * 2)) * 0.2;
    p.torsoRotZ = -sway * 0.14;
    p.torsoRotY = Math.cos(beat) * 0.4;
    p.rShoulderZ = -0.95 + Math.sin(beat * 2) * 0.55;
    p.lShoulderZ = 0.95 + Math.cos(beat * 2) * 0.55;
    p.rShoulderX = -2.2 + sway * 0.5;
    p.lShoulderX = -2.2 - sway * 0.5;
    p.rHipZ = sway * 0.25;
    p.lHipZ = sway * 0.25;
    p.neckRotY = -sway * 0.3;
  } else if (anim === 'sit_fidget') {
    const kick = Math.sin(t * 14);
    const sway = Math.sin(t * 4.5);
    p.torsoOffsetY = 1.5 + Math.abs(kick) * 0.04;
    p.torsoRotZ = sway * 0.07;
    p.rHipX = -Math.PI / 2 + kick * 0.28;
    p.lHipX = -Math.PI / 2 - kick * 0.28;
    p.rHipZ = 0.08;
    p.lHipZ = -0.08;
    p.rShoulderX = -0.85 + Math.sin(t * 10) * 0.14;
    p.lShoulderX = -0.5;
    p.neckRotX = 0.14;
    p.neckRotY = sway * 0.12;
  } else if (anim === 'bounce_stir') {
    const hop = Math.abs(Math.sin(t * 10));
    const stir = t * 9;
    p.torsoOffsetY = 3.0 + hop * 0.42;
    p.torsoRotX = 0.06;
    p.rHipX = -hop * 0.2;
    p.lHipX = -hop * 0.2;
    p.rShoulderX = -1.25 + Math.sin(stir) * 0.2;
    p.rShoulderY = Math.cos(stir) * 0.35;
    p.rShoulderZ = -0.22;
    p.lShoulderZ = 0.25;
    p.neckRotX = 0.1;
  } else if (anim === 'sleep_kick') {
    const kick = Math.sin(t * 8);
    p.bodyRotX = -Math.PI / 2;
    p.bodyY = 0.55;
    p.torsoOffsetY = 3.0;
    p.rShoulderZ = -0.18;
    p.lShoulderZ = 0.18;
    p.rHipX = kick * 0.34;
    p.lHipX = -kick * 0.34;
    p.neckRotX = 0.04 * Math.sin(t * 2);
  } else if (anim === 'press_button') {
    p.torsoOffsetY = 2.94;
    p.torsoRotX = 0.2;
    p.rShoulderX = -1.55;
    p.rShoulderZ = -0.08;
    p.lShoulderX = 0.2;
    p.lShoulderZ = 0.15;
    p.rHipX = -0.28;
    p.lHipX = -0.12;
    p.neckRotX = -0.08;
    plant();
  } else if (anim === 'hover_fly') {
    const bob = Math.sin(t * 4.5);
    const flap = Math.sin(t * 7.5);
    p.torsoOffsetY = 3.0 + bob * 0.35;
    p.torsoRotX = 0.14;
    p.rShoulderZ = -0.5 + flap * 0.12;
    p.lShoulderZ = 0.5 - flap * 0.12;
    p.rShoulderX = -0.25;
    p.lShoulderX = -0.25;
    p.rHipX = 0.22 + bob * 0.08;
    p.lHipX = 0.36 - bob * 0.08;
    p.neckRotX = -0.12;
  } else if (anim === 'climb_pole') {
    const step = Math.sin(t * 10);
    p.torsoOffsetY = 3.0 + Math.abs(step) * 0.16;
    p.torsoRotX = 0.12;
    p.rShoulderX = -2.2 + step * 0.55;
    p.lShoulderX = -2.2 - step * 0.55;
    p.rShoulderZ = -0.18;
    p.lShoulderZ = 0.18;
    p.rHipX = -0.55 + step * 0.45;
    p.lHipX = -0.55 - step * 0.45;
    p.neckRotX = -0.22;
  } else if (anim === 'perch_proud') {
    const b = Math.sin(t * 2.4);
    p.torsoOffsetY = 1.55 + b * 0.03;
    p.torsoRotX = -0.06;
    p.rHipX = -Math.PI / 2;
    p.lHipX = -Math.PI / 2;
    p.rHipZ = 0.16;
    p.lHipZ = -0.16;
    p.rShoulderX = -0.55;
    p.lShoulderX = -0.55;
    p.rShoulderZ = 0.42;
    p.lShoulderZ = -0.42;
    p.neckRotX = 0.12;
  } else if (anim === 'limp_drag') {
    const stride = Math.sin(t * 5.2);
    const drag = Math.max(0, stride);
    p.torsoOffsetY = 2.86 - drag * 0.14;
    p.torsoRotX = 0.2 + drag * 0.08;
    p.torsoRotZ = -0.08 + drag * 0.12;
    p.rHipX = 0.35 + drag * 0.25;
    p.lHipX = -0.35 * (1 - drag) + 0.1 * drag;
    p.rShoulderX = -0.35 - stride * 0.25;
    p.lShoulderX = 0.25 + stride * 0.2;
    p.neckRotX = 0.08;
    plant();
  } else if (anim === 'magnet_brace') {
    const shiver = Math.sin(t * 26) * 0.05;
    p.torsoOffsetY = 2.94;
    p.torsoRotX = -0.14;
    p.torsoRotZ = shiver * 0.6;
    p.rShoulderZ = -1.32 + shiver;
    p.lShoulderZ = 1.32 - shiver;
    p.rShoulderX = -0.38;
    p.lShoulderX = -0.38;
    p.rHipZ = -0.16;
    p.lHipZ = 0.16;
    p.rHipX = -0.1;
    p.lHipX = 0.1;
    p.neckRotX = -0.12;
    plant();
  }
  return p;
}

const AnkleChain: React.FC<{ x?: number; count: number; startZ: number; step: number; linkScale: number; ballRadius?: number; scale?: number }> = ({
  x = -0.5,
  count,
  startZ,
  step,
  linkScale,
  ballRadius = 0,
  scale = 1,
}) => (
  <group position={[x, 0.34 * linkScale, 0]} scale={scale}>
    {Array.from({ length: count }, (_, idx) => (
      <mesh
        key={idx}
        position={[0, 0, startZ - idx * step]}
        rotation={[idx % 2 === 0 ? Math.PI / 2 : 0, Math.PI / 2, 0]}
        castShadow
      >
        <torusGeometry args={[0.24 * linkScale, 0.08 * linkScale, 8, 16]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
      </mesh>
    ))}
    {ballRadius > 0 && (
      <mesh position={[0, ballRadius * 0.5, startZ - count * step - 0.25]} castShadow>
        <sphereGeometry args={[ballRadius, 14, 12]} />
        <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.4} />
      </mesh>
    )}
  </group>
);

const SILHOUETTE_MAT = new THREE.MeshBasicMaterial({ color: '#07070C' });

export const R6Character: React.FC<R6CharacterProps> = ({
  look: lookProp,
  scaleOverride,
  position,
  rotationY,
  rotationX = 0,
  rotationZ = 0,
  anim,
  prevAnim,
  blend = 1,
  gaitDistance,
  propScale = 1,
  poseAdd,
  aim,
  animTime,
  animU = 1,
  expression: expressionProp,
  prop = 'none',
  actorId,
  gaze,
}) => {
  const frame = useStoryFrame();
  const animT = animTime ?? frame / 30;
  const expression = (isBlockyAnim(anim) && blockyFace(anim, animT, animU)) || expressionProp;
  const look = lookProp ?? CHARACTER_PRESETS.kid_boy;
  // silhouette actors: every mesh (hair, face decals, props too) becomes one flat ink-black material, no shadows
  const silRef = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => {
    if (!look.silhouette || !silRef.current) return;
    silRef.current.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.material = SILHOUETTE_MAT;
      m.castShadow = false;
      m.receiveShadow = false;
    });
  });

  // ---- resolve the constructor look into concrete colors ----
  const skin = resolveSkin(look.skin);
  const hair = resolveHairColors(look.hair);
  const topStyle = look.top.style;
  const topColor = resolveColor(look.top.color);
  const topSecondary = look.top.secondary
    ? resolveColor(look.top.secondary)
    : topStyle === 'tshirt'
    ? topColor
    : shade(topColor, 0.6);
  const sleeves =
    look.top.sleeves ??
    (topStyle === 'tank' ? 'none' : topStyle === 'tshirt' || topStyle === 'polo' || topStyle === 'dress' ? 'short' : 'long');
  const sleeveColor = sleeveColorFor(topStyle, topColor, topSecondary);
  const bottom =
    topStyle === 'dress' ? { style: 'skirt' as const, color: look.top.color, legs: look.bottom.legs } : look.bottom;
  const bottomColor = resolveColor(bottom.color);
  const legColor = resolveColor(bottom.legs, skin);
  const shoeStyle = look.shoes.style ?? 'sneakers';
  const shoeColor = resolveColor(look.shoes.color);
  const soleColor = resolveColor(look.shoes.sole, shoeStyle === 'sneakers' ? '#F8FAFC' : shade(shoeColor, 0.55));
  const accessories = normalizeAccessories(look.accessories);
  const facialHair = look.facialHair ?? 'none';
  const facialHairColor = resolveColor(look.facialHairColor, hair.color);

  const headGeo = useMemo(() => buildBeveledHeadGeometry(), []);
  const faceTexture = useMemo(
    () =>
      createFaceTexture(skin, expression, {
        freckles: look.freckles,
        blush: look.blush,
        stubble: facialHair === 'stubble' || facialHair === 'beard' ? facialHairColor : undefined,
      }),
    [skin, expression, look.freckles, look.blush, facialHair, facialHairColor]
  );
  const torsoMaterials = useMemo(() => {
    const mk = (face: 'front' | 'back' | 'side') =>
      new THREE.MeshStandardMaterial({ map: createTopTexture(topStyle, topColor, topSecondary, skin, face), roughness: 0.5 });
    const side = mk('side');
    // BoxGeometry face order: +x, -x, +y, -y, +z (front), -z (back)
    return [side, side, side, side, mk('front'), mk('back')];
  }, [topStyle, topColor, topSecondary, skin]);
  const sleeveTexture = useMemo(
    () => createSleeveTexture(topStyle, topColor, topSecondary),
    [topStyle, topColor, topSecondary]
  );
  const jeansTexture = useMemo(
    () => (bottom.style === 'jeans' ? createJeansTexture(bottomColor) : null),
    [bottom.style, bottomColor]
  );
  const counterTexture = useMemo(() => createWordCounterTexture(prop), [prop]);
  // Studio-imported classic clothing + face decal (robloxCast.ts); hooks always run, textures only when set.
  const rb = look.roblox;
  const rbSkin = rb?.skin ?? skin;
  const rbShirt = useRobloxTexture(rb?.shirt);
  const rbPants = useRobloxTexture(rb?.pants);
  const rbFace = useRobloxTexture(rb ? faceFor(rb, expression) : undefined);
  const rig = useStudioRig(rb?.model, loadObjRaw);
  // one clone per actor: a three.js object can only have one parent
  const P = useMemo(() => {
    if (!rig) return null;
    const parts = Object.fromEntries(Object.entries(rig.parts).map(([k, g]) => [k, g.clone()])) as Record<RigPart, THREE.Group>;
    // hair tucked under a cap: hide the export's hair/hat handles on the head
    if (rb?.hideHair) parts.head.traverse((o) => { if (o.userData?.handle) o.visible = false; });
    // trousers over a skirted export: hide the skirt so it does not poke out under the hoodie
    if (rb?.trousers) parts.torso.traverse((o) => { if (o.userData?.lowTorso) o.visible = false; });
    return parts;
  }, [rig, rb?.hideHair, rb?.trousers]);
  // girls' real Studio face: lids, pupils, brows move every frame (blink, darts, expression)
  const mouthTex = useRobloxTexture(rb?.faceRig ? mouthPath(expression) : undefined);
  if (P && rb?.faceRig && rig?.customHead) animateStudioFace(P.head, expression, frame, actorId ?? rb.model ?? '', mouthTex, gaze);
  const legProps = {
    bottomStyle: bottom.style,
    bottomColor,
    legColor,
    jeansTexture,
    shoeStyle,
    shoeColor,
    soleColor,
  };

  // Deterministic frame-based procedural joint rotations (30 fps)
  const t = frame / 30;

  // Pose of the current anim, cross-faded from the previous anim for a few frames after a switch.
  // gait phase: stride ~ 4.4 studs per cycle like a Roblox walk; standing still uses the default 9 rad/s
  const phase = gaitDistance !== undefined ? (gaitDistance / 4.4) * Math.PI * 2 : t * 9;
  const curPose = computePose(anim, t, phase, animT, animU);
  const pose =
    prevAnim && prevAnim !== anim && blend < 1
      ? mixPose(computePose(prevAnim, t, phase, 99, 1), curPose, blend * blend * (3 - 2 * blend))
      : { ...curPose };
  // hand-made moment pose: degrees for rotations, studs for offsets
  if (poseAdd) {
    const P = pose as unknown as Record<string, number>;
    for (const [k, v] of Object.entries(poseAdd)) {
      if (!(k in P)) continue;
      P[k] += /Offset|bodyY|D[XYZ]$/.test(k) ? v : THREE.MathUtils.degToRad(v);
    }
  }
  // contact: point an arm straight at a body point of another actor (hand on their wrist, arm, shoulder...)
  if (aim) {
    const P = pose as unknown as Record<string, number>;
    const invTorso = new THREE.Quaternion()
      .setFromEuler(new THREE.Euler(P.torsoRotX, P.torsoRotY, P.torsoRotZ, 'XYZ'))
      .invert();
    for (const side of ['r', 'l'] as const) {
      const p = aim[side];
      if (!p) continue;
      const pre = side === 'r' ? 'rShoulder' : 'lShoulder';
      P[`${pre}DX`] = 0;
      P[`${pre}DY`] = 0;
      P[`${pre}DZ`] = 0;
      const localP = new THREE.Vector3(
        p[0] - P.torsoOffsetX,
        p[1] - P.torsoOffsetY,
        p[2] - (P.torsoOffsetZ ?? 0)
      ).applyQuaternion(invTorso);
      const sx = side === 'r' ? -1.5 : 1.5;
      const sy = 0.5;
      const d = new THREE.Vector3(localP.x - sx, localP.y - sy, localP.z).normalize();
      // arm hangs along -Y; with Euler 'YXZ' (Y=0): dir = (sin z, -cos z cos x, -cos z sin x)
      P[`${pre}Z`] = Math.asin(THREE.MathUtils.clamp(d.x, -1, 1));
      P[`${pre}X`] = Math.atan2(-d.z, -d.y);
      P[`${pre}Y`] = 0;
    }
  }
  const {
    torsoOffsetX, torsoOffsetY, torsoRotX, torsoRotY, torsoRotZ,
    neckRotX, neckRotY, neckRotZ,
    rShoulderX, rShoulderZ, lShoulderX, lShoulderZ,
    rHipX, rHipZ, lHipX, lHipZ,
    rShoulderY, lShoulderY, bodyRotX, bodyRotY, bodyRotZ, bodyY,
    rHipY, lHipY, torsoOffsetZ,
    rShoulderDX, rShoulderDY, rShoulderDZ, lShoulderDX, lShoulderDY, lShoulderDZ, rHipDX, rHipDY, rHipDZ, lHipDX, lHipDY, lHipDZ,
  } = pose;

  return (
    // userData.noink: PostFX keeps characters out of the world ink outlines (characters keep their own look)
    <group
      ref={silRef}
      position={position}
      rotation={[rotationX, rotationY, rotationZ]}
      scale={
        look.silhouette
          ? [(scaleOverride ?? look.scale ?? 1), (scaleOverride ?? look.scale ?? 1) * (look.stretch ?? 1), (scaleOverride ?? look.scale ?? 1) * 0.04]
          : (scaleOverride ?? look.scale ?? 1)
      }
      userData={{ noink: true }}
    >
      {/* Optional Creepy Shadow Tendrils under feet (like Shadow Tag ref_4_t2) */}
      {prop === 'creepy_shadow' && (
        <group position={[0, 0.04, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.45, 24]} />
            <meshBasicMaterial color="#050505" />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2 + Math.sin(t * 4 + i) * 0.15;
            return (
              <mesh
                key={i}
                position={[Math.cos(ang) * 1.5, 0.01, Math.sin(ang) * 1.5]}
                rotation={[-Math.PI / 2, 0, -ang]}
              >
                <coneGeometry args={[0.22, 1.3, 4]} />
                <meshBasicMaterial color="#050505" />
              </mesh>
            );
          })}
        </group>
      )}
      {(prop === 'chain_small' || prop === 'chain_robe' || prop === 'chain_long' || prop === 'chain_giant') && (
        <>
          <AnkleChain
            x={-0.5}
            count={prop === 'chain_small' ? 2 : prop === 'chain_giant' ? 8 : 7}
            startZ={prop === 'chain_robe' ? -1.25 : -0.65}
            step={prop === 'chain_small' ? 0.52 : prop === 'chain_giant' ? 0.85 : 0.72}
            linkScale={prop === 'chain_small' ? 0.75 : prop === 'chain_giant' ? 1.45 : 1.05}
            ballRadius={prop === 'chain_small' ? 0 : prop === 'chain_giant' ? 0.72 : 0.42}
            scale={propScale}
          />
          {prop === 'chain_giant' && (
            <AnkleChain x={0.5} count={7} startZ={-0.75} step={0.85} linkScale={1.45} ballRadius={0.72} scale={propScale} />
          )}
        </>
      )}
      <ShadowAura prop={prop} t={t} />

      {/* whole-body pivot at the feet (blocky fall / faint / spin), then HumanoidRootPart / Torso Pivot */}
      <group position={[0, bodyY, 0]} rotation={[bodyRotX, bodyRotY, bodyRotZ]}>
      <group
        position={[torsoOffsetX, torsoOffsetY, torsoOffsetZ]}
        rotation={[torsoRotX, torsoRotY, torsoRotZ]}
      >
        {/* 1. TORSO (2 x 2 x 1 studs) with textured clothing */}
        {P && rb?.hoodie && <HoodieTorso color={rb.hoodie} />}
        {P && rb?.aloha && <AlohaTorso color={rb.aloha} />}
        {P && rb?.lei && <FlowerLei />}
        {P && rb?.cloak && <Cloak color={rb.cloak} />}
        {P && rb?.tabard && <Tabard color={rb.tabard} />}
        {P && rb?.apron && <Apron color={rb.apron} />}
        {P ? (
          <primitive object={P.torso} />
        ) : rb ? (
          <TemplatePart size={[2, 2, 1]} skin={rbSkin} rects={TORSO} pants={rbPants} shirt={rbShirt} />
        ) : (
          <>
            <RoundedBox args={[2.0, 2.0, 1.0]} radius={0.08} smoothness={4} castShadow receiveShadow>
              <meshStandardMaterial color={topColor} roughness={0.5} />
            </RoundedBox>
            <mesh castShadow receiveShadow material={torsoMaterials}>
              <boxGeometry args={[1.90, 1.90, 1.01]} />
            </mesh>
            {bottom.style === 'skirt' && <Skirt color={bottomColor} />}
          </>
        )}

        {prop === 'star_backpack' && (
          <group scale={propScale}><StarBackpack /></group>
        )}
        {prop === 'prize_apron' && (
          <group scale={[1, propScale, 1]}><PrizeApron /></group>
        )}

        {/* Backpack prop on back of torso */}
        {prop === 'backpack' && (
          <group position={[0, 0.1 + (propScale - 1) * 0.35, -0.72 - (propScale - 1) * 0.3]} scale={propScale}>
            <RoundedBox args={[1.5, 1.6, 0.55]} radius={0.12} smoothness={3} castShadow>
              <meshStandardMaterial color="#EF4444" roughness={0.5} />
            </RoundedBox>
            <RoundedBox position={[0, -0.25, -0.25]} args={[1.1, 0.75, 0.25]} radius={0.08} castShadow>
              <meshStandardMaterial color="#B91C1C" roughness={0.5} />
            </RoundedBox>
          </group>
        )}

        {/* Wings & Feathers on back of torso */}
        {prop === 'feathers_two' && (
          <group position={[0, 0.2, -0.56]} scale={propScale}>
            <mesh position={[-0.35, 0.15, -0.1]} rotation={[0.35, 0, 0.45]} castShadow>
              <boxGeometry args={[0.24, 1.1, 0.08]} />
              <meshStandardMaterial color="#E2E8F0" roughness={0.85} />
            </mesh>
            <mesh position={[0.28, -0.05, -0.12]} rotation={[0.25, 0, -0.55]} castShadow>
              <boxGeometry args={[0.22, 0.95, 0.08]} />
              <meshStandardMaterial color="#CBD5E1" roughness={0.85} />
            </mesh>
          </group>
        )}

        {(prop === 'wings_giant' || prop === 'wings_medium' || prop === 'wings_baker' || prop === 'wings_small' || prop === 'wings_falling' || prop === 'wings_dark') && (() => {
          const isGiant = prop === 'wings_giant';
          const isSmall = prop === 'wings_small';
          const isFalling = prop === 'wings_falling';
          const isDark = prop === 'wings_dark';
          const wScale = (isGiant ? 1.85 : isSmall ? 0.65 : 1.05) * propScale;
          const mainCol = isDark ? '#1E293B' : isFalling ? '#CBD5E1' : '#F8FAFC';
          const tipCol = isDark ? '#0F172A' : isFalling ? '#94A3B8' : '#E0F2FE';
          const flap = isFalling ? -0.35 : Math.sin(t * (isGiant ? 3.5 : 7.0)) * 0.16;
          return (
            <group position={[0, 0.3, -0.58]} scale={wScale}>
              {[-1, 1].map((s) => (
                <group key={s} position={[s * 0.55, 0.2, 0]} rotation={[isFalling ? 0.35 : 0.1, s * (0.28 - flap), s * (isFalling ? -0.45 : 0.18 + flap)]}>
                  <RoundedBox position={[s * 1.1, 0.3, 0]} args={[2.2, 1.15, 0.16]} radius={0.06} smoothness={2} castShadow>
                    <meshStandardMaterial color={mainCol} roughness={0.55} />
                  </RoundedBox>
                  <RoundedBox position={[s * 2.05, -0.15, -0.04]} args={[1.4, 0.85, 0.14]} radius={0.06} smoothness={2} castShadow>
                    <meshStandardMaterial color={tipCol} roughness={0.6} />
                  </RoundedBox>
                  {!isFalling && (
                    <RoundedBox position={[s * 1.45, -0.6, -0.02]} args={[1.5, 0.65, 0.12]} radius={0.05} smoothness={2} castShadow>
                      <meshStandardMaterial color={mainCol} roughness={0.6} />
                    </RoundedBox>
                  )}
                </group>
              ))}
            </group>
          );
        })()}

        {prop === 'chain_robe' && (
          <group position={[0, -1.45, -0.04]} scale={propScale}>
            <RoundedBox args={[2.68, 2.55, 2.02]} radius={0.12} smoothness={2} castShadow receiveShadow>
              <meshStandardMaterial color="#1E293B" roughness={0.85} />
            </RoundedBox>
            <mesh position={[0, -1.16, 0]}>
              <boxGeometry args={[2.76, 0.22, 2.1]} />
              <meshStandardMaterial color="#991B1B" roughness={0.65} />
            </mesh>
          </group>
        )}

        {/* Knitted winter scarf worn around neck + hanging striped tail on chest */}
        {prop === 'scarf_worn' && (
          <group position={[0, 0.96, 0]} scale={propScale}>
            <RoundedBox args={[1.45, 0.34, 1.35]} radius={0.14} smoothness={3} castShadow>
              <meshStandardMaterial color="#9E2A2B" roughness={0.85} />
            </RoundedBox>
            <mesh position={[0, 0.02, 0.69]}>
              <boxGeometry args={[0.92, 0.22, 0.04]} />
              <meshStandardMaterial color="#EFE6D5" roughness={0.85} />
            </mesh>
            <RoundedBox position={[0.28, -0.45, 0.56]} rotation={[0.08, 0, -0.1]} args={[0.42, 0.95, 0.18]} radius={0.06} smoothness={2} castShadow>
              <meshStandardMaterial color="#9E2A2B" roughness={0.85} />
            </RoundedBox>
            <mesh position={[0.28, -0.58, 0.655]} rotation={[0.08, 0, -0.1]}>
              <boxGeometry args={[0.38, 0.22, 0.03]} />
              <meshStandardMaterial color="#D99B26" roughness={0.85} />
            </mesh>
          </group>
        )}

        {/* Magnetic kitchen cutlery, skillet & fridge door plate stuck to body */}
        {prop === 'magnet_kitchen' && (
          <group scale={propScale}>
            {/* Silver skillet pan stuck diagonally on chest */}
            <group position={[-0.35, -0.05, 0.62]} rotation={[Math.PI / 2, 0.35, 0.4]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.62, 0.56, 0.16, 18]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0, 0.72]}>
                <boxGeometry args={[0.16, 0.1, 0.85]} />
                <meshStandardMaterial color="#DC2626" roughness={0.45} />
              </mesh>
            </group>
            {/* Steel forks & spoons clinging across chest */}
            {[
              [0.45, 0.35, 0.58, 0.45],
              [0.12, -0.45, 0.58, -0.55],
              [-0.65, 0.52, 0.54, 1.1],
              [0.62, -0.18, 0.56, 0.85],
            ].map(([fx, fy, fz, frot], i) => (
              <group key={i} position={[fx, fy, fz]} rotation={[0, 0, frot]}>
                <mesh castShadow>
                  <boxGeometry args={[0.12, 0.82, 0.06]} />
                  <meshStandardMaterial color="#E2E8F0" metalness={0.85} roughness={0.2} />
                </mesh>
                <mesh position={[0, 0.44, 0]} castShadow>
                  <boxGeometry args={[0.24, 0.22, 0.07]} />
                  <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} />
                </mesh>
              </group>
            ))}
            {/* Mini stainless fridge door panel stuck to back/side when propScale > 1.2 */}
            <RoundedBox position={[0.15, 0.05, -0.72]} rotation={[0.08, 0.12, -0.08]} args={[1.65, 2.25, 0.22]} radius={0.08} smoothness={2} castShadow>
              <meshStandardMaterial color="#CBD5E1" metalness={0.65} roughness={0.25} />
            </RoundedBox>
            <mesh position={[-0.45, 0.15, -0.86]}>
              <boxGeometry args={[0.12, 0.9, 0.1]} />
              <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        )}

        {/* Magnetic steel rulers & compasses stuck to torso (classroom) */}
        {prop === 'magnet_rulers' && (
          <group scale={propScale}>
            {[
              [-0.35, 0.25, 0.58, 0.4],
              [0.32, -0.15, 0.59, -0.65],
              [0.0, 0.55, 0.57, 1.35],
            ].map(([rx, ry, rz, rr], i) => (
              <group key={i} position={[rx, ry, rz]} rotation={[0, 0, rr]}>
                <RoundedBox args={[0.24, 1.55, 0.08]} radius={0.02} smoothness={2} castShadow>
                  <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.22} />
                </RoundedBox>
                <mesh position={[0, 0, 0.045]}>
                  <boxGeometry args={[0.06, 1.35, 0.02]} />
                  <meshStandardMaterial color="#334155" />
                </mesh>
              </group>
            ))}
          </group>
        )}

        {/* Bottle caps, nails & bolts stuck to chest like walking scrap heap (hallway) */}
        {prop === 'magnet_trash' && (
          <group scale={propScale}>
            {[
              [-0.55, 0.48, 0.56, '#DC2626'],
              [0.42, 0.28, 0.57, '#2563EB'],
              [-0.18, -0.32, 0.58, '#FACC15'],
              [0.58, -0.42, 0.55, '#16A34A'],
              [0.05, 0.58, 0.56, '#94A3B8'],
            ].map(([cx, cy, cz, col], i) => (
              <mesh key={i} position={[cx as number, cy as number, cz as number]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.22, 0.24, 0.1, 12]} />
                <meshStandardMaterial color={col as string} metalness={0.65} roughness={0.3} />
              </mesh>
            ))}
            {[
              [-0.4, -0.12, 0.62, 0.5],
              [0.25, 0.52, 0.62, -0.4],
              [0.35, -0.58, 0.6, 1.2],
            ].map(([nx, ny, nz, nr], i) => (
              <mesh key={`n${i}`} position={[nx, ny, nz]} rotation={[0.2, 0, nr]} castShadow>
                <cylinderGeometry args={[0.06, 0.04, 0.72, 8]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} />
              </mesh>
            ))}
          </group>
        )}

        {/* Heavy construction steel pipes clinging across chest (stays below chin so face is clear) */}
        {prop === 'magnet_pipes' && (
          <group position={[0, -0.22, 0]} scale={propScale}>
            {[
              [0, 0.08, 0.66, 0.35, 0.20, 2.2, '#64748B'],
              [0.08, -0.24, 0.72, -0.45, 0.18, 2.0, '#94A3B8'],
              [-0.12, 0.26, 0.64, 0.15, 0.16, 1.9, '#475569'],
            ].map(([px, py, pz, pr, rad, len, col], i) => (
              <group key={i} position={[px as number, py as number, pz as number]} rotation={[0, 0, (pr as number) + Math.PI / 2]}>
                <mesh castShadow>
                  <cylinderGeometry args={[rad as number, rad as number, len as number, 12]} />
                  <meshStandardMaterial color={col as string} metalness={0.78} roughness={0.32} />
                </mesh>
                <mesh position={[0, (len as number) * 0.45, 0]}>
                  <cylinderGeometry args={[(rad as number) * 1.25, (rad as number) * 1.25, 0.14, 12]} />
                  <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.28} />
                </mesh>
              </group>
            ))}
          </group>
        )}

        {/* 2. NECK & HEAD */}
        <group position={[0, 1.0, 0]} rotation={[neckRotX, neckRotY, neckRotZ]}>
          <group position={[0, 0.62, 0]}>
            {P && <primitive object={P.head} />}
            {P && rb?.hairFlower && <HairFlower color={rb.hairFlower} />}
            {P && rb?.hood && <Hood color={rb.hood} />}
            {P && rb?.helmet && <Helmet />}
            {/* Beveled Roblox Cylinder Head */}
            <mesh geometry={headGeo} castShadow receiveShadow visible={!rig?.customHead}>
              <meshStandardMaterial color={skin} roughness={0.38} />
            </mesh>
            {/* Front Face Decal Wrap (+Z) */}
            <mesh visible={(!rb || !!rbFace) && !rig?.customHead}>
              <cylinderGeometry args={[0.626, 0.626, 0.94, 28, 1, true, -Math.PI / 3, (2 * Math.PI) / 3]} />
              <meshStandardMaterial map={rb ? rbFace : faceTexture} transparent={!!rb} roughness={0.38} />
            </mesh>

            {/* Studio heads are bigger than the procedural one: lift + grow the cap so it sits on top, not over the eyes */}
            {P && rb?.hideHair && (<group position={[0, -0.1, 0]} scale={1.06}>{accessories.map((acc, i) => <HeadAccessory key={`${acc.type}-${i}`} spec={acc} />)}</group>)}
            {/* a Studio export brings its own hair + accessories */}
            {!P && (
              <>
                <FacialHairMesh type={facialHair} color={facialHairColor} />
                <HairSystem style={look.hair.style} color={hair.color} highlight={hair.highlight} ombre={hair.ombre} />
                {accessories.map((acc, i) => (
                  <HeadAccessory key={`${acc.type}-${i}`} spec={acc} />
                ))}
              </>
            )}

            {/* Optional Glowing Halo above Head (like The Three Tokens ref_5) */}
            {(prop === 'halo_gold' || prop === 'halo_red' || prop === 'counter_0') && (
              <mesh position={[0, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.58, 0.08, 12, 32]} />
                <meshStandardMaterial
                  color={prop === 'halo_red' ? '#EF4444' : '#FDE047'}
                  emissive={prop === 'halo_red' ? '#DC2626' : '#FACC15'}
                  emissiveIntensity={0.85}
                  roughness={0.2}
                />
              </mesh>
            )}

            {/* White X Tape over Mouth at Night (for 'mouth_tape' prop) */}
            {prop === 'mouth_tape' && (
              <group position={[0, -0.18, 0.635]}>
                <mesh rotation={[0, 0, 0.35]}>
                  <boxGeometry args={[0.46, 0.11, 0.02]} />
                  <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
                </mesh>
                <mesh rotation={[0, 0, -0.35]}>
                  <boxGeometry args={[0.46, 0.11, 0.02]} />
                  <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
                </mesh>
              </group>
            )}

            {/* Floating 3D Word Counter Hologram above Head */}
            {counterTexture && (
              <group
                position={[0, 1.38 + Math.sin(t * 4) * 0.04, 0]}
                rotation={[0, -rotationY - torsoRotY - neckRotY, 0]}
                scale={
                  prop === 'counter_2' || prop === 'counter_1' || prop === 'bat_1' || prop === 'bat_0'
                    ? [1.22, 1.22, 1.22]
                    : prop === 'counter_3' || prop === 'counter_0' || prop === 'bat_10' || prop === 'bat_3'
                    ? [1.12, 1.12, 1.12]
                    : [1.0, 1.0, 1.0]
                }
              >
                <mesh position={[0, 0, 0.004]}>
                  <planeGeometry args={[1.95, 0.84]} />
                  <meshBasicMaterial map={counterTexture} transparent side={THREE.FrontSide} />
                </mesh>
                <mesh position={[0, 0, -0.004]} rotation={[0, Math.PI, 0]}>
                  <planeGeometry args={[1.95, 0.84]} />
                  <meshBasicMaterial map={counterTexture} transparent side={THREE.FrontSide} />
                </mesh>
              </group>
            )}
          </group>
        </group>

        {/* 3. RIGHT ARM (-1.5 X) with 3D Sleeve + Exposed Skin Hand */}
        <group position={[-1.5 + rShoulderDX, 0.5 + rShoulderDY, rShoulderDZ]} rotation={[rShoulderX, rShoulderY, rShoulderZ, 'YXZ']}>
          {P && rb?.hoodie && <HoodieSleeve color={rb.hoodie} />}
          {P && rb?.aloha && <AlohaSleeve color={rb.aloha} skin={rbSkin} />}
          {P ? (
            <primitive object={P.rArm} />
          ) : rb ? (
            <TemplatePart size={[1, 2, 1]} position={[0, -0.5, 0]} skin={rbSkin} rects={RIGHT_LIMB} shirt={rbShirt} />
          ) : (
            <ArmSleeve skin={skin} sleeves={sleeves} color={sleeveColor} texture={sleeveTexture} />
          )}
          {isBlockyProp(prop) && (
            <group position={[0, -1.45, 0]}>
              <BlockyProp id={prop} t={t} hand scale={propScale} />
            </group>
          )}

          {/* Wristwatch band + glowing face when checking time */}
          {anim === 'check_watch' && (
            <group position={[0, -1.22, 0]}>
              <mesh>
                <boxGeometry args={[1.08, 0.24, 1.08]} />
                <meshStandardMaterial color="#1E293B" roughness={0.4} />
              </mesh>
              <mesh position={[-0.55, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.24, 0.24, 0.08, 16]} />
                <meshStandardMaterial color="#FEF3C7" emissive="#38BDF8" emissiveIntensity={0.85} />
              </mesh>
              <mesh position={[0, 0, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.22, 0.22, 0.08, 16]} />
                <meshStandardMaterial color="#FEF3C7" emissive="#38BDF8" emissiveIntensity={0.85} />
              </mesh>
            </group>
          )}

          {/* Held Props in Right Hand */}
          {prop === 'bloxy_cola' && (
            <group position={[0, -1.55, 0.45]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.24, 0.24, 0.72, 16]} />
                <meshStandardMaterial color="#92400E" roughness={0.25} metalness={0.3} />
              </mesh>
            </group>
          )}

          {prop === 'hammer' && (
            <group position={[0, -1.45, 0.55]} rotation={[Math.PI / 3, 0, 0]}>
              {/* Wooden handle */}
              <mesh castShadow>
                <cylinderGeometry args={[0.08, 0.10, 1.8, 12]} />
                <meshStandardMaterial color="#78350F" roughness={0.6} />
              </mesh>
              {/* Iron hammer head */}
              <RoundedBox position={[0, 0.85, 0]} args={[0.28, 0.28, 0.85]} radius={0.05} castShadow>
                <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
              </RoundedBox>
            </group>
          )}

          {prop === 'binoculars' && (
            <group position={[0.45, -1.35, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
              {[-0.22, 0.22].map((bx, i) => (
                <group key={i} position={[bx, 0, 0]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.18, 0.14, 0.65, 16]} />
                    <meshStandardMaterial color="#0F172A" roughness={0.4} />
                  </mesh>
                  <mesh position={[0, 0.33, 0]}>
                    <cylinderGeometry args={[0.16, 0.16, 0.04, 16]} />
                    <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.4} />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {prop === 'pointer' && (
            <group position={[0, -1.45, 0.6]} rotation={[Math.PI / 3, 0, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.05, 0.08, 2.6, 12]} />
                <meshStandardMaterial color="#FDE047" />
              </mesh>
            </group>
          )}

          {prop === 'pan' && (
            <group position={[0, -1.5, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.55, 0.5, 0.16, 20]} />
                <meshStandardMaterial color="#1F2937" metalness={0.6} roughness={0.3} />
              </mesh>
            </group>
          )}

          {prop === 'broom' && (
            <group position={[0, -1.55, 0.35]}>
              {/* straw broom: wooden handle through the fist, bound straw head at the bottom */}
              <mesh castShadow position={[0, -0.6, 0]}>
                <cylinderGeometry args={[0.07, 0.07, 3.6, 10]} />
                <meshStandardMaterial color="#9A6B3F" roughness={0.75} />
              </mesh>
              <mesh position={[0, -2.35, 0]}>
                <cylinderGeometry args={[0.16, 0.16, 0.22, 10]} />
                <meshStandardMaterial color="#B23A2E" roughness={0.5} />
              </mesh>
              <mesh castShadow position={[0, -2.85, 0]} scale={[1, 1, 0.45]}>
                <cylinderGeometry args={[0.2, 0.62, 0.85, 12]} />
                <meshStandardMaterial color="#E2C275" roughness={0.9} />
              </mesh>
            </group>
          )}

          {prop === 'shears' && (
            <group position={[0, -1.62, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
              {/* Red shear handles */}
              {[-0.14, 0.14].map((hx, i) => (
                <mesh key={i} position={[hx, -0.35, 0]} castShadow>
                  <boxGeometry args={[0.14, 0.58, 0.1]} />
                  <meshStandardMaterial color="#DC2626" roughness={0.45} />
                </mesh>
              ))}
              {/* Brass pivot pin */}
              <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.08, 0.08, 0.14, 12]} />
                <meshStandardMaterial color="#FACC15" metalness={0.7} roughness={0.25} />
              </mesh>
              {/* Animated snipping steel blades */}
              {[-1, 1].map((side) => (
                <group key={side} position={[side * 0.05, 0.0, 0]} rotation={[0, 0, side * (0.14 + Math.sin(t * 14) * 0.14)]}>
                  <mesh position={[0, 0.56, side * 0.015]} castShadow>
                    <boxGeometry args={[0.14, 1.05, 0.05]} />
                    <meshStandardMaterial color="#E2E8F0" metalness={0.8} roughness={0.22} />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {prop === 'cloud_pillow' && (
            <group position={[0.25, -1.45, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
              <RoundedBox args={[1.55, 0.65, 1.15]} radius={0.24} smoothness={4} castShadow receiveShadow>
                <meshStandardMaterial color="#FFFFFF" roughness={0.75} />
              </RoundedBox>
              {[
                [-0.52, 0.12, -0.32],
                [0.52, 0.12, -0.32],
                [-0.52, 0.12, 0.32],
                [0.52, 0.12, 0.32],
              ].map((cp, i) => (
                <mesh key={i} position={cp as [number, number, number]} castShadow>
                  <sphereGeometry args={[0.32, 12, 10]} />
                  <meshStandardMaterial color="#F8FAFC" roughness={0.8} />
                </mesh>
              ))}
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[1.6, 0.14, 1.2]} />
                <meshStandardMaterial color="#BAE6FD" roughness={0.6} />
              </mesh>
            </group>
          )}

          {prop === 'milk_crate' && (
            <group position={[0.52, -1.48, 0.38]} rotation={[Math.PI / 2, 0, 0]} scale={propScale}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[1.38, 0.62, 1.0]} />
                <meshStandardMaterial color="#38BDF8" roughness={0.48} />
              </mesh>
              <mesh position={[0, 0.14, 0]}>
                <boxGeometry args={[1.22, 0.44, 0.84]} />
                <meshStandardMaterial color="#E0F2FE" roughness={0.5} />
              </mesh>
              {[-0.32, 0.32].map((bx) =>
                [-0.22, 0.22].map((bz) => (
                  <group key={`${bx}:${bz}`} position={[bx, 0.35, bz]}>
                    <mesh castShadow>
                      <cylinderGeometry args={[0.13, 0.17, 0.56, 12]} />
                      <meshStandardMaterial color="#FFFFFF" roughness={0.22} />
                    </mesh>
                    <mesh position={[0, 0.32, 0]}>
                      <cylinderGeometry args={[0.1, 0.1, 0.12, 12]} />
                      <meshStandardMaterial color="#0284C7" roughness={0.4} />
                    </mesh>
                  </group>
                ))
              )}
            </group>
          )}

          {prop === 'town_map' && (
            <group position={[0.55, -1.46, 0.48]} rotation={[Math.PI / 2 - 0.32, 0, 0]} scale={propScale}>
              {/* Open cream paper town map with painted blue streets and red '?' spot */}
              <mesh castShadow>
                <boxGeometry args={[1.8, 1.24, 0.06]} />
                <meshStandardMaterial color="#FEF9C3" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.12, 0.04]}>
                <boxGeometry args={[1.5, 0.16, 0.02]} />
                <meshStandardMaterial color="#38BDF8" />
              </mesh>
              <mesh position={[-0.25, 0, 0.04]}>
                <boxGeometry args={[0.16, 0.95, 0.02]} />
                <meshStandardMaterial color="#38BDF8" />
              </mesh>
              <mesh position={[0.45, -0.22, 0.045]}>
                <boxGeometry args={[0.38, 0.38, 0.02]} />
                <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={0.35} />
              </mesh>
              {/* Folded wings + matching street lines on front side (-Z for camera facing character) */}
              <mesh position={[0, 0.12, -0.04]}>
                <boxGeometry args={[1.5, 0.16, 0.02]} />
                <meshStandardMaterial color="#38BDF8" />
              </mesh>
              <mesh position={[0.25, 0, -0.04]}>
                <boxGeometry args={[0.16, 0.95, 0.02]} />
                <meshStandardMaterial color="#38BDF8" />
              </mesh>
              <mesh position={[-0.4, -0.2, -0.045]}>
                <boxGeometry args={[0.42, 0.42, 0.02]} />
                <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={0.35} />
              </mesh>
            </group>
          )}

          {prop === 'bread_loaf' && (
            <group position={[0.25, -1.5, 0.46]} rotation={[Math.PI / 2, 0.12, 0]} scale={propScale}>
              <RoundedBox args={[0.72, 0.62, 1.38]} radius={0.22} smoothness={4} castShadow receiveShadow>
                <meshStandardMaterial color="#D97706" roughness={0.62} />
              </RoundedBox>
              <RoundedBox position={[0, 0.2, 0]} args={[0.58, 0.24, 1.24]} radius={0.1} smoothness={3} castShadow>
                <meshStandardMaterial color="#92400E" roughness={0.7} />
              </RoundedBox>
              {[-0.32, 0, 0.32].map((sz, i) => (
                <mesh key={i} position={[0, 0.32, sz]} rotation={[0, 0.35, 0]}>
                  <boxGeometry args={[0.38, 0.06, 0.1]} />
                  <meshStandardMaterial color="#FDE68A" roughness={0.55} />
                </mesh>
              ))}
              {/* Cream bakery paper belly band */}
              <mesh position={[0, -0.02, 0.05]}>
                <boxGeometry args={[0.76, 0.56, 0.34]} />
                <meshStandardMaterial color="#FEF3C7" roughness={0.75} />
              </mesh>
            </group>
          )}

          {prop === 'bakery_bag' && (
            <group position={[0.18, -1.52, 0.48]} rotation={[Math.PI / 2 - 0.18, 0, 0]} scale={propScale}>
              {/* Craft brown paper bag */}
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.74, 0.96, 0.52]} />
                <meshStandardMaterial color="#B45309" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.46, 0]}>
                <boxGeometry args={[0.78, 0.16, 0.56]} />
                <meshStandardMaterial color="#92400E" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.05, 0.27]}>
                <boxGeometry args={[0.52, 0.34, 0.02]} />
                <meshStandardMaterial color="#FEF3C7" roughness={0.7} />
              </mesh>
              {/* Two golden bread tops peeking out */}
              <RoundedBox position={[-0.14, 0.68, 0]} args={[0.28, 0.48, 0.28]} radius={0.1} smoothness={3} castShadow>
                <meshStandardMaterial color="#D97706" roughness={0.6} />
              </RoundedBox>
              <RoundedBox position={[0.16, 0.62, -0.04]} args={[0.26, 0.38, 0.26]} radius={0.09} smoothness={3} castShadow>
                <meshStandardMaterial color="#F59E0B" roughness={0.6} />
              </RoundedBox>
            </group>
          )}

          {prop === 'teacup' && (
            <group position={[0.14, -1.52, 0.42]} rotation={[Math.PI / 2, 0, 0]} scale={propScale}>
              {/* Porcelain saucer */}
              <mesh castShadow>
                <cylinderGeometry args={[0.42, 0.32, 0.08, 18]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.25} />
              </mesh>
              {/* Cup body */}
              <mesh position={[0, 0.2, 0]} castShadow>
                <cylinderGeometry args={[0.28, 0.2, 0.34, 18]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.22} />
              </mesh>
              {/* Warm amber tea surface */}
              <mesh position={[0, 0.36, 0]}>
                <cylinderGeometry args={[0.24, 0.24, 0.03, 16]} />
                <meshStandardMaterial color="#B45309" roughness={0.18} />
              </mesh>
              {/* Cup handle */}
              <mesh position={[-0.3, 0.2, 0]}>
                <boxGeometry args={[0.14, 0.22, 0.08]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.25} />
              </mesh>
            </group>
          )}

          {prop === 'wrench' && (
            <group position={[0, -1.48, 0.5]} rotation={[Math.PI / 2.6, 0, 0]} scale={propScale}>
              <mesh castShadow>
                <boxGeometry args={[0.18, 1.65, 0.14]} />
                <meshStandardMaterial color="#64748B" metalness={0.75} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.85, 0]} castShadow>
                <boxGeometry args={[0.56, 0.28, 0.16]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.25} />
              </mesh>
              {[-0.2, 0.2].map((jx, i) => (
                <mesh key={i} position={[jx, 1.06, 0]} castShadow>
                  <boxGeometry args={[0.16, 0.28, 0.16]} />
                  <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.25} />
                </mesh>
              ))}
            </group>
          )}

          {prop === 'soup_ladle' && (
            <group position={[0, -1.5, 0.45]} rotation={[Math.PI / 2.2, 0, 0]} scale={propScale}>
              <mesh castShadow>
                <cylinderGeometry args={[0.06, 0.06, 1.5, 10]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.78, 0.1]} castShadow>
                <sphereGeometry args={[0.26, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.7} roughness={0.25} />
              </mesh>
            </group>
          )}

          {prop === 'wings_baker' && (
            <group position={[0, -1.45, 0.52]} scale={propScale}>
              <RoundedBox args={[1.15, 0.75, 0.95]} radius={0.06} smoothness={2} castShadow>
                <meshStandardMaterial color="#F59E0B" roughness={0.6} />
              </RoundedBox>
              <mesh position={[0, 0.39, 0]}>
                <boxGeometry args={[1.18, 0.08, 0.98]} />
                <meshStandardMaterial color="#FEF3C7" roughness={0.5} />
              </mesh>
            </group>
          )}

          {prop === 'feather_plastic' && (
            <group position={[0, -1.45, 0.46]} rotation={[0.4, 0, 0.3]} scale={propScale}>
              <RoundedBox args={[0.35, 1.15, 0.12]} radius={0.04} smoothness={2} castShadow>
                <meshStandardMaterial color="#E2E8F0" roughness={0.3} />
              </RoundedBox>
              <mesh position={[0.12, 0.25, 0.08]}>
                <boxGeometry args={[0.22, 0.35, 0.08]} />
                <meshStandardMaterial color="#FACC15" roughness={0.4} />
              </mesh>
            </group>
          )}

          {prop === 'iron_ruler' && (
            <group position={[0, -1.48, 0.56]} rotation={[0.2, 0, 0]} scale={propScale}>
              <RoundedBox args={[0.2, 0.08, 2.1]} radius={0.02} smoothness={2} castShadow>
                <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.25} />
              </RoundedBox>
              <mesh position={[0, 0.05, 0.35]}>
                <boxGeometry args={[0.21, 0.02, 0.9]} />
                <meshStandardMaterial color="#334155" />
              </mesh>
            </group>
          )}

          {prop === 'scarf_hand' && (
            <group position={[0.0, -1.72, 0.55]} rotation={[Math.PI / 2 + 0.25, 0, 0.25]} scale={0.82 * propScale}>
              <StudioModel name="knitted_scarf" />
            </group>
          )}

          {prop === 'steel_toolbox' && (
            <group position={[0.0, -1.75, 0.22]} rotation={[0, Math.PI / 2, 0]} scale={propScale}>
              <RoundedBox args={[1.25, 0.72, 0.68]} radius={0.06} smoothness={2} castShadow>
                <meshStandardMaterial color="#B91C1C" roughness={0.45} metalness={0.35} />
              </RoundedBox>
              <mesh position={[0, 0.04, 0.35]}>
                <boxGeometry args={[0.42, 0.16, 0.06]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.44, 0]}>
                <boxGeometry args={[0.56, 0.18, 0.14]} />
                <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
              </mesh>
            </group>
          )}

          {prop === 'polaroid_photo' && (
            <group position={[-0.22, -1.88, 0.42]} rotation={[Math.PI / 2 + 0.55, 0, 0]} scale={0.44 * propScale}>
              <PolaroidMesh p={[0, -0.4, 0]} />
            </group>
          )}

          {/* "utang sepuluh tahun" props. Arm raised forward (rShoulderX ~ -90): local +Z = up, local -Y = forward */}
          {prop === 'polaroid_icecream' && (
            <group position={[-0.22, -1.88, 0.42]} rotation={[Math.PI / 2 + 0.55, 0, 0]} scale={0.44 * propScale}>
              <PolaroidMesh p={[0, -0.4, 0]} variant="icecream" />
            </group>
          )}
          {prop === 'receipt_roll' && (
            <group position={[0, -2.6, 0.05]} scale={propScale}>
              <ReceiptRoll />
            </group>
          )}
          {prop === 'wallet_open' && (
            <group position={[0, -1.95, 0.42]} rotation={[Math.PI / 2, 0, 0]} scale={propScale}>
              <WalletOpen />
            </group>
          )}
          {prop === 'coins_two' && (
            <group position={[0, -1.85, 0.56]} rotation={[Math.PI / 2, 0, 0]} scale={propScale}>
              <CoinsTwo />
            </group>
          )}
          {prop === 'petition_book' && (
            <group position={[0, -1.95, 0.45]} rotation={[Math.PI / 2 - 0.25, 0, 0]} scale={0.42 * propScale}>
              <group position={[0, -1.6, 0]}>
                <PetitionBook />
              </group>
            </group>
          )}
          {prop === 'banner_roll' && (
            <group position={[0, -2.75, 0.05]} scale={propScale}>
              <BannerRoll />
            </group>
          )}
          {prop === 'school_bag' && (
            <group position={[0.75, -1.7, 0.75]} scale={propScale}>
              <SchoolBag />
            </group>
          )}
          {prop === 'bouquet' && (
            <group position={[0, -1.85, 0.25]} rotation={[Math.PI / 2, 0, 0]} scale={propScale}>
              <Bouquet />
            </group>
          )}
          {prop === 'fry_single' && (
            <group position={[0, -2.05, 0.3]} rotation={[0.3, 0, 0]} scale={propScale}>
              <SingleFry />
            </group>
          )}
          {prop === 'fries_box' && (
            <group position={[0, -1.85, 0.35]} rotation={[Math.PI / 2, 0, 0]} scale={propScale}>
              <FriesBox />
            </group>
          )}
          {prop === 'soccer_ball' && (
            <group position={[0, -2.25, 0.25]} scale={propScale}>
              <SoccerBall r={0.55} />
            </group>
          )}
          {prop === 'cap_held' && (
            <group position={[0, -2.15, 0.3]} rotation={[Math.PI, 0, 0]} scale={propScale}>
              <HeadAccessory spec={{ type: 'cap', color: '#1F2937' }} />
            </group>
          )}
          {/* "sewa pacar" props. Phones/glass like the polaroid: arm forward (rShoulderX ~ -90) shows the screen */}
          {(prop === 'phone_invite' || prop === 'phone_profile' || prop === 'phone_timer' || prop === 'phone_ring' || prop === 'phone_off') && (
            <group position={[-0.05, -1.95, 0.32]} rotation={[Math.PI / 2 + 0.55, 0, 0]} scale={0.9 * propScale}>
              <group position={[0, -0.55, 0]}>
                <PhoneScreen mode={prop.slice(6) as PhoneMode} frame={frame} />
              </group>
            </group>
          )}
          {prop === 'drink_glass' && (
            <group position={[0, -2.25, 0.2]} scale={1.3 * propScale}>
              <DrinkGlass />
            </group>
          )}
          {prop === 'two_glasses' && (
            <group position={[0, -2.25, 0.2]} scale={1.3 * propScale}>
              <group position={[-0.24, 0, 0]}><DrinkGlass /></group>
              <group position={[0.24, 0, 0.05]}><DrinkGlass color="#F2B35E" /></group>
            </group>
          )}
          {prop === 'snack_bag' && (
            <group position={[0, -2.3, 0.35]} rotation={[0.2, 0, 0]} scale={propScale}>
              <SnackBag />
            </group>
          )}
          {prop === 'handbag' && (
            <group position={[0, -2.95, 0.05]} scale={propScale}>
              <Handbag />
            </group>
          )}
          {prop === 'fruit_basket' && (
            <group position={[0, -2.55, 0.35]} scale={0.8 * propScale}>
              <StudioModel name="blender/basket_small" />
            </group>
          )}
          {prop === 'big_leaf' && (
            <group position={[0, -1.95, 0.4]} rotation={[0, Math.PI / 2, Math.PI / 2]} scale={0.45 * propScale}>
              <BigLeaf w={4} h={2} />
            </group>
          )}
          {prop === 'blanket_held' && (
            <group position={[0, -1.95, 0.35]} scale={propScale}>
              <BlanketHeld />
            </group>
          )}
          {/* "ulang waktu" props (Blender models): bag hangs from its handles in the hand */}
          {(prop === 'shop_bag' || prop === 'shop_bag_torn') && (
            <group position={[0, -3.35, 0.05]} scale={1.5 * propScale}>
              <StudioModel name={`blender/${prop}`} />
            </group>
          )}
          {prop === 'orange_held' && (
            <group position={[0, -2.25, 0.45]} scale={propScale}>
              <StudioModel name="blender/orange" />
            </group>
          )}
          {prop === 'pendant_held' && (
            <group position={[0, -3.0, 0.4]} scale={1.8 * propScale}>
              <StudioModel name="blender/pendant" />
            </group>
          )}
          {prop === 'sketch_paper' && (
            <group position={[-0.1, -1.9, 0.45]} rotation={[Math.PI / 2 + 0.55, 0, 0]} scale={propScale}>
              <group position={[0, -0.6, 0]}><SketchPaper /></group>
            </group>
          )}
          {prop === 'raffle_box_held' && (
            <group position={[0.45, -1.75, 0.72]} scale={0.75 * propScale}>
              <RaffleBox label='upright' />
            </group>
          )}
          {(prop === 'ticket_held' || prop === 'ticket_seat12_held' || prop === 'ticket_torn_held') && (
            <group position={[0, -1.68, 0.55]} rotation={[0.25, 0, 0]} scale={propScale}>
              <PrizeTicket label={prop === 'ticket_torn_held' ? 'grandma_torn' : prop === 'ticket_seat12_held' ? 'seat12' : 'grandma'} frame={frame} held />
            </group>
          )}
          {prop === 'paper_flower' && (
            <group position={[0, -1.85, 0.2]} rotation={[Math.PI / 2, 0, 0]} scale={propScale}>
              <PaperFlower />
            </group>
          )}
        </group>

        {/* 4. LEFT ARM (+1.5 X) with 3D Sleeve + Exposed Skin Hand */}
        <group position={[1.5 + lShoulderDX, 0.5 + lShoulderDY, lShoulderDZ]} rotation={[lShoulderX, lShoulderY, lShoulderZ, 'YXZ']}>
          {P && rb?.hoodie && <HoodieSleeve color={rb.hoodie} />}
          {P && rb?.aloha && <AlohaSleeve color={rb.aloha} skin={rbSkin} />}
          {P ? (
            <primitive object={P.lArm} />
          ) : rb ? (
            <TemplatePart size={[1, 2, 1]} position={[0, -0.5, 0]} skin={rbSkin} rects={LEFT_LIMB} shirt={rbShirt} />
          ) : (
            <ArmSleeve skin={skin} sleeves={sleeves} color={sleeveColor} texture={sleeveTexture} />
          )}
          {/* Red Lie Tokens on Left Arm (like ref_5_t10) */}
          {(prop === 'halo_gold' || prop === 'halo_red') &&
            [-0.45, -0.80, -1.15].map((ty, idx) => (
              <mesh key={idx} position={[0.52, ty, 0.12]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.13, 0.13, 0.06, 16]} />
                <meshStandardMaterial color="#DC2626" roughness={0.3} />
              </mesh>
            ))}
        </group>

        {/* 5. RIGHT LEG (-0.5 X) with Pants + Shoe + White Sole */}
        <group position={[-0.5 + rHipDX, -1.0 + rHipDY, rHipDZ]} rotation={[rHipX, rHipY, rHipZ]}>
          {P && rb?.trousers && <TrouserLeg color={rb.trousers} />}
          {P ? <primitive object={P.rLeg} /> : rb ? <TemplatePart size={[1, 2, 1]} position={[0, -1, 0]} skin={rbSkin} rects={RIGHT_LIMB} pants={rbPants} /> : <Leg {...legProps} />}
          {prop === 'stone_legs' && (
            <group>
              <RoundedBox position={[0, -1.02, 0]} args={[1.22, 2.04, 1.22]} radius={0.1} smoothness={2} castShadow receiveShadow>
                <meshStandardMaterial color="#64748B" roughness={0.92} />
              </RoundedBox>
              <mesh position={[0, -1.82, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.6, 0.42, 1.65]} />
                <meshStandardMaterial color="#475569" roughness={0.95} />
              </mesh>
            </group>
          )}
          {(prop === 'chain_small' || prop === 'chain_long' || prop === 'chain_giant') && (
            <RoundedBox position={[0, -1.72, 0]} args={[1.36, 0.36, 1.36]} radius={0.06} smoothness={2} scale={propScale} castShadow>
              <meshStandardMaterial color="#1E293B" metalness={0.8} roughness={0.35} />
            </RoundedBox>
          )}
        </group>

        {/* 6. LEFT LEG (+0.5 X) with Pants + Shoe + White Sole */}
        <group position={[0.5 + lHipDX, -1.0 + lHipDY, lHipDZ]} rotation={[lHipX, lHipY, lHipZ]}>
          {P && rb?.trousers && <TrouserLeg color={rb.trousers} />}
          {P ? <primitive object={P.lLeg} /> : rb ? <TemplatePart size={[1, 2, 1]} position={[0, -1, 0]} skin={rbSkin} rects={LEFT_LIMB} pants={rbPants} /> : <Leg {...legProps} />}
          {prop === 'chain_giant' && (
            <RoundedBox position={[0, -1.72, 0]} args={[1.38, 0.38, 1.38]} radius={0.06} smoothness={2} scale={propScale} castShadow>
              <meshStandardMaterial color="#1E293B" metalness={0.8} roughness={0.35} />
            </RoundedBox>
          )}
          {(prop === 'stone_legs' || prop === 'stone_left_leg') && (
            <group>
              <RoundedBox position={[0, -1.02, 0]} args={[1.22, 2.04, 1.22]} radius={0.1} smoothness={2} castShadow receiveShadow>
                <meshStandardMaterial color="#64748B" roughness={0.92} />
              </RoundedBox>
              <mesh position={[0, -1.82, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.65, 0.45, 1.7]} />
                <meshStandardMaterial color="#475569" roughness={0.95} />
              </mesh>
            </group>
          )}
        </group>
      </group>
      </group>
    </group>
  );
};
