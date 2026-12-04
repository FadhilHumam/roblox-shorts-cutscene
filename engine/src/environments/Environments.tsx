import React from 'react';
import { EnvVersion, HouseVariantId, LocationId } from '../types/schema';
import { ExteriorLocation, TownExterior } from './town/TownMap';
import { LOCATION_INFO } from './locations';
import {
  BedroomEnvironment,
  ClassroomEnvironment,
  HallwayEnvironment,
  KitchenEnvironment,
  LivingRoomEnvironment,
} from './interiors';
import { TownExteriorV2 } from './v2/TownMapV2';
import { BedroomV2, ClassroomV2, HallwayV2, KitchenV2, LivingRoomV2 } from './v2/InteriorsV2';
import { TownExteriorV3 } from './v3/TownMapV3';
import { TownExteriorV4 } from './v4/TownMapV4';
import { SeaCliffV4 } from './v4/SeaCliffV4';
import { EmptyTownV4 } from './v4/EmptyTownV4';
import { DowntownV5 } from './v5/Downtown';
import { isSenjaLocation, SenjaEnvironment } from './senja/SenjaEnvironment';

/** Picks the 3D set for a scene. v1 keeps original classic town; v2 switches to Modern Metro v2. */
export const EnvironmentSwitch: React.FC<{
  location: LocationId;
  isNight?: boolean;
  variant?: HouseVariantId;
  boardText?: string[];
  schoolName?: string;
  envVersion?: EnvVersion;
  /** The scene brings its own building at the stage (v4 removes the one on that plot). */
  bare?: boolean;
  /** day / sunset / night (Senja world: lamps, windows and signs light up) */
  mood?: string;
}> = ({ location, isNight = false, variant = 'blue', boardText, schoolName, envVersion = 'v1', bare = false, mood }) => {
  // ENV_VERSION = "senja": every location the Senja world has comes from it (house variants: the teal hero house)
  if (envVersion === 'senja' && isSenjaLocation(location)) {
    const m = isNight ? 'night' : mood === 'sunset' || mood === 'night' ? mood : 'day';
    return <SenjaEnvironment location={location} mood={m} />;
  }
  if (location === 'island' || location === 'medieval' || location === 'upper_room' || location === 'coastal') {
    // only the Senja world has these
    return <SenjaEnvironment location={location} mood={isNight ? 'night' : mood === 'sunset' || mood === 'night' ? mood : 'day'} />;
  }
  if (location === 'sea_cliff') {
    return <SeaCliffV4 variant={variant} night={isNight} />;
  }
  if (location === 'downtown' || location === 'plaza' || location === 'downtown_overview') {
    return <DowntownV5 location={location} night={isNight} />;
  }
  if (location === 'empty_town') {
    return <EmptyTownV4 night={isNight} />;
  }
  // v4 (Studio-built Maple Lane) covers the street-type exteriors; school + park still come from Bayview
  if (envVersion === 'v4' && LOCATION_INFO[location].exterior && location !== 'school_exterior' && location !== 'playground') {
    return <TownExteriorV4 location={location as ExteriorLocation} variant={variant} night={isNight} bare={bare} />;
  }
  if ((envVersion === 'v3' || envVersion === 'v4') && LOCATION_INFO[location].exterior) {
    return <TownExteriorV3 location={location as ExteriorLocation} variant={variant} night={isNight} schoolName={schoolName} />;
  }
  // v3 interiors reuse the v2 sets
  if (envVersion !== 'v1') {
    switch (location) {
      case 'classroom':
        return <ClassroomV2 night={isNight} boardText={boardText} />;
      case 'hallway':
        return <HallwayV2 night={isNight} />;
      case 'living_room':
        return <LivingRoomV2 variant={variant} night={isNight} />;
      case 'kitchen':
        return <KitchenV2 variant={variant} night={isNight} />;
      case 'bedroom':
        return <BedroomV2 variant={variant} night={isNight} />;
      default:
        return <TownExteriorV2 location={location} variant={variant} night={isNight} schoolName={schoolName} />;
    }
  }
  switch (location) {
    case 'classroom':
      return <ClassroomEnvironment night={isNight} boardText={boardText} />;
    case 'hallway':
      return <HallwayEnvironment night={isNight} />;
    case 'living_room':
      return <LivingRoomEnvironment variant={variant} night={isNight} />;
    case 'kitchen':
      return <KitchenEnvironment variant={variant} night={isNight} />;
    case 'bedroom':
      return <BedroomEnvironment variant={variant} night={isNight} />;
    default:
      return <TownExterior location={location} variant={variant} night={isNight} schoolName={schoolName} />;
  }
};
