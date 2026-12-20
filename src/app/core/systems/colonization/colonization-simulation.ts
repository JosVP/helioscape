import type {
  ColonizationPlanetDefinition, ColonizationSharedData, ColonizationState,
  ColonizationSimulationEvent, PlanetColonizationState,
} from '@app/core/models';
import type { TerminatorProjectDefinition } from '@app/core/models/colonization-special-project.model';
import { DEFAULT_PROJECTION_CONTEXT, type ActiveProjectionContext } from './colonization-projection';
import { advanceEarthSettlerTransits } from './earth-settler-transit';
import { getEarthSettlerTransitSchedule } from './earth-settler-transit-schedule';
import { collectWorldTransitions } from './colonization-simulation-transitions';

export interface ColonizationAdvanceResult {
  readonly state: PlanetColonizationState;
  readonly earthSettlerPool: ColonizationState['earthSettlerPool'];
  readonly events: readonly ColonizationSimulationEvent[];
}

const EMPTY_EARTH_SETTLER_POOL: ColonizationState['earthSettlerPool'] = {
  availableSettlers: 0, allocations: [],
  firstUnlockYear: null, lastGrantYear: null,
};

export function advancePlanetColonization(state: PlanetColonizationState, targetYear: number,
  definition: ColonizationPlanetDefinition, tuning: ColonizationSharedData,
  currentPhaseId: string | null, currentPhaseStartYear?: number,
  projectionContext: ActiveProjectionContext = DEFAULT_PROJECTION_CONTEXT,
  fusionTransportReady = false,
  earthSettlerPool: ColonizationState['earthSettlerPool'] = EMPTY_EARTH_SETTLER_POOL,
  terminatorDefinition?: TerminatorProjectDefinition): ColonizationAdvanceResult {
  void currentPhaseStartYear;
  if (targetYear < state.lastSimulatedYear) return { state, earthSettlerPool, events: [] };
  let settlements = { ...state.settlements };
  let terminatorCities = state.terminatorCities;
  let fundedSupportCohorts = state.fundedSupportCohorts;
  let capitalSettlementId = state.capitalSettlementId;
  let earthSettlerTransits = state.earthSettlerTransits;
  let cloudSettlementProjects = state.cloudSettlementProjects;
  let cloudSettlementOperatingStates = state.cloudSettlementOperatingStates;
  let nextEarthSettlerPool = earthSettlerPool;
  const completedIds = new Set(state.completedTransitionIds);
  const events: ColonizationSimulationEvent[] = [];
  const transitSchedule = getEarthSettlerTransitSchedule(state, earthSettlerPool,
    targetYear, tuning, fusionTransportReady);
  const years = [...new Set([...transitSchedule.eventYears, targetYear])]
    .sort((left, right) => left - right);

  for (const year of years) {
    const departure = transitSchedule.departures.find((event) => event.year === year) ?? null;
    const transitAdvance = advanceEarthSettlerTransits({ ...state,
      settlements, capitalSettlementId, fundedSupportCohorts, earthSettlerTransits,
      terminatorCities,
      cloudSettlementProjects, cloudSettlementOperatingStates,
      completedTransitionIds: [...completedIds] },
      nextEarthSettlerPool, year, tuning, departure, definition.cloudSettlements?.population,
      terminatorDefinition);
    events.push(...transitAdvance.arrivals);
    for (const id of transitAdvance.state.completedTransitionIds) completedIds.add(id);
    nextEarthSettlerPool = transitAdvance.pool;
    earthSettlerTransits = transitAdvance.state.earthSettlerTransits;
    cloudSettlementProjects = transitAdvance.state.cloudSettlementProjects;
    cloudSettlementOperatingStates = transitAdvance.state.cloudSettlementOperatingStates;
    settlements = transitAdvance.state.settlements;
    terminatorCities = transitAdvance.state.terminatorCities;
    capitalSettlementId = transitAdvance.state.capitalSettlementId;
    fundedSupportCohorts = transitAdvance.state.fundedSupportCohorts;
  }

  let next: PlanetColonizationState = { ...state, settlements, terminatorCities, capitalSettlementId,
    earthSettlerTransits, fundedSupportCohorts, cloudSettlementProjects,
    cloudSettlementOperatingStates,
    lastSimulatedYear: targetYear,
    lastProjectionPhaseId: currentPhaseId, completedTransitionIds: [...completedIds].sort() };
  collectWorldTransitions(state, next, definition, tuning, currentPhaseId, completedIds, events,
    projectionContext);
  next = { ...next, completedTransitionIds: [...completedIds].sort() };
  return { state: next, earthSettlerPool: nextEarthSettlerPool, events };
}
