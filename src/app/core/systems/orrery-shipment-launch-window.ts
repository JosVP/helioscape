import type { OrreryShipmentLaunchWindowState } from '@app/core/models';
import {
  EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES,
  ORRERY_ORBIT_EPOCH_GAME_YEAR,
  ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR,
  type VisualOrbitDefinitions,
} from './orrery-shipment-scheduling.config';
import {
  getHohmannTransferDurationYears,
  getVisualOrbitAngleRadians,
} from './orrery-shipment-physics';

const RADIANS_TO_DEGREES = 180 / Math.PI;
const FULL_TURN_RADIANS = Math.PI * 2;

export function buildEarthLaunchWindowState(routeId: string,
  destinationPlanetId: 'mars' | 'venus', gameYear: number,
  orbits: VisualOrbitDefinitions): OrreryShipmentLaunchWindowState {
  const currentAngleDeltaDegrees = getEarthRelativeAngleDegrees(
    destinationPlanetId, gameYear, orbits,
  );
  const targetAngleDeltaDegrees = getTargetPhaseAngleDegrees(destinationPlanetId, orbits);
  return {
    routeId,
    policy: 'earth_inner_worlds',
    isOpen: Math.abs(shortestDeltaDegrees(currentAngleDeltaDegrees, targetAngleDeltaDegrees))
      <= EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES,
    currentAngleDeltaDegrees,
    targetAngleDeltaDegrees,
  };
}

export function findMostRecentOpenLaunchYear(_routeId: string,
  destinationPlanetId: 'mars' | 'venus', currentYear: number,
  maxLookbackYears: number, orbits: VisualOrbitDefinitions): number | null {
  const earth = orbits.earth;
  const destination = orbits[destinationPlanetId];
  const relativeRate = getAngularRate(earth.orbitalPeriodYears) -
    getAngularRate(destination.orbitalPeriodYears);
  if (Math.abs(relativeRate) < Number.EPSILON) return null;

  const target = getTargetPhaseAngleRadians(destinationPlanetId, orbits);
  const initialDelta = destination.initialAngleRadians - earth.initialAngleRadians;
  const baseElapsed = (target - initialDelta) / relativeRate;
  const synodicPeriod = FULL_TURN_RADIANS / Math.abs(relativeRate);
  const currentElapsed = currentYear - ORRERY_ORBIT_EPOCH_GAME_YEAR;
  const cycles = Math.floor((currentElapsed - baseElapsed + 1e-9) / synodicPeriod);
  const launchYear = ORRERY_ORBIT_EPOCH_GAME_YEAR + baseElapsed + cycles * synodicPeriod;
  return currentYear - launchYear <= maxLookbackYears ? launchYear : null;
}

/** Inclusive display countdown for the same alignment event that launches cargo dots. */
export function getEarthCargoLaunchCountdownYears(destinationPlanetId: 'mars' | 'venus',
  currentYear: number, orbits: VisualOrbitDefinitions): number {
  if (buildEarthLaunchWindowState(`cargo:earth:${destinationPlanetId}`,
    destinationPlanetId, currentYear, orbits).isOpen) return 1;
  const earth = orbits.earth;
  const destination = orbits[destinationPlanetId];
  const relativeRate = getAngularRate(earth.orbitalPeriodYears) -
    getAngularRate(destination.orbitalPeriodYears);
  const target = getTargetPhaseAngleRadians(destinationPlanetId, orbits);
  const initialDelta = destination.initialAngleRadians - earth.initialAngleRadians;
  const baseElapsed = (target - initialDelta) / relativeRate;
  const synodicPeriod = FULL_TURN_RADIANS / Math.abs(relativeRate);
  const elapsed = currentYear - ORRERY_ORBIT_EPOCH_GAME_YEAR;
  const cycles = Math.ceil((elapsed - baseElapsed) / synodicPeriod);
  const launchYear = ORRERY_ORBIT_EPOCH_GAME_YEAR + baseElapsed + cycles * synodicPeriod;
  return Math.max(1, Math.ceil(launchYear - currentYear));
}

export function findOpenLaunchYears(routeId: string,
  destinationPlanetId: 'mars' | 'venus', currentYear: number,
  maxLookbackYears: number, orbits: VisualOrbitDefinitions): number[] {
  const latest = findMostRecentOpenLaunchYear(
    routeId, destinationPlanetId, currentYear, maxLookbackYears, orbits,
  );
  if (latest === null) return [];
  const earthRate = getAngularRate(orbits.earth.orbitalPeriodYears);
  const destinationRate = getAngularRate(orbits[destinationPlanetId].orbitalPeriodYears);
  const synodicPeriod = FULL_TURN_RADIANS / Math.abs(earthRate - destinationRate);
  const earliest = currentYear - maxLookbackYears;
  const launches: number[] = [];
  for (let launchYear = latest; launchYear >= earliest; launchYear -= synodicPeriod) {
    launches.push(launchYear);
  }
  return launches;
}

export function getTargetPhaseAngleDegrees(destinationPlanetId: 'mars' | 'venus',
  orbits: VisualOrbitDefinitions): number {
  return normalizeSignedRadians(getTargetPhaseAngleRadians(destinationPlanetId, orbits))
    * RADIANS_TO_DEGREES;
}

function getTargetPhaseAngleRadians(destinationPlanetId: 'mars' | 'venus',
  orbits: VisualOrbitDefinitions): number {
  const transferYears = getHohmannTransferDurationYears(orbits, 'earth', destinationPlanetId);
  return getAngularRate(orbits[destinationPlanetId].orbitalPeriodYears) * transferYears - Math.PI;
}

function getEarthRelativeAngleDegrees(destinationPlanetId: 'mars' | 'venus',
  gameYear: number, orbits: VisualOrbitDefinitions): number {
  const earth = getVisualOrbitAngleRadians(orbits, 'earth', gameYear);
  const destination = getVisualOrbitAngleRadians(orbits, destinationPlanetId, gameYear);
  return shortestDeltaDegrees(earth * RADIANS_TO_DEGREES, destination * RADIANS_TO_DEGREES);
}

function getAngularRate(orbitalPeriodYears: number): number {
  return ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR / orbitalPeriodYears;
}

function normalizeSignedRadians(angle: number): number {
  return ((angle + Math.PI) % FULL_TURN_RADIANS + FULL_TURN_RADIANS) % FULL_TURN_RADIANS - Math.PI;
}

function shortestDeltaDegrees(fromDegrees: number, toDegrees: number): number {
  const delta = (toDegrees - fromDegrees + 540) % 360 - 180;
  return delta === -180 ? 180 : delta;
}
