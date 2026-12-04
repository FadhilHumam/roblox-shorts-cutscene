import { ThreeCanvas } from '@remotion/three';
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { lookForActor } from './characters/look';
import { ROBLOX_CAST } from './characters/robloxCast';
import { R6Character } from './components/R6Character';

/**
 * Every Studio character of the cast, front view, with its cast id under it:
 *   npx.cmd remotion still src/index.ts CastSheet out/preview/cast.png --gl=angle
 */
const IDS = Object.keys(ROBLOX_CAST);
const COLS = 7;
const W = 1920;
const H = 1080;
const ZOOM = 34; // px per stud (orthographic)
const SX = 7.6; // studs between columns
const SY = 9.6; // studs between rows
const rows = Math.ceil(IDS.length / COLS);
const cell = (i: number) => ({
  x: ((i % COLS) - (COLS - 1) / 2) * SX,
  y: ((rows - 1) / 2 - Math.floor(i / COLS)) * SY - 3.2,
});

export const CastSheet: React.FC = () => (
  <AbsoluteFill style={{ background: '#BAE6FD' }}>
    <ThreeCanvas width={W} height={H} orthographic camera={{ zoom: ZOOM, position: [0, 0, 100], near: 0.1, far: 500 }}>
      <ambientLight intensity={0.9} />
      <directionalLight position={[10, 20, 30]} intensity={2} />
      {IDS.map((id, i) => {
        const { x, y } = cell(i);
        return <R6Character key={id} look={lookForActor(id)} position={[x, y, 0]} rotationY={0} anim="idle" expression="smile" actorId={id} />;
      })}
    </ThreeCanvas>
    {IDS.map((id, i) => {
      const { x, y } = cell(i);
      return (
        <div
          key={id}
          style={{
            position: 'absolute', left: W / 2 + x * ZOOM - 120, top: H / 2 - y * ZOOM + 6, width: 240, textAlign: 'center',
            font: '700 26px "Segoe UI", Arial', color: '#0F172A',
          }}
        >
          {id}
        </div>
      );
    })}
  </AbsoluteFill>
);
