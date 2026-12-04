import { useStoryFrame } from '../../storyTime';
import React, { useMemo } from 'react';

import { HouseVariantId } from '../../types/schema';
import { Box, Panel, textTex } from '../kit';
import { RoundTree } from '../town/props';
import { StudioModel } from './StudioModel';

const HOUSE_BY_VARIANT: Record<HouseVariantId, { name: string; rot: number; z: number }> = {
  blue: { name: 'House', rot: Math.PI / 2, z: -15.6 },
  yellow: { name: 'House2', rot: -Math.PI / 2, z: -16.5 },
  green: { name: 'House3', rot: Math.PI / 2, z: -17.5 },
  red: { name: 'House3', rot: Math.PI / 2, z: -17.5 },
  white: { name: 'House', rot: Math.PI / 2, z: -15.6 },
};

/**
 * Uncharted coastal cliff promontory for houses swept completely off the Maple Lane grid.
 * Flat stage deck spans x in [-20, 4.6], z in [-28, 4.8] at y = 0; east (+X) and south (+Z)
 * shear straight down 22 studs into rolling ocean waves and rocky surf.
 */
export const SeaCliffV4: React.FC<{ variant?: HouseVariantId; night?: boolean }> = ({
  variant = 'blue',
  night = false,
}) => {
  const frame = useStoryFrame();
  const t = frame / 30;
  const hSpec = HOUSE_BY_VARIANT[variant] ?? HOUSE_BY_VARIANT.blue;
  const edgeTex = useMemo(
    () =>
      textTex(
        [
          { text: 'CLIFF EDGE', size: 68, color: '#FEF08A' },
          { text: 'NOT ON MAP', size: 58, color: '#FFFFFF' },
        ],
        { w: 512, h: 256, bg: '#B91C1C', border: '#FEF08A', borderWidth: 18 }
      ),
    []
  );

  return (
    <group>
      {/* Ocean surface 22 studs below the cliff */}
      <mesh position={[20, -22, 10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[520, 520]} />
        <meshStandardMaterial color={night ? '#082F49' : '#0369A1'} roughness={0.28} metalness={0.18} />
      </mesh>

      {/* Rolling ocean wave swells & surf ridges along the base */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const swell = Math.sin(t * 2.2 + i * 1.1) * 0.9;
        const wz = -14 + i * 9;
        return (
          <group key={i}>
            <Box p={[12 + swell, -21.75, wz]} s={[16, 0.35, 3.2]} c={night ? '#0E7490' : '#0EA5E9'} rough={0.3} />
            <Box p={[6.2 + swell * 0.5, -21.65, wz + 2.4]} s={[4.2, 0.25, 2.2]} c="#E0F2FE" rough={0.65} />
          </group>
        );
      })}
      {/* Extra white foam slamming near the south-east cliff corner */}
      <Box p={[6.5 + Math.sin(t * 3.1) * 0.5, -21.6, 6.8]} s={[7.5, 0.3, 4.5]} c="#F8FAFC" rough={0.6} />
      <Box p={[11.5 - Math.sin(t * 2.4) * 0.6, -21.65, 11.0]} s={[9.5, 0.28, 3.8]} c="#E0F2FE" rough={0.5} />
      {night && <pointLight position={[12, -16, 12]} intensity={42} distance={34} color="#7DD3FC" />}

      {/* Sheer layered rocky cliff promontory below the yard (top y <= -0.3) */}
      <Box p={[-9.5, -11.5, -12.0]} s={[28.2, 22.4, 33.6]} c="#475569" rough={0.95} shadow />
      <Box p={[0.5, -7.2, -4.5]} s={[8.8, 14.0, 19.2]} c="#64748B" rough={0.92} shadow />
      <Box p={[3.8, -14.5, 3.6]} s={[4.4, 15.0, 5.2]} c="#334155" rough={0.95} shadow />
      <Box p={[5.6, -18.5, -4.0]} s={[4.2, 8.0, 18.0]} c="#334155" rough={0.95} shadow />
      <Box p={[-6.0, -19.2, 6.2]} s={[20.0, 6.5, 4.8]} c="#334155" rough={0.95} shadow />

      {/* Turf & concrete sidewalk lip perched on top (top exact y = 0.0) */}
      <Box p={[-9.5, -0.35, -14.5]} s={[28.2, 0.7, 29.0]} c="#6DBE4B" rough={0.9} shadow />
      {/* Torn sidewalk & broken asphalt road stub terminating abruptly at cliff edge x=4.6, z=4.8 */}
      <Box p={[-8.0, -0.15, -1.8]} s={[25.2, 0.3, 5.2]} c="#D6D3CE" rough={0.85} shadow />
      <Box p={[-8.2, -0.18, 2.6]} s={[25.0, 0.36, 4.4]} c="#3B4048" rough={0.85} shadow />
      {[-15, -7, 1].map((dx) => (
        <Box key={dx} p={[dx, 0.01, 2.6]} s={[3.2, 0.03, 0.35]} c="#FACC15" />
      ))}
      {/* Jagged overhang rock teeth along the precipice */}
      <Box p={[4.5, -0.45, -2.5]} s={[1.1, 0.9, 6.0]} c="#78716C" rough={0.95} />
      <Box p={[4.6, -0.5, 2.5]} s={[0.9, 1.0, 4.2]} c="#57534E" rough={0.95} />
      <Box p={[-2.0, -0.48, 4.7]} s={[12.8, 0.96, 1.0]} c="#78716C" rough={0.95} />

      {/* Hero's swapped Studio house perched precariously beside the void */}
      <StudioModel name={hSpec.name} position={[-5.2, 0, hSpec.z]} rotationY={hSpec.rot} />
      <RoundTree p={[-16.2, 0, -9.0]} scale={1.15} leaf="#3FA34D" />

      {/* Tilted hazard post & warning sign right on the cliff brink */}
      <group position={[4.1, 0, 0.4]} rotation={[0.08, -0.35, -0.14]}>
        <Box p={[0, 1.6, 0]} s={[0.24, 3.2, 0.24]} c="#78350F" shadow />
        <Box p={[0, 2.8, 0]} s={[2.4, 1.2, 0.16]} c="#B91C1C" shadow />
        <Panel p={[0, 2.8, 0.1]} w={2.2} h={1.05} map={edgeTex} />
      </group>

      {/* Broken glowing streetlamp leaning off the cliff edge */}
      <group position={[-11.5, 0, -4.4]} rotation={[0, 0, -0.04]}>
        <Box p={[0, 3.5, 0]} s={[0.35, 7, 0.35]} c="#1F2937" />
        <Box p={[0.45, 7.1, 0]} s={[1.4, 0.35, 0.8]} c="#1F2937" />
        <mesh position={[0.8, 6.85, 0]}>
          <boxGeometry args={[0.55, 0.15, 0.55]} />
          <meshStandardMaterial color="#FEF3C7" emissive="#FDE68A" emissiveIntensity={night ? 2.2 : 0.2} />
        </mesh>
        {night && <pointLight position={[0.8, 6.4, 0]} intensity={26} distance={18} color="#FDE68A" />}
      </group>
    </group>
  );
};
