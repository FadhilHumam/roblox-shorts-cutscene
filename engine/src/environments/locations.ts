import type { V3 } from './kit';

/**
 * Location catalogue. Every location has its stage at the local origin:
 * actors around x ∈ [−6, 6], z ∈ [−3, 4], camera on +Z looking toward −Z.
 * `camera` is a good default establishing shot for a 1080×1920 vertical frame.
 */

export type LocationId =
  // exteriors (one shared town map, see environments/town/TownMap.tsx)
  | 'town_overview'
  | 'street'
  | 'crossroads'
  | 'school_exterior'
  | 'house' // front yard of a hero house → pick with scene.variant
  | 'sea_cliff' // uncharted ocean cliff edge (when a house swaps off the map)
  | 'empty_town' // barren ghost street after all houses vanish from time-loops
  | 'shop'
  | 'playground'
  // v5 Downtown: a big busy city avenue (live traffic + people), any envVersion
  | 'downtown'
  | 'plaza'
  | 'downtown_overview'
  // interiors
  | 'classroom'
  | 'hallway'
  | 'living_room' // scene.variant = which family's home
  | 'kitchen'
  | 'bedroom'
  | 'medieval' // medieval fantasy market town (Senja): high street, stalls, alley, warehouse, guard post, bell tower
  | 'island' // tropical island (Senja): beach stage, bush patch, cave, village field
  | 'upper_room' // hidden upper prize chamber above classroom ceiling (Senja)
  | 'coastal'; // coastal tsunami evacuation (Senja): receding beach, jammed road, hotel + hill junction

export type HouseVariantId = 'blue' | 'yellow' | 'red' | 'white' | 'green';

export interface LocationInfo {
  exterior: boolean;
  label: string;
  camera: { pos: V3; target: V3; fov: number };
  notes: string;
}

const STD_CAM = { pos: [0, 8, 21] as V3, target: [0, 4.6, -2] as V3, fov: 55 };
const ROOM_CAM = { pos: [0, 8.5, 20] as V3, target: [0, 5, -3] as V3, fov: 58 };

export const LOCATION_INFO: Record<LocationId, LocationInfo> = {
  town_overview: {
    exterior: true,
    label: 'Town (aerial)',
    camera: { pos: [-10, 62, 74], target: [8, 0, -6], fov: 55 },
    notes: 'Establishing aerial shot of the whole town for the "In this town..." hook. No actors needed.',
  },
  street: {
    exterior: true,
    label: 'Main Street',
    camera: STD_CAM,
    notes: 'North sidewalk of Main St in front of the blue house; road toward the camera, crossroads to the right (+X).',
  },
  crossroads: {
    exterior: true,
    label: 'Crossroads',
    camera: { pos: [0, 7, 20], target: [0, 5, -6], fov: 55 },
    notes: 'North crosswalk of Main St × Maple Ave; Maple Ave recedes behind the actors, school on the right.',
  },
  school_exterior: {
    exterior: true,
    label: 'School (outside)',
    camera: { pos: [0, 8, 22], target: [0, 7, -8], fov: 58 },
    notes: 'Schoolyard in front of the entrance steps; flagpole left, bike rack right, bus on the side.',
  },
  house: {
    exterior: true,
    label: 'Hero house (front yard)',
    camera: { pos: [0, 8, 22], target: [0, 6.5, -6], fov: 58 },
    notes: 'Front yard of the house picked by scene.variant (blue, yellow, red, white, green). Front door ≈ z −4.',
  },
  sea_cliff: {
    exterior: true,
    label: 'Ocean cliff edge',
    camera: { pos: [9, 7, 20], target: [-1, 3.5, -2], fov: 56 },
    notes: 'Hero house perched on an uncharted cliff overlooking the ocean (+X and +Z drop off at x ≈ 4.6, z ≈ 4.8).',
  },
  medieval: {
    exterior: true,
    label: 'Medieval market town',
    camera: { pos: [0, 8, 22], target: [0, 4, -4], fov: 55 },
    notes: 'High street along Z; arrival wall (-6.2,0,4); stalls x +-6.8; alley z -29; warehouse door (12,0,-34); guard post (-9.5,0,-46); bell tower (0,0,-66).',
  },
  island: {
    exterior: true,
    label: 'Tropical island',
    camera: { pos: [0, 8, 22], target: [0, 4, -4], fov: 55 },
    notes: 'Beach stage at origin; hero palm (9,0,-3); bush patch ~(17,0,8); cave mouth (27,0,-12); village field (0,0,-26).',
  },
  empty_town: {
    exterior: true,
    label: 'Empty town',
    camera: { pos: [0, 7.6, 21], target: [0, 4.4, -4], fov: 58 },
    notes: 'Barren Maple Lane street after every house vanished — bare foundation outlines, empty sidewalks, lonely lamps.',
  },
  shop: {
    exterior: true,
    label: 'RoMart shop',
    camera: STD_CAM,
    notes: 'Sidewalk in front of the corner shop (storefront ≈ z −4), vending machine on the left.',
  },
  playground: {
    exterior: true,
    label: 'Town park',
    camera: { pos: [0, 8, 21], target: [0, 4.5, -3], fov: 58 },
    notes: 'Inside the fenced playground: slide tower, swings, sandbox, seesaw. Gate is behind the camera.',
  },
  downtown: {
    exterior: true,
    label: 'Downtown avenue',
    camera: { pos: [-4, 6.2, 24], target: [0, 5.2, -20], fov: 52 },
    notes: 'East sidewalk of a long city avenue: road + live traffic on the left (local x < -6), shops on the right (x > 6), the avenue and glass towers recede behind the actors. Keep actors on -5 < x < 5.',
  },
  plaza: {
    exterior: true,
    label: 'Festival plaza',
    camera: { pos: [0, 7, 26], target: [0, 4.5, -10], fov: 54 },
    notes: 'Open city square off the avenue: fountain at z = -3.5 (radius 7), stage + banner at the back (z = -33), stalls and trees on the sides. Room for crowds.',
  },
  downtown_overview: {
    exterior: true,
    label: 'Downtown (aerial)',
    camera: { pos: [0, 75, 80], target: [0, 0, -140], fov: 50 },
    notes: 'High shot straight down the avenue: building rows, traffic, skyline. Establishing / ending shot, no actors needed.',
  },
  classroom: {
    exterior: false,
    label: 'Classroom',
    camera: ROOM_CAM,
    notes: 'Chalkboard (scene.boardText) on the back wall, teacher desk left, student desks on both sides of a center aisle.',
  },
  hallway: {
    exterior: false,
    label: 'School hallway',
    camera: ROOM_CAM,
    notes: 'Lockers along the back wall, ROOM 101 door center, trophy case right, bulletin board left.',
  },
  living_room: {
    exterior: false,
    label: 'Living room',
    camera: ROOM_CAM,
    notes: 'Sofa against the back wall facing camera, TV on the left wall, coffee table at z ≈ −1.4. Palette from scene.variant.',
  },
  kitchen: {
    exterior: false,
    label: 'Kitchen',
    camera: ROOM_CAM,
    notes: 'Counters, sink and stove along the back wall, fridge back-left, dining table right (x ≈ 8). Palette from scene.variant.',
  },
  bedroom: {
    exterior: false,
    label: 'Kid bedroom',
    camera: ROOM_CAM,
    notes: 'Bed back-left (top of mattress y ≈ 2.1), gaming desk back-right, wardrobe on the right wall. Palette from scene.variant.',
  },
  upper_room: {
    exterior: false,
    label: 'Upper Prize Hall',
    camera: { pos: [0, 9.5, 22], target: [0, 5.5, -2], fov: 56 },
    notes: 'Hidden attic prize chamber directly above the classroom ceiling; floor hole at [0, 0, 2.5], room for giant chairs and ticket roll.',
  },
  coastal: {
    exterior: true,
    label: 'Coastal Beach & Hotel-Hill Junction',
    camera: { pos: [0, 8, 21], target: [0, 4.6, -2], fov: 55 },
    notes: 'Beach stage at (0,0,0) facing -Z ocean; jammed upper road at (70,0,14); hotel (left) & hill evacuation trail (right) junction at (70,0,-4).',
  },
};

export const LOCATION_V2_CAMERAS: Record<LocationId, LocationInfo['camera']> = {
  town_overview: { pos: [74, 52, 74], target: [-12, 2, -4], fov: 54 },
  street: { pos: [-5, 7.6, 19.5], target: [2, 4.4, -2], fov: 56 },
  crossroads: { pos: [5.5, 7.5, 20], target: [-3, 4.8, -5], fov: 56 },
  school_exterior: { pos: [4.5, 7.8, 22], target: [-1, 6.8, -8], fov: 58 },
  house: { pos: [-4, 7.6, 22], target: [0.5, 6.2, -6], fov: 58 },
  sea_cliff: { pos: [9, 7, 20], target: [-1, 3.5, -2], fov: 56 },
  empty_town: { pos: [0, 7.6, 21], target: [0, 4.4, -4], fov: 58 },
  island: { pos: [0, 8, 22], target: [0, 4, -4], fov: 55 },
  medieval: { pos: [0, 8, 22], target: [0, 4, -4], fov: 55 },
  coastal: { pos: [0, 8, 21], target: [0, 4.6, -2], fov: 55 },
  shop: { pos: [4.5, 7.6, 21], target: [-0.5, 4.5, -2], fov: 55 },
  playground: { pos: [-4.5, 7.8, 21], target: [0.5, 4.5, -3], fov: 58 },
  classroom: { pos: [4, 8.4, 20], target: [-0.5, 5, -3], fov: 58 },
  hallway: { pos: [-3.5, 8.2, 20], target: [0.5, 5, -3], fov: 58 },
  living_room: { pos: [-4, 8.2, 20], target: [0.5, 5, -3], fov: 58 },
  kitchen: { pos: [4, 8.4, 20], target: [-0.5, 5, -3], fov: 58 },
  bedroom: { pos: [-4, 8.4, 20], target: [0.5, 5, -3], fov: 58 },
  upper_room: { pos: [0, 9.5, 22], target: [0, 5.5, -2], fov: 56 },
  downtown: LOCATION_INFO.downtown.camera,
  plaza: LOCATION_INFO.plaza.camera,
  downtown_overview: LOCATION_INFO.downtown_overview.camera,
};

/** Bayview (v3): cameras lean a little lower/wider so the landmarks fill the sky part of the vertical frame. */
export const LOCATION_V3_CAMERAS: Record<LocationId, LocationInfo['camera']> = {
  town_overview: { pos: [55, 58, 205], target: [40, 2, -62], fov: 55 },
  street: { pos: [-4, 6.8, 20], target: [1, 6.2, -4], fov: 58 },
  crossroads: { pos: [5, 6.6, 20], target: [-1.5, 6.4, -8], fov: 58 },
  school_exterior: { pos: [4, 6.8, 22], target: [-1, 8, -8], fov: 60 },
  house: { pos: [-4, 6.8, 22], target: [0.5, 6.8, -6], fov: 58 },
  sea_cliff: { pos: [9, 7, 20], target: [-1, 3.5, -2], fov: 56 },
  empty_town: { pos: [0, 7.6, 21], target: [0, 4.4, -4], fov: 58 },
  island: { pos: [0, 8, 22], target: [0, 4, -4], fov: 55 },
  medieval: { pos: [0, 8, 22], target: [0, 4, -4], fov: 55 },
  coastal: { pos: [0, 8, 21], target: [0, 4.6, -2], fov: 55 },
  shop: { pos: [4.5, 6.8, 21], target: [-0.5, 5.8, -3], fov: 57 },
  playground: { pos: [-4, 7.0, 21], target: [0.5, 8.0, -6], fov: 60 },
  classroom: LOCATION_V2_CAMERAS.classroom,
  hallway: LOCATION_V2_CAMERAS.hallway,
  living_room: LOCATION_V2_CAMERAS.living_room,
  kitchen: LOCATION_V2_CAMERAS.kitchen,
  bedroom: LOCATION_V2_CAMERAS.bedroom,
  upper_room: LOCATION_V2_CAMERAS.upper_room,
  downtown: LOCATION_INFO.downtown.camera,
  plaza: LOCATION_INFO.plaza.camera,
  downtown_overview: LOCATION_INFO.downtown_overview.camera,
};

/** Maple Lane (v4): street cameras sit a bit higher so the two-storey Studio facades fit. */
export const LOCATION_V4_CAMERAS: Record<LocationId, LocationInfo['camera']> = {
  ...LOCATION_V3_CAMERAS,
  town_overview: { pos: [70, 62, 110], target: [10, 0, -6], fov: 55 },
  street: { pos: [-3, 7.4, 21], target: [1, 7.2, -6], fov: 58 },
  shop: { pos: [4, 7.0, 21], target: [-0.5, 7.0, -6], fov: 58 },
  house: { pos: [-4, 7.4, 22], target: [0.5, 7.6, -8], fov: 58 },
  sea_cliff: { pos: [9, 7, 20], target: [-1, 3.5, -2], fov: 56 },
  empty_town: { pos: [0, 7.6, 21], target: [0, 4.4, -4], fov: 58 },
  island: { pos: [0, 8, 22], target: [0, 4, -4], fov: 55 },
  medieval: { pos: [0, 8, 22], target: [0, 4, -4], fov: 55 },
  crossroads: { pos: [6, 7.0, 21], target: [-2, 6.4, -6], fov: 58 },
};

export const cameraFor = (l: LocationId, envVersion: 'v1' | 'v2' | 'v3' | 'v4' | 'senja' = 'v1') =>
  envVersion === 'v4'
    ? LOCATION_V4_CAMERAS[l]
    : envVersion === 'v3'
    ? LOCATION_V3_CAMERAS[l]
    : envVersion === 'v2'
    ? LOCATION_V2_CAMERAS[l]
    : LOCATION_INFO[l].camera;

export const isExterior = (l: LocationId) => LOCATION_INFO[l].exterior;
