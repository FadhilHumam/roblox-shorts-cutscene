/** Costume shells drawn over a Studio character export (robloxCast `roblox.hoodie` / `roblox.trousers`):
 *  a loose hoodie (torso + hood + pocket + drawstrings, sleeves) and long trousers, slightly bigger than the body
 *  parts so the Studio uniform underneath is hidden. Parts sit in the R6 joint groups (torso centre / shoulder / hip). */
import React from 'react';
import { RoundedBox } from '@react-three/drei';
import { shade } from './clothing';
import { cached, canvasTex } from '../environments/kit';

export const HoodieTorso: React.FC<{ color: string }> = ({ color }) => (
  <group>
    {/* body: loose, hangs a bit below the waist to cover the skirt band */}
    <RoundedBox position={[0, -0.12, 0]} args={[2.22, 2.36, 1.2]} radius={0.12} smoothness={3} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.85} />
    </RoundedBox>
    {/* ribbed hem + kangaroo pocket + drawstrings */}
    <RoundedBox position={[0, -1.22, 0]} args={[2.26, 0.22, 1.24]} radius={0.06} smoothness={2}>
      <meshStandardMaterial color={shade(color, 0.8)} roughness={0.9} />
    </RoundedBox>
    <RoundedBox position={[0, -0.62, 0.62]} args={[1.3, 0.62, 0.08]} radius={0.06} smoothness={2}>
      <meshStandardMaterial color={shade(color, 0.88)} roughness={0.85} />
    </RoundedBox>
    {[-0.22, 0.22].map((x) => (
      <mesh key={x} position={[x, 0.55, 0.64]}>
        <cylinderGeometry args={[0.035, 0.035, 0.6, 6]} />
        <meshStandardMaterial color="#F1F5F9" />
      </mesh>
    ))}
    {/* hood lying on the back + collar ring */}
    <RoundedBox position={[0, 0.82, -0.62]} rotation={[0.35, 0, 0]} args={[1.5, 0.8, 0.42]} radius={0.16} smoothness={3} castShadow>
      <meshStandardMaterial color={shade(color, 0.92)} roughness={0.85} />
    </RoundedBox>
    <mesh position={[0, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.52, 0.1, 8, 20]} />
      <meshStandardMaterial color={shade(color, 0.85)} roughness={0.85} />
    </mesh>
  </group>
);

/** Sleeve in the arm group (shoulder pivot): covers the arm down to the wrist, cuff at the bottom. */
export const HoodieSleeve: React.FC<{ color: string }> = ({ color }) => (
  <group>
    <RoundedBox position={[0, -0.3, 0]} args={[1.16, 1.96, 1.16]} radius={0.1} smoothness={2} castShadow>
      <meshStandardMaterial color={color} roughness={0.85} />
    </RoundedBox>
    <RoundedBox position={[0, -1.22, 0]} args={[1.12, 0.16, 1.12]} radius={0.05} smoothness={2}>
      <meshStandardMaterial color={shade(color, 0.8)} roughness={0.9} />
    </RoundedBox>
  </group>
);

/** Trouser leg in the leg group (hip pivot), shoes stay visible below. */
export const TrouserLeg: React.FC<{ color: string }> = ({ color }) => (
  <group>
    <RoundedBox position={[0, -0.82, 0]} args={[1.08, 1.7, 1.08]} radius={0.06} smoothness={2} castShadow>
      <meshStandardMaterial color={color} roughness={0.8} />
    </RoundedBox>
    <RoundedBox position={[0, -1.62, 0]} args={[1.1, 0.12, 1.1]} radius={0.04} smoothness={2}>
      <meshStandardMaterial color={shade(color, 0.75)} roughness={0.8} />
    </RoundedBox>
  </group>
);

// ---- island outfit (robloxCast `roblox.aloha` / `lei` / `hairFlower`): floral shirt shell, flower lei, hair flower ----
const alohaTex = (base: string) =>
  cached(`aloha:${base}`, () =>
    canvasTex(256, 256, (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      let s = 7;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 26; i++) {
        c.fillStyle = shade(base, 0.72);
        c.beginPath();
        c.ellipse(rnd() * 256, rnd() * 256, 18, 7, rnd() * Math.PI, 0, Math.PI * 2);
        c.fill();
      }
      for (let i = 0; i < 22; i++) {
        const x = rnd() * 256;
        const y = rnd() * 256;
        c.fillStyle = '#FFF8EE';
        for (let k = 0; k < 5; k++) {
          c.beginPath();
          c.arc(x + Math.cos(k * 1.257) * 7, y + Math.sin(k * 1.257) * 7, 5.5, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = '#F5B82E';
        c.beginPath();
        c.arc(x, y, 3.5, 0, Math.PI * 2);
        c.fill();
      }
    }),
  );

/** Short-sleeve floral island shirt over the torso (open collar, slightly loose). */
export const AlohaTorso: React.FC<{ color: string }> = ({ color }) => {
  const map = alohaTex(color);
  return (
    <group>
      <RoundedBox position={[0, 0.02, 0]} args={[2.16, 2.08, 1.16]} radius={0.1} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial map={map} roughness={0.8} />
      </RoundedBox>
      {/* open collar flaps + button placket */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.22, 0.86, 0.6]} rotation={[0, 0, s * 0.5]}>
          <boxGeometry args={[0.42, 0.34, 0.04]} />
          <meshStandardMaterial color={shade(color, 1.15)} roughness={0.8} />
        </mesh>
      ))}
      {[0.3, -0.15, -0.6].map((y) => (
        <mesh key={y} position={[0, y, 0.6]}>
          <cylinderGeometry args={[0.06, 0.06, 0.03, 10]} />
          <meshStandardMaterial color="#FFF8EE" />
        </mesh>
      ))}
    </group>
  );
};

/** Short sleeve in the arm group (shoulder pivot): upper arm only, hand and forearm bare. */
export const AlohaSleeve: React.FC<{ color: string; skin: string }> = ({ color, skin }) => (
  <group>
    <RoundedBox position={[0, 0.25, 0]} args={[1.14, 0.9, 1.14]} radius={0.08} smoothness={2} castShadow>
      <meshStandardMaterial map={alohaTex(color)} roughness={0.8} />
    </RoundedBox>
    {/* bare forearm over the export's long sleeve */}
    <RoundedBox position={[0, -0.84, 0]} args={[1.08, 1.36, 1.08]} radius={0.08} smoothness={2} castShadow>
      <meshStandardMaterial color={skin} roughness={0.6} />
    </RoundedBox>
  </group>
);

const LEI_COLORS = ['#F2A7B8', '#F5B82E', '#FFF8EE', '#E05A47', '#B9A3DE'];

/** Flower lei around the neck (torso group, collar height). */
export const FlowerLei: React.FC = () => (
  <group position={[0, 0.95, 0.05]}>
    {Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.78, Math.sin(a) < 0 ? -0.18 - Math.abs(Math.sin(a)) * 0.35 : 0, Math.sin(a) * 0.5 + 0.08]}>
          <sphereGeometry args={[0.17, 8, 6]} />
          <meshStandardMaterial color={LEI_COLORS[i % LEI_COLORS.length]} roughness={0.7} />
        </mesh>
      );
    })}
  </group>
);

/** Hibiscus behind the ear (head group). */
export const HairFlower: React.FC<{ color: string }> = ({ color }) => (
  <group position={[0.72, 0.38, 0.18]} rotation={[0, 0.5, 0.2]}>
    {[0, 1, 2, 3, 4].map((k) => (
      <mesh key={k} position={[Math.cos(k * 1.257) * 0.17, Math.sin(k * 1.257) * 0.17, 0]} scale={[1, 1, 0.45]}>
        <sphereGeometry args={[0.15, 10, 8]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
    ))}
    <mesh position={[0, 0, 0.06]}>
      <sphereGeometry args={[0.07, 8, 6]} />
      <meshStandardMaterial color="#F5B82E" />
    </mesh>
  </group>
);


// ---- fantasy outfits (robloxCast `roblox.cloak` / `hood` / `tabard` / `apron` / `helmet`) ----
/** Travelling cloak: shoulder mantle + cape hanging down the back (torso group). */
export const Cloak: React.FC<{ color: string }> = ({ color }) => (
  <group>
    <RoundedBox position={[0, 0.82, 0]} args={[2.5, 0.42, 1.36]} radius={0.12} smoothness={2} castShadow>
      <meshStandardMaterial color={shade(color, 0.9)} roughness={0.85} />
    </RoundedBox>
    <mesh position={[0, -0.55, -0.66]} rotation={[0.08, 0, 0]} castShadow>
      <boxGeometry args={[2.3, 3.2, 0.12]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.95, 0.66]}>
      <sphereGeometry args={[0.13, 10, 8]} />
      <meshStandardMaterial color="#D9A441" metalness={0.6} roughness={0.35} />
    </mesh>
  </group>
);

/** Hood up over the head (head group): the face stays open at the front. */
export const Hood: React.FC<{ color: string }> = ({ color }) => (
  <group position={[0, 0.25, -0.12]}>
    <mesh scale={[1.05, 1.12, 1.05]} castShadow>
      <sphereGeometry args={[0.92, 16, 12, Math.PI * 0.32, Math.PI * 1.36]} />
      <meshStandardMaterial color={color} roughness={0.85} side={2} />
    </mesh>
  </group>
);

/** Guard tabard over the torso: front + back panels to mid-thigh, belt, crest. */
export const Tabard: React.FC<{ color: string }> = ({ color }) => (
  <group>
    {[1, -1].map((s) => (
      <mesh key={s} position={[0, -0.35, s * 0.58]} castShadow>
        <boxGeometry args={[1.7, 2.9, 0.08]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
    ))}
    <RoundedBox position={[0, -0.75, 0]} args={[2.12, 0.28, 1.16]} radius={0.06} smoothness={2}>
      <meshStandardMaterial color="#3A2A1E" roughness={0.7} />
    </RoundedBox>
    <mesh position={[0, 0.25, 0.64]}>
      <cylinderGeometry args={[0.38, 0.38, 0.04, 6]} />
      <meshStandardMaterial color="#D9A441" metalness={0.5} roughness={0.4} />
    </mesh>
  </group>
);

/** Merchant apron on the front of the torso. */
export const Apron: React.FC<{ color: string }> = ({ color }) => (
  <group>
    <mesh position={[0, -0.55, 0.58]} castShadow>
      <boxGeometry args={[1.8, 2.5, 0.06]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
    <mesh position={[0, -0.9, 0.62]}>
      <boxGeometry args={[1.1, 0.5, 0.04]} />
      <meshStandardMaterial color={shade(color, 0.8)} roughness={0.85} />
    </mesh>
  </group>
);

/** Kettle helmet (head group). */
export const Helmet: React.FC = () => (
  <group position={[0, 0.55, 0]}>
    <mesh castShadow>
      <sphereGeometry args={[0.82, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#9AA3AE" metalness={0.7} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.02, 0]}>
      <cylinderGeometry args={[1.25, 1.25, 0.08, 24]} />
      <meshStandardMaterial color="#8A939E" metalness={0.7} roughness={0.35} />
    </mesh>
  </group>
);
