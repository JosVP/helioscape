import type {
  ActiveOrreryShipmentDot,
  OrreryShipmentLaunchWindowState,
  TerraformingPlanetId,
  OrreryShipmentPropulsionMode,
  SerializedGameState,
} from '@app/core/models';
import {
  EARTH_CARGO_SELF_SUFFICIENCY_THRESHOLD,
  FUSION_CARGO_LAUNCH_INTERVAL_YEARS,
  ORRERY_ORBIT_EPOCH_GAME_YEAR,
  type VisualOrbitDefinitions,
} from './orrery-shipment-scheduling.config';
import { limitVisibleShipmentDots } from './orrery-shipment-density';
import { findOpenLaunchYears, buildEarthLaunchWindowState } from './orrery-shipment-launch-window';
import {
  getHohmannTransferDurationYears,
  getTravelDurationYears,
  getVisualOrbitDistanceAu,
} from './orrery-shipment-physics';

type ShipmentStateInput = Pick<SerializedGameState,
  'gameYear' | 'completedTechs' | 'planetUnlocks' | 'terraforming' | 'mercuryComponentDeliveries'>;

export function buildActiveShipmentDots(input: ShipmentStateInput,
  selfSufficiencyByPlanet: Readonly<Record<'mars' | 'venus', number>>,
  fusionTransportUnlockIds: readonly string[],
  orbits: VisualOrbitDefinitions,
  dysonProductionActive = false): ActiveOrreryShipmentDot[] {
  const active: ActiveOrreryShipmentDot[] = [];
  const year = input.gameYear;
  const propulsionMode = resolveGlobalPropulsionMode(input.completedTechs, fusionTransportUnlockIds);

  const mercuryUnlock = input.planetUnlocks['mercury'];
  if (mercuryUnlock?.status === 'in_transit' && mercuryUnlock.transitStartYear !== undefined &&
      mercuryUnlock.arrivalYear !== undefined) {
    active.push(buildDot('mission:earth:mercury', 'ship', 'earth', 'mercury', 'chemical', 'earth_inner_worlds', 'linear', 'predicted',
      mercuryUnlock.transitStartYear, mercuryUnlock.arrivalYear, year));
  }

  for (const entry of input.mercuryComponentDeliveries ?? []) {
    active.push(buildDot(`mercury-delivery:${entry.id}`,
      'materials', 'mercury', entry.targetPlanet, 'mass_driver', 'none',
      entry.targetPlanet === 'europa' ? 'ease_out' : 'linear', 'predicted',
      entry.launchedYear, entry.arrivalYear, year));
  }

  for (const planetId of ['earth', 'mars', 'venus'] as const satisfies readonly TerraformingPlanetId[]) {
    const tf = input.terraforming[planetId];
    if (!tf) continue;
    for (const delivery of tf.actionDeliveries) {
      active.push(buildDot(`action:${planetId}:${delivery.actionId}:${delivery.orderedYear}`,
        'materials', 'mercury', planetId, 'mass_driver', 'none', 'linear', 'predicted',
        delivery.orderedYear, delivery.arrivalYear, year));
    }
    for (const order of tf.dysonShadeInTransit) {
      active.push(buildDot(`shade:${planetId}:${order.orderedYear}:${order.panelCount}`,
        'materials', 'mercury', planetId, 'mass_driver', 'none', 'linear', 'predicted',
        order.orderedYear, order.arrivalYear, year));
    }
    for (const delivery of tf.asteroidDeliveries) {
      active.push(buildDot(`ice:${planetId}:${delivery.orderedYear}:${delivery.waterVolume}`,
        'ice', 'asteroid_belt', planetId, propulsionMode, 'none', 'linear', 'predicted',
        delivery.orderedYear, delivery.arrivalYear, year));
    }
  }

  for (const planetId of ['mars', 'venus'] as const) {
    if (input.planetUnlocks[planetId]?.status !== 'unlocked') continue;
    if (selfSufficiencyByPlanet[planetId] >= EARTH_CARGO_SELF_SUFFICIENCY_THRESHOLD) continue;
    active.push(...buildEarthCargoDots(planetId, year, propulsionMode, orbits));
  }

  if (dysonProductionActive) active.push(buildDysonPanelDot(year));

  return limitVisibleShipmentDots(
    active.filter((dot) => dot.progress >= 0 && dot.progress < 1),
    year,
  );
}

function buildDysonPanelDot(year: number): ActiveOrreryShipmentDot {
  const intervalYears = 4;
  const transitDurationYears = intervalYears;
  const latestLaunchYear = year - modulo(year - ORRERY_ORBIT_EPOCH_GAME_YEAR, intervalYears);
  return buildDot(`dyson-panel:${latestLaunchYear}`, 'dyson_panel', 'mercury', 'sun', 'mass_driver',
    'none', 'linear', 'predicted', latestLaunchYear, latestLaunchYear + transitDurationYears, year);
}

export function buildLaunchWindowStates(currentYear: number,
  completedTechs: readonly string[], fusionTransportUnlockIds: readonly string[],
  orbits: VisualOrbitDefinitions): OrreryShipmentLaunchWindowState[] {
  if (resolveGlobalPropulsionMode(completedTechs, fusionTransportUnlockIds) === 'fusion') {
    return ['mars', 'venus'].map((planetId) => ({
      routeId: `cargo:earth:${planetId}`,
      policy: 'earth_inner_worlds',
      isOpen: true,
      currentAngleDeltaDegrees: null,
      targetAngleDeltaDegrees: null,
    }));
  }
  return (['mars', 'venus'] as const).map((planetId) =>
    buildEarthLaunchWindowState(`cargo:earth:${planetId}`, planetId, currentYear, orbits));
}

export function resolveGlobalPropulsionMode(completedTechs: readonly string[],
  fusionTransportUnlockIds: readonly string[]): OrreryShipmentPropulsionMode {
  return fusionTransportUnlockIds.some((id) => completedTechs.includes(id)) ? 'fusion' : 'chemical';
}

function buildEarthCargoDots(destinationPlanetId: 'mars' | 'venus', year: number,
  propulsionMode: OrreryShipmentPropulsionMode,
  orbits: VisualOrbitDefinitions): ActiveOrreryShipmentDot[] {
  const distanceAu = getVisualOrbitDistanceAu(orbits, 'earth', destinationPlanetId);
  const travelYears = propulsionMode === 'fusion'
    ? getTravelDurationYears(distanceAu, propulsionMode)
    : getHohmannTransferDurationYears(orbits, 'earth', destinationPlanetId);
  const launchYears = propulsionMode === 'fusion'
    ? [getMostRecentFusionLaunchYear(destinationPlanetId, year)]
    : findOpenLaunchYears(
      `cargo:earth:${destinationPlanetId}`, destinationPlanetId, year, travelYears, orbits,
    );
  return launchYears
    .filter((launchYear) => year < launchYear + travelYears)
    .map((launchYear) => buildDot(`cargo:earth:${destinationPlanetId}:${launchYear}`,
      'cargo', 'earth', destinationPlanetId, propulsionMode, 'earth_inner_worlds', 'linear', 'predicted',
      launchYear, launchYear + travelYears, year));
}

function getMostRecentFusionLaunchYear(destinationPlanetId: 'mars' | 'venus', year: number): number {
  const routeOffset = destinationPlanetId === 'mars' ? 0 : FUSION_CARGO_LAUNCH_INTERVAL_YEARS / 2;
  const elapsed = year - ORRERY_ORBIT_EPOCH_GAME_YEAR - routeOffset;
  return year - modulo(elapsed, FUSION_CARGO_LAUNCH_INTERVAL_YEARS);
}

function modulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

function buildDot(id: string, kind: ActiveOrreryShipmentDot['kind'],
  originPlanetId: ActiveOrreryShipmentDot['originPlanetId'],
  destinationPlanetId: ActiveOrreryShipmentDot['destinationPlanetId'],
  propulsionMode: OrreryShipmentPropulsionMode,
  launchWindowPolicy: ActiveOrreryShipmentDot['launchWindowPolicy'],
  motionEasing: ActiveOrreryShipmentDot['motionEasing'],
  arrivalPolicy: ActiveOrreryShipmentDot['arrivalPolicy'],
  launchedYear: number, arrivalYear: number, currentYear: number): ActiveOrreryShipmentDot {
  const duration = Math.max(Number.EPSILON, arrivalYear - launchedYear);
  return {
    id,
    routeId: `${kind}:${originPlanetId}:${destinationPlanetId}`,
    kind,
    originPlanetId,
    destinationPlanetId,
    propulsionMode,
    launchWindowPolicy,
    launchedYear,
    arrivalYear,
    progress: (currentYear - launchedYear) / duration,
    motionEasing,
    arrivalPolicy,
  };
}
