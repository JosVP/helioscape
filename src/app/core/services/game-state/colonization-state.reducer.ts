import type {
  ColonizationCommitment, ColonizationPlanetDefinition, ColonizationState,
  DevelopmentStageConfig, PlanetColonizationState, PlanetState, ResourceStore, SettlementState,
} from '@app/core/models';
import { getDevelopmentStage } from '@app/core/systems/colonization/colonization-growth';
import {
  canAffordResources, subtractResources,
} from '@app/core/systems/colonization/colonization-economy';
import { createEmptyColonizationHistoricalFacts } from '@app/core/systems/colonization/colonization-history';

const ZERO_RESOURCES: Readonly<ResourceStore> = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

export interface QueueCommitmentResult {
  readonly state: ColonizationState;
  readonly queued: boolean;
}

export interface CommitColonizationResult extends QueueCommitmentResult {
  readonly resources: ResourceStore;
}

export function createInitialColonization(definitions: readonly ColonizationPlanetDefinition[],
  year: number, stages: readonly DevelopmentStageConfig[]): ColonizationState {
  return Object.fromEntries(definitions.map((definition) => {
    const settlements = Object.fromEntries(definition.startingSettlements.map((seed, index) => [seed.id, {
      id: seed.id, name: seed.name, planetId: definition.planetId, regionId: seed.regionId,
      plannedRegionId: null, type: seed.type, foundedYear: year, population: seed.population,
      growthAnchorPopulation: seed.population, growthAnchorYear: year,
      developmentStage: getDevelopmentStage(seed.population, 0, stages),
      completedDevelopmentInvestments: 0,
      investedMercuryResources: ZERO_RESOURCES, isCapital: index === 0,
      cloudSettlementState: seed.type === 'cloud' ? 'natural_buoyancy' : null,
      transitionState: null,
    } satisfies SettlementState]));
    const state: PlanetColonizationState = {
      planetId: definition.planetId, isUnlocked: false, unlockedByPolicyId: null,
      unlockedSettlementTypes: [], availableSettlers: 0,
      earthSettlerReserve: 0, earthSettlerQueue: 0, earthSettlerTransits: [],
      settlements, commitments: [], lastSimulatedYear: year, lastSettlerGrantYear: year,
      lastProjectionPhaseId: null, completedTransitionIds: [], cloudSettlementProjects: {},
      historicalFacts: createEmptyColonizationHistoricalFacts(),
    };
    return [definition.planetId, state];
  })) as ColonizationState;
}

export function queueCommitment(state: ColonizationState,
  commitment: ColonizationCommitment): QueueCommitmentResult {
  const planet = state[commitment.planetId];
  const duplicate = planet.commitments.some((item) => item.id === commitment.id ||
    item.settlementId === commitment.settlementId ||
    (commitment.kind === 'founding' && item.kind === 'founding' &&
      commitment.regionId !== null && item.regionId === commitment.regionId));
  const invalidTarget = commitment.kind === 'founding'
    ? planet.settlements[commitment.settlementId] !== undefined
    : planet.settlements[commitment.settlementId] === undefined;
  const invalidSettlers = commitment.kind === 'founding'
    ? commitment.settlersCommitted <= 0 : commitment.settlersCommitted < 0;
  if (duplicate || invalidTarget || invalidSettlers ||
      commitment.settlersCommitted > planet.availableSettlers) return { state, queued: false };
  return { queued: true, state: { ...state, [planet.planetId]: { ...planet,
    availableSettlers: planet.availableSettlers - commitment.settlersCommitted,
    commitments: [...planet.commitments, commitment] } } };
}

export function commitColonization(state: ColonizationState, resources: ResourceStore,
  availableResources: Readonly<ResourceStore>, commitment: ColonizationCommitment): CommitColonizationResult {
  if (!canAffordResources(availableResources, commitment.mercuryCost)) {
    return { state, resources, queued: false };
  }
  const queued = queueCommitment(state, commitment);
  if (!queued.queued) return { state, resources, queued: false };
  return { state: queued.state, resources: subtractResources(resources, commitment.mercuryCost),
    queued: true };
}

export function addAvailableSettlers(state: ColonizationState, planetId: keyof ColonizationState,
  amount: number): ColonizationState {
  const planet = state[planetId];
  const availableSettlers = Math.max(0, Math.floor(planet.availableSettlers + amount));
  return { ...state, [planetId]: { ...planet, availableSettlers } };
}

export function setEarthSettlerQueue(state: ColonizationState, planetId: keyof ColonizationState,
  queue: number): ColonizationState {
  const planet = state[planetId];
  const totalEarthSettlers = planet.earthSettlerReserve + planet.earthSettlerQueue;
  const earthSettlerQueue = Math.max(0, Math.min(totalEarthSettlers, Math.floor(queue)));
  return { ...state, [planetId]: { ...planet, earthSettlerQueue,
    earthSettlerReserve: totalEarthSettlers - earthSettlerQueue } };
}

export function setSettlementPopulation(state: ColonizationState, planetId: keyof ColonizationState,
  settlementId: string, population: number, year: number,
  stages: readonly DevelopmentStageConfig[]): ColonizationState {
  const planet = state[planetId];
  const settlement = planet.settlements[settlementId];
  if (!settlement) return state;
  const safePopulation = Math.max(0, Math.floor(population));
  return { ...state, [planetId]: { ...planet, settlements: { ...planet.settlements,
    [settlementId]: { ...settlement, population: safePopulation,
      growthAnchorPopulation: safePopulation, growthAnchorYear: year,
      developmentStage: getDevelopmentStage(safePopulation,
        settlement.completedDevelopmentInvestments, stages) } } } };
}

export function syncPlanetPopulations(planets: Record<string, PlanetState>,
  colonization: ColonizationState): Record<string, PlanetState> {
  let result = planets;
  for (const state of Object.values(colonization)) {
    const planet = result[state.planetId];
    if (!planet) continue;
    const population = Object.values(state.settlements)
      .reduce((total, settlement) => total + settlement.population, 0);
    if (planet.population === population) continue;
    result = { ...result, [state.planetId]: { ...planet, population } };
  }
  return result;
}
