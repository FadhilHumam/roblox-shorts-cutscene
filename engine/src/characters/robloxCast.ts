import type { CharacterLookOverride } from './look';

/**
 * Characters imported from Roblox Studio (Workspace.UntukUpload.Chara, place "Short2").
 * Body colour, Shirt/Pants templates and face decals are the real Studio assets (public/roblox, public/faces).
 * `model` = whole-character "Export Selection" (public/models/<id>.obj): real hair, accessories and clothing
 * meshes on the R6 joints. Without the .obj file the shirt/pants templates + procedural hair are the fallback.
 * Use in a story: CAST = {"hero": "mc"} or {"hero": {"extends": "mc", "scale": 0.9}}.
 */
const r = (id: string) => `roblox/${id}.png`;

export const ROBLOX_CAST: Record<string, CharacterLookOverride> = {
  mc: {
    extends: 'kid_boy', skin: '#F9F9F9', hair: { style: 'messyFringe', color: 'darkBrown' },
    roblox: { model: 'mc', skin: '#F9F9F9', shirt: r('12142438455'), pants: r('98998573964670'), face: 'faces/exhausted.png' },
  },
  narator: {
    extends: 'kid_boy', skin: '#F9F9F9', hair: { style: 'messyFringe', color: 'black' },
    roblox: { model: 'narator', skin: '#F9F9F9', shirt: r('14275430785'), pants: r('382538502'), face: 'faces/exhausted.png' },
  },
  ellen: {
    extends: 'kid_girl', skin: '#DAA686', hair: { style: 'wavyLong', color: 'auburn' },
    roblox: { model: 'ellen', faceRig: true, skin: '#DAA686', shirt: r('16894421735'), pants: r('87086025350611'), face: 'faces/happy.png' },
  },
  alya: {
    extends: 'kid_girl', skin: '#DAA686', hair: { style: 'bob', color: 'darkBrown' },
    roblox: { model: 'alya', faceRig: true, skin: '#DAA686', shirt: r('16894421735'), pants: r('87086025350611'), face: 'faces/happy.png' },
  },
  mia: {
    extends: 'kid_girl', skin: '#DAA686', hair: { style: 'wavyLong', color: 'blonde' },
    roblox: { model: 'mia', faceRig: true, skin: '#DAA686', shirt: r('16894421735'), pants: r('87086025350611'), face: 'faces/happy.png' },
  },
  anby: {
    extends: 'kid_girl', skin: '#DAA686', hair: { style: 'fluffySwept', color: 'blue' },
    roblox: { model: 'anby', faceRig: true, skin: '#DAA686', shirt: r('16894421735'), pants: r('87086025350611'), face: 'faces/happy.png' },
  },
  miyabi: {
    extends: 'kid_girl', skin: '#DAA686', hair: { style: 'ponytail', color: 'purple' },
    roblox: { model: 'miyabi', faceRig: true, skin: '#DAA686', shirt: r('16894421735'), pants: r('87086025350611'), face: 'faces/happy.png' },
  },
  murid_girl: {
    extends: 'kid_girl', skin: '#CC8E69', hair: { style: 'pigtails', color: 'black' },
    roblox: { model: 'murid_girl', skin: '#CC8E69', shirt: r('14684239754'), pants: r('7947213501'), face: r('78325032479055') },
  },
  murid_teman: {
    extends: 'kid_boy', skin: '#FFCC99', hair: { style: 'buzz', color: 'darkBrown' },
    roblox: { model: 'murid_teman', skin: '#FFCC99', shirt: r('1812914040'), pants: r('2991185472'), face: r('19575865') },
  },
  rb_dad: {
    extends: 'dad', skin: '#FFCC99', hair: { style: 'none', color: 'black' },
    roblox: { model: 'rb_dad', skin: '#FFCC99', shirt: r('147184400'), pants: r('158157483'), face: r('31117192') },
  },
  rb_teacher: {
    extends: 'teacher_man', skin: '#FFCC99', hair: { style: 'none', color: 'black' }, accessories: ['glasses'],
    roblox: { model: 'rb_teacher', skin: '#FFCC99', shirt: r('771940029'), pants: r('302641843'), face: r('176207326') },
  },
  rb_mom: {
    extends: 'real_mom', skin: '#FFCC99', hair: { style: 'bun', color: 'brown' },
    roblox: { model: 'rb_mom', skin: '#FFCC99', shirt: r('3215619932'), pants: r('4004418329'), face: r('26619042') },
  },
  // ---- Workspace.UntukUpload.Chara batch 2 (2026-11-19) ----
  preman: {
    extends: 'bully', skin: '#F9F9F9', hair: { style: 'messyFringe', color: 'brown' },
    roblox: { model: 'preman', skin: '#F9F9F9', face: r('10685556781') },
  },
  siswa_nerd: {
    extends: 'nerd', skin: '#F9F9F9', hair: { style: 'messyFringe', color: 'brown' }, accessories: ['glasses'],
    roblox: { model: 'siswa_nerd', skin: '#F9F9F9', face: r('10685556781') },
  },
  grandpa_rb: {
    extends: 'grandpa', skin: '#FFCC99',
    roblox: { model: 'grandpa', skin: '#FFCC99', face: r('10685556781') },
  },
  grandma_rb: {
    extends: 'grandma', skin: '#FFCC99', accessories: ['glasses'],
    roblox: { model: 'grandma', skin: '#FFCC99', face: r('10685556781') },
  },
  polisi: {
    extends: 'dad', skin: '#EAB892', hair: { style: 'none', color: 'black' },
    roblox: { model: 'polisi', skin: '#EAB892', face: r('10685556781') },
  },
  penjual_kantin: {
    extends: 'dad', skin: '#FFCC99',
    roblox: { model: 'penjual_kantin', skin: '#FFCC99', face: r('176217905') },
  },
  principal_rb: {
    extends: 'principal', skin: '#A3A2A5',
    roblox: { model: 'principal', skin: '#A3A2A5', face: r('13038247') },
  },
  mia_rezero: {
    extends: 'kid_girl', skin: '#DAA686', hair: { style: 'wavyLong', color: 'platinum' },
    roblox: { model: 'mia_rezero', faceRig: true, skin: '#DAA686', face: 'faces/happy.png' },
  },
  fufu: {
    extends: 'kid_girl', skin: '#DAA686', hair: { style: 'wavyLong', color: 'black' },
    roblox: { model: 'fufu', faceRig: true, skin: '#DAA686', shirt: r('16894421735'), pants: r('87086025350611'), face: 'faces/happy.png' },
  },
};
