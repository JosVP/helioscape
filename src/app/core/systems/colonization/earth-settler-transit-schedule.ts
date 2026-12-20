import type {
  ColonizationSharedData, ColonizationState, EarthSettlerTransit, PlanetColonizationState,
} from '@app/core/models';
import {
  getLaunchWindowStatus, getSettlerLaunchEvents,
} from './colonization-settler-launch-events';
import { prepareSettlerLaunchSchedule } from './colonization-settler-launch-schedule';
import { ORRERY_SHIPMENT_ORBIT_DEFINITIONS } from '../orrery-shipment-scheduling.config';

export interface EarthSettlerDeparture {
  readonly year: number;
  readonly propulsionMode: EarthSettlerTransit['propulsionMode'];
}

export interface EarthSettlerTransitSchedule {
  readonly eventYears: readonly number[];
  readonly departures: readonly EarthSettlerDeparture[];
}

export function getEarthSettlerLaunchCountdownYears(planetId: 'mars' | 'venus',
  currentYear: number): number {
  const status = getLaunchWindowStatus({ schedule: getWindowCloseSchedule(planetId), year: currentYear });
  if (status.status !== 'ready') {
    throw new Error(`Earth settler launch window unavailable for ${planetId}: ${status.reason}`);
  }
  return Math.max(1, Math.ceil(status.proposal.nextEventYear - currentYear));
}

export function getEarthSettlerTransitSchedule(state: PlanetColonizationState,
  pool: ColonizationState['earthSettlerPool'], targetYear: number,
  tuning: ColonizationSharedData, fusionTransportReady: boolean): EarthSettlerTransitSchedule {
  if (!state.isUnlocked) return { eventYears: [], departures: [] };
  const route = tuning.earthSettlerRoutes.find((item) => item.destinationPlanetId === state.planetId);
  if (!route) throw new Error(`Earth settler route unavailable for ${state.planetId}`);
  // NOTE: Numeric queues have no target or funded reservation. They cannot authorize a departure.
  void pool;
  void fusionTransportReady;
  const arrivals = state.earthSettlerTransits.map((transit) => transit.arrivalYear)
    .filter((year) => year > state.lastSimulatedYear && year <= targetYear);
  return { eventYears: [...new Set(arrivals)].sort((left, right) => left - right), departures: [] };
}

export function nextChemicalDeparture(planetId: 'mars' | 'venus', afterYear: number,
  throughYear: number): number | null {
  const events = getSettlerLaunchEvents({ schedule: getWindowCloseSchedule(planetId), afterYear, throughYear });
  return events.status === 'ready' ? events.proposal.firstEventYear : null;
}

function getWindowCloseSchedule(planetId: 'mars' | 'venus') {
  const schedule = prepareSettlerLaunchSchedule({
    kind: 'analytical',
    routeId: `settlers:earth:${planetId}`,
    destinationPlanetId: planetId,
    orbits: ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    eventDefinition: 'window_close',
  });
  if (schedule.status !== 'ready') {
    throw new Error(`Earth settler launch schedule unavailable for ${planetId}: ${schedule.reason}`);
  }
  return schedule.proposal;
}
