import type { OrreryShipmentPropulsionMode } from '@app/core/models';
import {
  ORRERY_ORBITAL_YEARS_PER_GAME_YEAR,
  ORRERY_ORBIT_EPOCH_GAME_YEAR,
  ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR,
  SHIPMENT_SPEEDS_KM_S,
  type InnerOrreryPlanetId,
  type VisualOrbitDefinition,
  type VisualOrbitDefinitions,
} from './orrery-shipment-scheduling.config';

const AU_IN_KM = 149_597_870;
const SECONDS_PER_YEAR = 31_557_600;
const FULL_TURN_RADIANS = Math.PI * 2;

export function getVisualOrbitAngleRadians(orbits: VisualOrbitDefinitions,
  planetId: InnerOrreryPlanetId, gameYear: number): number {
  const orbit = orbits[planetId];
  const elapsedGameYears = gameYear - ORRERY_ORBIT_EPOCH_GAME_YEAR;
  return normalizeRadians(orbit.initialAngleRadians -
    (elapsedGameYears * ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR / orbit.orbitalPeriodYears));
}

export function getVisualOrbitDistanceAu(orbits: VisualOrbitDefinitions,
  origin: InnerOrreryPlanetId, destination: InnerOrreryPlanetId): number {
  return Math.abs(orbits[origin].orbitalRadiusAu - orbits[destination].orbitalRadiusAu);
}

export function getTravelDurationYears(distanceAu: number,
  propulsionMode: OrreryShipmentPropulsionMode): number {
  const speedKmS = SHIPMENT_SPEEDS_KM_S[propulsionMode];
  const physicalYears = distanceAu * AU_IN_KM / (speedKmS * SECONDS_PER_YEAR);
  return physicalYears / ORRERY_ORBITAL_YEARS_PER_GAME_YEAR;
}

/** Half-period of the Sun-centred transfer ellipse, expressed in game years. */
export function getHohmannTransferDurationYears(orbits: VisualOrbitDefinitions,
  origin: InnerOrreryPlanetId, destination: InnerOrreryPlanetId): number {
  const originRadiusAu = orbits[origin].orbitalRadiusAu;
  const destinationRadiusAu = orbits[destination].orbitalRadiusAu;
  const semiMajorAxisAu = (originRadiusAu + destinationRadiusAu) / 2;
  const physicalYears = Math.sqrt(semiMajorAxisAu ** 3) / 2;
  return physicalYears / ORRERY_ORBITAL_YEARS_PER_GAME_YEAR;
}

export function isInnerWorldOrbitId(orbits: VisualOrbitDefinitions,
  id: string): id is InnerOrreryPlanetId {
  return id in orbits;
}

export function getVisualOrbitDefinition(orbits: VisualOrbitDefinitions,
  planetId: InnerOrreryPlanetId): VisualOrbitDefinition {
  return orbits[planetId];
}

function normalizeRadians(angle: number): number {
  const normalized = angle % FULL_TURN_RADIANS;
  return normalized < 0 ? normalized + FULL_TURN_RADIANS : normalized;
}
