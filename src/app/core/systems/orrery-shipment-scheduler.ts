import type {
  ActiveOrreryShipmentDot,
  OrreryShipmentLaunchWindowState,
  TerraformingPlanetId,
  OrreryShipmentPropulsionMode,
  SerializedGameState,
  ColonizationState,
} from '@app/core/models';
import {
  ORRERY_ORBIT_EPOCH_GAME_YEAR,
  type VisualOrbitDefinitions,
} from './orrery-shipment-scheduling.config';
import { limitVisibleShipmentDots } from './orrery-shipment-density';
import { findOpenLaunchYears, buildEarthLaunchWindowState } from './orrery-shipment-launch-window';
import { getHohmannTransferDurationYears, getTravelDurationYears,
  getVisualOrbitDistanceAu } from './orrery-shipment-physics';
import { buildRecurringExportDots } from './orrery-recurring-shipment-scheduler';

type ShipmentStateInput = Pick<SerializedGameState,
  'gameYear' | 'completedTechs' | 'planetUnlocks' | 'terraforming' |
  'mercuryComponentDeliveries' | 'jovianExportNetworks' | 'venusNitrogenExportActivationYear'> & {
  readonly colonization?: ColonizationState;
};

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
        'icy_asteroid', 'asteroid_belt', planetId, propulsionMode, 'none', 'linear', 'predicted',
        delivery.orderedYear, delivery.arrivalYear, year));
    }
  }

  active.push(...buildRecurringExportDots(
    year, input.jovianExportNetworks, input.venusNitrogenExportActivationYear));

  addEarthCargoDots(active, input.colonization, year, propulsionMode, orbits);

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
    return [];
  }
  return (['mars', 'venus'] as const).map((planetId) =>
    buildEarthLaunchWindowState(`cargo:earth:${planetId}`, planetId, currentYear, orbits));
}

export function resolveGlobalPropulsionMode(completedTechs: readonly string[],
  fusionTransportUnlockIds: readonly string[]): OrreryShipmentPropulsionMode {
  return fusionTransportUnlockIds.some((id) => completedTechs.includes(id)) ? 'fusion' : 'chemical';
}

function addEarthCargoDots(active: ActiveOrreryShipmentDot[], colonization: ColonizationState | undefined,
  year: number, propulsionMode: OrreryShipmentPropulsionMode, orbits: VisualOrbitDefinitions): void {
  if (!colonization) return;
  for (const destinationPlanetId of ['mars', 'venus'] as const) {
    const destination = colonization[destinationPlanetId];
    if (!Object.values(destination.settlements).some((settlement) => settlement.population >= 1)) continue;
    const distanceAu = getVisualOrbitDistanceAu(orbits, 'earth', destinationPlanetId);
    const transitYears = propulsionMode === 'fusion'
      ? getTravelDurationYears(distanceAu, propulsionMode)
      : getHohmannTransferDurationYears(orbits, 'earth', destinationPlanetId);
    const launches = findOpenLaunchYears(`cargo:earth:${destinationPlanetId}`, destinationPlanetId,
      year, transitYears, orbits);
    for (const launchedYear of launches) active.push(buildDot(
      `cargo:earth:${destinationPlanetId}:${launchedYear}`, 'cargo', 'earth', destinationPlanetId,
      propulsionMode, 'earth_inner_worlds', 'linear', 'predicted', launchedYear,
      launchedYear + transitYears, year));
  }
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
