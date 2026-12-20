import type {
  ColonizationSharedData, ColonizationState, PlanetColonizationState,
} from '@app/core/models';
import type { CloudSettlementPopulationConfig } from '@app/core/models/colonization-cloud-settlement.model';
import type { TerminatorProjectDefinition } from '@app/core/models/colonization-special-project.model';
import type { TerminatorCityRecord } from '@app/core/models/colonization-site.model';
import type { EarthSettlerDeparture } from './earth-settler-transit-schedule';
import { allocatePopulationIncrement } from './colonization-secondary-focus';
import { createFoundingSupportCandidate } from './colonization-founding-support';
import type { SettlersArrivedEvent } from '@app/core/models/game-event.model';
import { recordEvent } from './colonization-simulation-transitions';
import { commissionVenusCloudProject } from './venus-cloud-project-commission';
import { getPreparedTerminatorCapacity } from './colonization-prepared-terminator-capacity';
import { getReservedIncomingResidentsForPlanet } from './colonization-cloud-growth-reservations';
import { isTerminatorConstructionProject } from '../../models/colonization-terminator-construction.validation';

export interface EarthSettlerTransitAdvance {
  readonly state: PlanetColonizationState;
  readonly pool: ColonizationState['earthSettlerPool'];
  readonly arrivedSettlers: number;
  readonly arrivals: readonly SettlersArrivedEvent[];
}

export function advanceEarthSettlerTransits(state: PlanetColonizationState,
  pool: ColonizationState['earthSettlerPool'], year: number,
  tuning: ColonizationSharedData, departure: EarthSettlerDeparture | null,
  cloudPopulation?: CloudSettlementPopulationConfig,
  terminatorDefinition?: TerminatorProjectDefinition): EarthSettlerTransitAdvance {
  void tuning;
  void departure;
  if (!state.isUnlocked) return { state, pool, arrivedSettlers: 0, arrivals: [] };
  let next = state;
  let arrivedSettlers = 0;
  const completedIds = new Set(state.completedTransitionIds);
  const arrivals: SettlersArrivedEvent[] = [];
  const flights = state.earthSettlerTransits.filter(item => item.arrivalYear <= year)
    .slice().sort((a, b) => a.arrivalYear - b.arrivalYear || a.id.localeCompare(b.id));
  for (const flight of flights) {
    const target = flight.target;
    if (target.planetId !== state.planetId ||
        !Number.isSafeInteger(flight.settlers) || flight.settlers <= 0 ||
        !Number.isSafeInteger(arrivedSettlers + flight.settlers)) continue;
    if (target.kind === 'cloud_project') {
      const commissioned = commissionVenusCloudProject(next, target.projectId, flight.arrivalYear);
      if (!commissioned.created) continue;
      next = commissioned.state;
      arrivedSettlers += flight.settlers;
      const city = next.settlements[target.settlementId];
      if (city?.kind === 'cloud') recordEvent({ kind: 'settlers_arrived',
        transitionId: `settlers-arrival:${flight.id}`, planetId: 'venus',
        amount: flight.settlers, settlementId: city.id, settlementName: city.name,
        arrivalYear: flight.arrivalYear }, completedIds, arrivals);
      continue;
    }
    if (target.kind === 'existing_settlement') {
      const city = next.terminatorCities[target.settlementId];
      if (city) {
        const arrivalReceipt = `terminator-arrival:${flight.id}`;
        if (completedIds.has(arrivalReceipt)) {
          next = { ...next, earthSettlerTransits: next.earthSettlerTransits
            .filter(item => item.id !== flight.id) };
          continue;
        }
        const applied = applyTerminatorArrival(next, pool.allocations, flight.id, flight.allocationId,
          flight.settlers, city, terminatorDefinition, completedIds);
        if (!applied) continue;
        next = applied;
        arrivedSettlers += flight.settlers;
        recordEvent({ kind: 'settlers_arrived', transitionId: `settlers-arrival:${flight.id}`,
          planetId: 'venus', amount: flight.settlers, settlementId: city.id,
          settlementName: city.name, arrivalYear: flight.arrivalYear }, completedIds, arrivals);
        continue;
      }
    }
    const receiptId = `support:transport:${flight.id}`;
    if (next.fundedSupportCohorts.some(item => item.id === receiptId)) {
      next = { ...next, earthSettlerTransits: next.earthSettlerTransits.filter(item => item.id !== flight.id) };
      continue;
    }
    let settlement;
    if (target.kind === 'existing_settlement') {
      const current = next.settlements[target.settlementId];
      if (!current) continue;
      if (current.kind === 'cloud') {
        const population = current.population + flight.settlers;
        if (!cloudPopulation || next.cloudSettlementOperatingStates[current.id] === 'lost' ||
            !Number.isSafeInteger(population) ||
            population > cloudPopulation.hardCapacity) continue;
        settlement = { ...current, population };
      } else {
        const result = allocatePopulationIncrement({ settlement: current, increment: flight.settlers,
          fundingConfirmed: true });
        if (result.status !== 'applied') continue;
        settlement = result.settlement;
      }
    } else {
      if (next.settlements[target.settlementId] || next.terminatorCities[target.settlementId] ||
          next.researchOutposts[target.settlementId] ||
          Object.values(next.settlements).some(item => item.kind === 'ordinary' && item.regionId === target.regionId)) {
        continue;
      }
      settlement = createFoundingSupportCandidate({ id: target.settlementId, name: target.settlementName,
        planetId: target.planetId, regionId: target.regionId, environment: target.environment,
        primaryFocus: target.primaryFocus, population: flight.settlers, foundedYear: flight.arrivalYear });
    }
    next = { ...next, settlements: { ...next.settlements, [settlement.id]: settlement },
      capitalSettlementId: next.capitalSettlementId ?? settlement.id,
      earthSettlerTransits: next.earthSettlerTransits.filter(item => item.id !== flight.id),
      fundedSupportCohorts: [...next.fundedSupportCohorts, { id: receiptId, settlementId: settlement.id,
        source: target.kind === 'ordinary_founding' ? 'founding' : 'settler_arrival',
        arrivalYear: flight.arrivalYear, residentCount: flight.settlers }] };
    arrivedSettlers += flight.settlers;
    recordEvent({ kind: 'settlers_arrived', transitionId: `settlers-arrival:${flight.id}`,
      planetId: state.planetId, amount: flight.settlers, settlementId: settlement.id,
      settlementName: settlement.name, arrivalYear: flight.arrivalYear }, completedIds, arrivals);
  }
  if (completedIds.size !== state.completedTransitionIds.length ||
      state.completedTransitionIds.some(id => !completedIds.has(id))) {
    next = { ...next, completedTransitionIds: [...completedIds].sort() };
  }
  return { state: next, pool, arrivedSettlers, arrivals };
}

function applyTerminatorArrival(state: PlanetColonizationState,
  allocations: ColonizationState['earthSettlerPool']['allocations'], flightId: string,
  allocationId: string, settlers: number, city: TerminatorCityRecord,
  definition: TerminatorProjectDefinition | undefined, completedIds: Set<string>): PlanetColonizationState | null {
  if (!definition || state.planetId !== 'venus' || city.id.length === 0
    || !Number.isSafeInteger(city.population) || city.population < 0
    || !Number.isSafeInteger(settlers) || settlers <= 0) return null;
  const projects = Object.values(state.terminatorProjects)
    .filter(item => item.kind === 'terminator_commission' && item.cityId === city.id);
  const project = projects.length === 1 ? projects[0] : undefined;
  if (!project || !isTerminatorConstructionProject(project, definition)
    || project.completedYear !== city.commissionedYear || project.name !== city.name
    || project.routeId !== city.routeId) return null;
  const capacity = getPreparedTerminatorCapacity({ definition, city, pendingExpansions: [] });
  const incoming = getReservedIncomingResidentsForPlanet(state, allocations, city.id, allocationId);
  if (capacity.status !== 'ready' || incoming === null || city.population > capacity.value
    || incoming > capacity.value - city.population
    || settlers > capacity.value - city.population - incoming) return null;
  completedIds.add(`terminator-arrival:${flightId}`);
  return { ...state, terminatorCities: { ...state.terminatorCities,
    [city.id]: { ...city, population: city.population + settlers } },
    earthSettlerTransits: state.earthSettlerTransits.filter(item => item.id !== flightId) };
}
