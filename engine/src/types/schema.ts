import type { CharacterLookInput, PresetName } from '../characters/look';

/**
 * Actor id used as a key in `scene.characters`. Either a preset name
 * (see CHARACTER_PRESETS in src/characters/look.ts) or any custom name declared in `story.cast`.
 */
export type CharacterId = PresetName | (string & {});

export type ExpressionId =
  | 'smile'
  | 'sad'
  | 'cry'
  | 'shocked'
  | 'sleeping'
  | 'panic'
  | 'angry'
  | 'cool'
  | 'laugh'
  | 'deadpan';

export type AnimationMode =
  | 'idle'
  | 'sleep'
  | 'walk'
  | 'sprint'
  | 'jump'
  | 'wave'
  | 'point'
  | 'dance'
  | 'knocked'
  | 'panting'
  | 'celebrate'
  | 'sit'
  | 'kneel'
  | 'cry'
  | 'facepalm'
  | 'punch'
  | 'hug'
  | 'shrug'
  | 'think'
  | 'clap'
  | 'cower'
  | 'talk'
  | 'stomp'
  | 'pray'
  | 'shear'
  | 'gaze_up'
  | 'zap'
  | 'carry_walk'
  | 'read_map'
  | 'peek_edge'
  | 'check_watch'
  | 'reach_grab'
  | 'hold_up'
  | 'sip_tea'
  | 'cling'
  | 'float_up'
  | 'sit_fidget'
  | 'bounce_stir'
  | 'sleep_kick'
  | 'press_button'
  | 'hover_fly'
  | 'climb_pole'
  | 'perch_proud'
  | 'limp_drag'
  | 'magnet_brace'
  // blocky-shorts actions on the R6 rig (src/blocky/r6pose.ts): b_clap, b_bow, b_yawn, b_faint ...
  | BlockyAnimId
  // imported Roblox Studio clips (src/anims/robloxClips.json)
  | 'rb_walk'
  | 'rb_run'
  | 'rb_idle'
  | 'rb_lompat'
  | 'rb_sedih_lesu'
  | 'rb_jalan_mengendap'
  | 'rb_ngobrol'
  | 'rb_kaget'
  | 'rb_tunjuk'
  | 'rb_ketawa'
  | 'rb_nangis'
  | 'rb_facepalm'
  | 'rb_mikir'
  | 'rb_marah'
  | 'rb_angkat_bahu'
  | 'rb_angguk'
  | 'rb_geleng'
  | 'rb_jump'
  | 'rb_duduk_idle'
  | 'rb_takut'
  | 'rb_peluk'
  | 'rb_caramell_dance'
  | 'rb_fall'
  | 'rb_birdbrain_dance';

import type { HouseVariantId, LocationId } from '../environments/locations';
import type { BlockyLocationId, BlockyMood } from '../blocky/BlockyWorld';
import type { BlockyAnimId } from '../blocky/r6pose';
import type { BlockyHeldId, BlockyObjectId } from '../blocky/BlockyProps';
import type { OverlaySpec } from '../blocky/BlockyOverlays';
export type { OverlaySpec };
export type { HouseVariantId, LocationId };
export type EnvVersion = 'v1' | 'v2' | 'v3' | 'v4' | 'senja';

export type PropId =
  | 'none'
  | 'backpack'
  | 'bloxy_cola'
  | 'pointer'
  | 'pan'
  | 'broom'
  | 'clipboard'
  | 'hammer'
  | 'wood_plank'
  | 'binoculars'
  | 'halo_gold'
  | 'halo_red'
  | 'creepy_shadow'
  | 'shadow_tiny'
  | 'shadow_mid'
  | 'shadow_big'
  | 'shadow_giant'
  | 'shadow_monster'
  | 'counter_high'
  | 'counter_mid'
  | 'counter_bully'
  | 'counter_3'
  | 'counter_2'
  | 'counter_1'
  | 'counter_0'
  | 'counter_100'
  | 'counter_99'
  | 'counter_98'
  | 'counter_50'
  | 'counter_12'
  | 'bat_100'
  | 'bat_full_green'
  | 'bat_mid_green'
  | 'bat_96'
  | 'bat_50'
  | 'bat_10'
  | 'bat_3'
  | 'bat_1'
  | 'bat_red_dim'
  | 'bat_3'
  | 'bat_1'
  | 'bat_0'
  | 'scarf_worn'
  | 'scarf_hand'
  | 'mouth_tape'
  | 'shears'
  | 'cloud_pillow'
  | 'milk_crate'
  | 'town_map'
  | 'bread_loaf'
  | 'bakery_bag'
  | 'teacup'
  | 'wrench'
  | 'stone_legs'
  | 'stone_left_leg'
  | 'soup_ladle'
  | 'wings_giant'
  | 'wings_medium'
  | 'wings_baker'
  | 'wings_small'
  | 'wings_falling'
  | 'wings_dark'
  | 'feathers_two'
  | 'feather_plastic'
  | 'chain_small'
  | 'chain_robe'
  | 'chain_long'
  | 'chain_giant'
  | 'iron_ruler'
  | 'magnet_kitchen'
  | 'magnet_rulers'
  | 'magnet_trash'
  | 'magnet_pipes'
  | 'steel_toolbox'
  | 'polaroid_photo'
  | 'polaroid_icecream'
  | 'receipt_roll'
  | 'wallet_open'
  | 'coins_two'
  | 'paper_flower'
  | 'petition_book'
  | 'banner_roll'
  | 'school_bag'
  | 'fries_box'
  | 'soccer_ball'
  | 'cap_held'
  | 'bouquet'
  | 'fry_single'
  | 'phone_invite'
  | 'shop_bag'
  | 'shop_bag_torn'
  | 'orange_held'
  | 'pendant_held'
  | 'sketch_paper'
  | 'fruit_basket'
  | 'big_leaf'
  | 'blanket_held'
  | 'phone_profile'
  | 'phone_timer'
  | 'phone_ring'
  | 'phone_off'
  | 'drink_glass'
  | 'two_glasses'
  | 'snack_bag'
  | 'handbag'
  | 'prize_apron'
  | 'star_backpack'
  | 'raffle_box_held'
  | 'ticket_held'
  | 'ticket_seat12_held'
  | 'ticket_torn_held'
  // blocky-shorts hand props (src/blocky/BlockyProps.tsx): b_phone, b_book, b_mic, b_trophy ...
  | BlockyHeldId;

export interface CharacterKeyframe {
  frame: number;
  /** build check only: this pop from Y=-40 is meant to happen mid-shot */
  midShotPop?: boolean;
  position: [number, number, number];
  rotationY: number;
  rotationX?: number;
  rotationZ?: number;
  /** Animated scale multiplier on top of look.scale (1 = normal, feet stay locked at y = 0). */
  scale?: number;
  anim: AnimationMode;
  expression: ExpressionId;
  prop?: PropId;
  /** Size of the prop (1 = normal), interpolated between keyframes: a swelling backpack, a shrinking bag. */
  propScale?: number;
  /** Hand-made pose for this moment, added on top of the anim: joint offsets in DEGREES, interpolated to the next
   *  keyframe (missing joints = 0). Joints: torsoRotX/Y/Z, neckRotX/Y/Z, rShoulderX/Y/Z, lShoulderX/Y/Z,
   *  rHipX/Z, lHipX/Z, bodyRotX/Y/Z; offsets in studs: torsoOffsetX/Y/Z, bodyY. */
  pose?: Record<string, number>;
  /** Contact: aim this actor's arm(s) at a body part of another actor or a world point (they follow it every frame). */
  reach?: ReachSpec | ReachSpec[];
  /** Who the eyes look at (animated faces): an actor id, or "none" for idle eye darts. Default: the actor most in front. */
  look?: string;
  chatBubble?: string;
  /** Studio plugin only: decal name from the place's workspace.Face library (or an rbxassetid) for the face, the
   *  girl's mouth, and an overlay (blush, tears). Ignored by the Remotion render. */
  face?: string;
  mouth?: string;
  addition?: string;
}

export interface ReachSpec {
  /** Actor id to touch / grab / pull / push (optional when `point` is given). */
  actor?: string;
  /** Fixed world-space point [x, y, z] to grab / touch (e.g. a ticket roll or prop). */
  point?: [number, number, number];
  /** Which of OUR hands: 'r' (default), 'l' or 'both'. */
  hand?: 'r' | 'l' | 'both';
  /** Where on them: 'hand', 'wrist' (default), 'arm', 'shoulder', 'torso', 'head', 'back'. */
  to?: 'hand' | 'wrist' | 'arm' | 'shoulder' | 'torso' | 'head' | 'back';
  /** Their side for hand/wrist/arm/shoulder: 'l' or 'r' (default: the side facing us). */
  side?: 'l' | 'r';
}

export interface CameraShot {
  startFrame: number;
  /** build check only: actor in front of the lens is deliberate (back view, foreground wipe) */
  blockOk?: boolean;
  endFrame: number;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  fromTarget: [number, number, number];
  toTarget: [number, number, number];
  fov?: number;
  shake?: number;
  /** Move curve: 'gentle' (default: eased but never stops dead), 'inOut', 'in', 'out', 'linear', 'snap' (85 % of the move in the first third). */
  ease?: 'gentle' | 'inOut' | 'in' | 'out' | 'linear' | 'snap';
  /** Arc the camera around the target by this many degrees over the shot (+ = counter-clockwise from above). */
  orbit?: number;
  /** Dutch roll in degrees (from -> to over the shot, or a constant). */
  roll?: number | [number, number];
  /** Handheld drift amplitude in studs (default 0.05; 0 = locked-off tripod). */
  handheld?: number;
  /** Frames to glide from the previous shot's last pose instead of a hard cut (18-40 = smooth reframe). */
  glide?: number;
  /** Fraction of the way to the target the camera creeps in over the shot (default 0.03 when the shot is static). */
  creep?: number;
  /** Depth of field for this shot (0 = sharp). Default: soft background on close shots, else LOOK.dof. */
  dof?: number;
  /** Studio plugin only: camera settle time (set in the Shorts Cutscene editor). Ignored by Remotion. */
  settle?: number;
}

export interface CaptionCue {
  startFrame: number;
  endFrame: number;
  speaker?: string;
  speakerColor?: string;
  text: string;
  sfxBadge?: string;
}

export interface MirrorSpec {
  position?: [number, number, number];
  rotationY?: number;
  label?: string;
  tint?: string;
  backdrop?: string;
  actors: Partial<Record<CharacterId, CharacterKeyframe[]>>;
}

export interface CloudSpec {
  id?: string;
  kind: 'white' | 'sheared' | 'storm' | 'tufts' | 'pillow_pile';
  position: [number, number, number];
  toPosition?: [number, number, number];
  moveStartFrame?: number;
  moveEndFrame?: number;
  rotationY?: number;
  scale?: number;
}

export interface StagePropSpec {
  id?: string;
  kind:
    | 'swap_house'
    | 'block_sign'
    | 'milk_porch'
    | 'map_board'
    | 'bakery_front'
    | 'bakery_clock'
    | 'bread_rack'
    | 'wall_seat'
    | 'sunday_bell'
    | 'floating_item'
    | 'grab_pole'
    | 'scooter'
    | 'stone_statue'
    | 'quiet_zone_mat'
    | 'quake_alarm'
    | 'shadow_hatch'
    | 'floor_spot'
    | 'basketball'
    | 'shoe_rope'
    | 'swinging_toy'
    | 'basketball_hoop'
    | 'cat_wire'
    | 'cat_ground'
    | 'rain_fall'
    | 'glue_locker'
    | 'glass_window'
    | 'trophy_cabinet'
    | 'floor_scratches'
    | 'iron_ruler_floor'
    | 'fire_wreck'
    | 'power_splitter'
    | 'heater_radiator'
    | 'knitted_scarf'
    | 'snow_fall'
    | 'ice_lock_door'
    | 'fridge_pulled'
    | 'tin_shelf'
    | 'street_sign_bend'
    | 'magnet_crane'
    | 'falling_pipes'
    | 'shed_locked'
    | 'polaroid_photo'
    | 'flying_notebook'
    | 'receipt_scroll'
    | 'park_bench'
    | 'halte_desa'
    | 'suitcase'
    | 'protest_banner'
    | 'petition_book'
    | 'cap_prop'
    | 'soccer_ball'
    | 'fries_box'
    | 'bouquet'
    | 'model'
    | 'lift_car'
    | 'lift_front'
    | 'phone_screen'
    | 'rule_board'
    | 'fruit_basket'
    | 'pillow'
    | 'blanket'
    | 'tally_board'
    | 'big_cake'
    | 'flower_arch'
    | 'flower_pile'
    | 'big_leaf'
    | 'drink_glass'
    | 'snack_bag'
    | 'handbag'
    | 'party_banner'
    | 'party_balloons'
    | 'drinks_table'
    | 'raffle_box'
    | 'prize_ticket'
    | 'ticket_roll_station'
    | 'giant_chair'
    | 'prize_slippers'
    | 'board_game'
    | 'desk_photo'
    | 'folding_mat'
    | 'ceiling_hole'
    | 'dollhouse'
    | 'loose_shoes'
    | 'flopping_fish'
    | 'beach_trash_can'
    | 'evac_hill_sign'
    | 'hotel_side_sign'
    | 'tsunami_wave'
    // blocky-shorts objects and animals: b_dog, b_chicken, b_car, b_sign, b_cake ... (label = text, color = color)
    | BlockyObjectId;
  /** Blocky props only: extra build options (e.g. { bg, border } for b_sign). */
  opts?: Record<string, unknown>;
  position: [number, number, number];
  toPosition?: [number, number, number];
  moveStartFrame?: number;
  moveEndFrame?: number;
  rotationX?: number;
  rotationY?: number;
  rotationZ?: number;
  scale?: number;
  toScale?: number;
  /** Visible only from / until this frame (props that appear on a cut, e.g. a cap knocked off a head). */
  showFrom?: number;
  showUntil?: number;
  variant?: HouseVariantId;
  label?: string;
  color?: string;
}

/** One visual effect (see SKILL.md "VFX" for what each one means and when it fits). */
export type VfxType =
  | 'shockwave' | 'impact' | 'sparkle' | 'glow' | 'zzz' | 'tears' | 'sweat' | 'anger' | 'question' | 'exclaim'
  | 'hearts' | 'dust' | 'smoke' | 'confetti' | 'paper' | 'money' | 'speed_lines' | 'flash';

export interface VfxSpec {
  type: VfxType;
  startFrame: number;
  endFrame: number;
  /** Follow this actor (head effects sit on the head, dust at the feet). */
  actor?: string;
  /** Or a fixed stage point. */
  at?: [number, number, number];
  color?: string;
  count?: number;
  scale?: number;
  seed?: number;
  /** paper / money: travel direction, e.g. [1, 0, 0]. */
  dir?: [number, number, number];
}

/** Film look: depth of field, bloom, colour grade and camera motion blur. */
export interface LookSpec {
  /** Depth-of-field strength, 0 = off (default 1). Focus follows the camera target. */
  dof?: number;
  /** Bloom strength, 0 = off (default 0.45). */
  bloom?: number;
  grade?: 'neutral' | 'cool' | 'warm' | 'none';
  /** Motion-blur samples, 0 = off (default). 4-6 looks smooth but renders that many times slower. */
  motionBlur?: number;
  /** Black ink outlines on the world (not on characters), default true. */
  ink?: boolean;
}

export interface SceneSegment {
  id: string;
  /** b_* = blocky sets (plaza, street, living_room, bedroom, classroom, office, farm, clinic, studio). */
  location: LocationId | BlockyLocationId;
  /** Blocky sets only: lighting mood (default 'night' when isNight, else 'day'). */
  mood?: BlockyMood;
  /** Blocky sets only: build options, e.g. { stage: true } (plaza), { board: 'MATH\n7 x 8 = ?' } (classroom), { wall, trim, sofa, blanket, color }. */
  setOpts?: Record<string, unknown>;
  /** Which hero house / family home: 'blue' | 'yellow' | 'red' | 'white' | 'green' (house, living_room, kitchen, bedroom). */
  variant?: HouseVariantId;
  /** Up to 4 chalkboard lines for the classroom. */
  boardText?: string[];
  /** Name on the school sign (school_exterior). */
  schoolName?: string;
  locationLabel?: string;
  skyColor?: string;
  isNight?: boolean;
  envVersion?: EnvVersion;
  mirror?: MirrorSpec;
  clouds?: CloudSpec[];
  props?: StagePropSpec[];
  startFrame: number;
  endFrame: number;
  cameraShots: CameraShot[];
  characters: Partial<Record<CharacterId, CharacterKeyframe[]>>;
  vfx?: VfxSpec[];
  /** 2D pop-in graphics over the picture: sign, stamp, title, banner, icon, bubble, sparkles, glint, burst, flash. */
  overlays?: OverlaySpec[];
}

export interface PropTrackKey {
  frame: number;
  attach?: string;
  pos?: [number, number, number];
  rot?: [number, number, number];
  ease?: 'smooth' | 'linear' | 'hold';
  visible?: boolean;
}

export interface RobloxShortStory {
  title: string;
  fps: number;
  durationInFrames: number;
  width: number;
  height: number;
  envVersion?: EnvVersion;
  /** Character constructor: actor id -> preset name or { extends?, hair, top, bottom, ... } overrides. */
  cast?: Record<string, CharacterLookInput>;
  look?: LookSpec;
  scenes: SceneSegment[];
  captions: CaptionCue[];
  /** Dynamic 3D detachable/attachable prop tracks (workspace.ShortsProps) for ShortsCutscene Studio plugin. */
  propTracks?: Record<string, PropTrackKey[]>;
}
