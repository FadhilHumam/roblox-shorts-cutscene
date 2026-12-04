import { buildSenjaTerrace, BuiltProceduralMap } from './buildSenjaTerrace';
import { buildSenjaDowntown } from './downtown';
import { buildSenjaInterior, InteriorKind } from './interiors';
import { buildEmptyTown, buildSeaCliff } from './specialExteriors';
import { buildIsland } from './island';
import { buildMedieval } from './medieval';
import { buildUpperRoom } from './upperRoom';
import { buildCoastal } from './coastal';

export type BackupLocationId =
  | 'town_overview'
  | 'street'
  | 'crossroads'
  | 'school_exterior'
  | 'house'
  | 'shop'
  | 'playground'
  | 'sea_cliff'
  | 'empty_town'
  | 'downtown'
  | 'plaza'
  | 'downtown_overview'
  | 'classroom'
  | 'hallway'
  | 'living_room'
  | 'kitchen'
  | 'bedroom'
  | 'island'
  | 'medieval'
  | 'upper_room'
  | 'coastal';

export type BackupWorldGroup = 'town' | 'metro' | 'sea_cliff' | 'empty_town' | 'island' | 'medieval' | 'upper_room' | 'coastal' | InteriorKind;

export interface BackupLocationEntry {
  id: BackupLocationId;
  label: string;
  group: BackupWorldGroup;
  defaultSpot: string;
}

export const BACKUP_LOCATIONS: BackupLocationEntry[] = [
  { id: 'town_overview', label: 'Senja Town — Overview (Aerial)', group: 'town', defaultSpot: 'town_overview' },
  { id: 'street', label: 'Senja Town — Main Street', group: 'town', defaultSpot: 'street' },
  { id: 'crossroads', label: 'Senja Town — Crossroads & Plaza', group: 'town', defaultSpot: 'crossroads' },
  { id: 'school_exterior', label: 'Senja Town — Senja Academy', group: 'town', defaultSpot: 'school_exterior' },
  { id: 'house', label: 'Senja Town — Hero House', group: 'town', defaultSpot: 'house' },
  { id: 'shop', label: 'Senja Town — Canal Shophouses', group: 'town', defaultSpot: 'shop' },
  { id: 'playground', label: 'Senja Town — Sunken Park', group: 'town', defaultSpot: 'playground' },
  { id: 'sea_cliff', label: 'Special — Sea Cliff Coast', group: 'sea_cliff', defaultSpot: 'sea_cliff' },
  { id: 'empty_town', label: 'Special — Empty Ghost Town', group: 'empty_town', defaultSpot: 'empty_town' },
  { id: 'downtown', label: 'Metro — Senja Avenue', group: 'metro', defaultSpot: 'downtown' },
  { id: 'plaza', label: 'Metro — Festival Senja Plaza', group: 'metro', defaultSpot: 'plaza' },
  { id: 'downtown_overview', label: 'Metro — Overview (Aerial)', group: 'metro', defaultSpot: 'downtown_overview' },
  { id: 'classroom', label: 'Interior — Classroom', group: 'classroom', defaultSpot: 'main' },
  { id: 'hallway', label: 'Interior — Academy Hallway', group: 'hallway', defaultSpot: 'main' },
  { id: 'living_room', label: 'Interior — Living Room', group: 'living_room', defaultSpot: 'main' },
  { id: 'kitchen', label: 'Interior — Kitchen & Dining', group: 'kitchen', defaultSpot: 'main' },
  { id: 'bedroom', label: 'Interior — Hero Bedroom', group: 'bedroom', defaultSpot: 'main' },
  { id: 'island', label: 'Special - Tropical Island', group: 'island', defaultSpot: 'island' },
  { id: 'medieval', label: 'Special - Medieval Market Town', group: 'medieval', defaultSpot: 'medieval' },
  { id: 'upper_room', label: 'Interior — Upper Prize Hall', group: 'upper_room', defaultSpot: 'main' },
  { id: 'coastal', label: 'Special - Coastal Tsunami Evacuation', group: 'coastal', defaultSpot: 'coastal' },
];

export function loadBackupLocation(
  id: BackupLocationId,
  currentGroup: BackupWorldGroup | null,
  currentMap: BuiltProceduralMap | null,
): { entry: BackupLocationEntry; map: BuiltProceduralMap; reused: boolean } {
  const entry = BACKUP_LOCATIONS.find((loc) => loc.id === id) ?? BACKUP_LOCATIONS[0];
  if (currentMap && currentGroup === entry.group) {
    return { entry, map: currentMap, reused: true };
  }

  let map: BuiltProceduralMap;
  if (entry.group === 'town') {
    map = buildSenjaTerrace(entry.defaultSpot);
  } else if (entry.group === 'metro') {
    map = buildSenjaDowntown(entry.id as 'downtown' | 'plaza' | 'downtown_overview');
  } else if (entry.group === 'sea_cliff') {
    map = buildSeaCliff();
  } else if (entry.group === 'medieval') {
    map = buildMedieval();
  } else if (entry.group === 'island') {
    map = buildIsland();
  } else if (entry.group === 'empty_town') {
    map = buildEmptyTown();
  } else if (entry.group === 'upper_room') {
    map = buildUpperRoom();
  } else if (entry.group === 'coastal') {
    map = buildCoastal();
  } else {
    map = buildSenjaInterior(entry.group);
  }
  return { entry, map, reused: false };
}
