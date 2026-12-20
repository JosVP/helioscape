import type {
  ColonizationCommitment, ColonizationPlanetDefinition, ColonizationPlanetId, ColonizationState,
  PlanetColonizationState, PlanetState, ResourceStore, RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import { createInitialOuterResearchOutposts } from '@app/core/models/colonization-outpost-world';
import {
  canAffordResources, subtractResources,
} from '@app/core/systems/colonization/colonization-economy';
import { isRegionalOrCloudSettlementRecord } from '@app/core/models/colonization-settlement.validation';
import { createEmptyColonizationHistoricalFacts } from '@app/core/systems/colonization/colonization-history';
import { allocatePopulationIncrement } from '@app/core/systems/colonization/colonization-secondary-focus';
import { getReservedIncomingResidents } from '@app/core/systems/colonization/colonization-cloud-growth-reservations';
import type { RegionReachGraph } from '../../models/colonization-reach.model';

const EMPTY_COLONY_RESOURCES = { food: 0, minerals: 0, components: 0 } as const;
const EMPTY_SETTLEMENT_PROGRESS = { naturalGrowth: 0, production: EMPTY_COLONY_RESOURCES } as const;

export interface QueueCommitmentResult {
  readonly state: ColonizationState;
  readonly queued: boolean;
}

export interface CommitColonizationResult extends QueueCommitmentResult {
  readonly resources: ResourceStore;
}

export function createInitialColonization(definitions: readonly ColonizationPlanetDefinition[],
  year: number): ColonizationState {
  const planets = Object.fromEntries(definitions.map((definition) => {
    const settlements: Record<string, RegionalOrCloudSettlementRecord> = Object.fromEntries(
      definition.startingSettlements.map((seed) =>
        [seed.id, createSettlementFromSeed(seed, definition.planetId, year)]));
    const firstOrdinary = Object.values(settlements).find(settlement => settlement.kind === 'ordinary');
    const state: PlanetColonizationState = {
      planetId: definition.planetId, isUnlocked: false, unlockedByPolicyId: null,
      unlockedSettlementTypes: [], earthSettlerTransits: [],
      fundedSupportCohorts: [],
      settlements, capitalSettlementId: firstOrdinary?.id ?? null,
      terminatorCities: {}, terminatorProjects: {}, terminatorRelocation: null,
      researchOutposts: {}, researchOutpostProjects: {},
      reserves: { ...EMPTY_COLONY_RESOURCES },
      milestoneHistory: {
        civilizationAchievement: null, terraformingCompletionAchievement: null,
        highlyDevelopedSettlementYears: {},
      },
      cloudSettlementOperatingStates: Object.fromEntries(Object.values(settlements)
        .filter((settlement) => settlement.kind === 'cloud')
        .map((settlement) => [settlement.id, 'natural_buoyancy'])),
      venusTransitions: {}, commitments: [], lastSimulatedYear: year,
      lastProjectionPhaseId: null, completedTransitionIds: [], cloudSettlementProjects: {},
      historicalFacts: createEmptyColonizationHistoricalFacts(),
    };
    return [definition.planetId, state];
  })) as Record<ColonizationPlanetId, PlanetColonizationState>;
  return { ...planets, earthSettlerPool: {
    availableSettlers: 0, allocations: [],
    firstUnlockYear: null, lastGrantYear: null,
  }, annualResourceLedger: null, outerWorldResearchOutposts: createInitialOuterResearchOutposts() };
}

function createSettlementFromSeed(seed: ColonizationPlanetDefinition['startingSettlements'][number],
  planetId: ColonizationPlanetDefinition['planetId'], year: number): RegionalOrCloudSettlementRecord {
  if (seed.kind === 'ordinary') {
    return { id: seed.id, name: seed.name, planetId, population: seed.population, kind: 'ordinary',
      progress: structuredClone(EMPTY_SETTLEMENT_PROGRESS),
      regionId: seed.regionId, environment: seed.environment, primaryFocus: seed.primaryFocus,
      foundedYear: year, secondaryFocus: seed.secondaryFocus };
  }
  if (planetId !== 'venus') throw new Error(`Colonization data: cloud seed "${seed.id}" is not on Venus`);
  return { id: seed.id, name: seed.name, planetId, population: seed.population, kind: 'cloud',
    progress: structuredClone(EMPTY_SETTLEMENT_PROGRESS),
    siteId: seed.siteId, primaryFocus: seed.primaryFocus, foundedYear: year };
}

export function queueCommitment(state: ColonizationState,
  commitment: ColonizationCommitment, graph?: RegionReachGraph): QueueCommitmentResult {
  // Population commitments bypass the funded target-flight boundary.
  void commitment;
  void graph;
  return { state, queued: false };
}

export function commitColonization(state: ColonizationState, resources: ResourceStore,
  availableResources: Readonly<ResourceStore>, commitment: ColonizationCommitment,
  graph?: RegionReachGraph): CommitColonizationResult {
  if (!canAffordResources(availableResources, commitment.mercuryCost)) {
    return { state, resources, queued: false };
  }
  const queued = queueCommitment(state, commitment, graph);
  if (!queued.queued) return { state, resources, queued: false };
  return { state: queued.state, resources: subtractResources(resources, commitment.mercuryCost),
    queued: true };
}

export function setSettlementPopulation(state: ColonizationState, planetId: ColonizationPlanetId,
  settlementId: string, population: number, cloudHardCapacity: number | null = null): ColonizationState {
  const planet = state[planetId];
  const settlement = planet.settlements[settlementId];
  if (!settlement) return state;
  const targetPopulation = Math.max(0, Math.floor(population));
  if (!Number.isSafeInteger(targetPopulation)) return state;
  if (settlement.kind === 'cloud') {
    if (cloudHardCapacity === null || !Number.isSafeInteger(cloudHardCapacity) ||
        cloudHardCapacity <= 0) return state;
    const incomingResidents = getReservedIncomingResidents(state, planetId, settlementId);
    if (incomingResidents === null || incomingResidents > cloudHardCapacity) return state;
    const availableCapacity = cloudHardCapacity - incomingResidents;
    if (!Number.isSafeInteger(availableCapacity) || settlement.population > availableCapacity ||
        targetPopulation > availableCapacity) return state;
  }
  const fundedSupportCount = planet.fundedSupportCohorts
    .filter(cohort => cohort.settlementId === settlementId)
    .reduce((total, cohort) => total + cohort.residentCount, 0);
  if (!Number.isSafeInteger(fundedSupportCount) || targetPopulation < fundedSupportCount) return state;
  let updated = { ...settlement, population: targetPopulation };
  if (settlement.kind === 'ordinary' && settlement.secondaryFocus !== null) {
    const secondary = settlement.secondaryFocus;
    if (targetPopulation < secondary.activationPrimaryPopulation) return state;
    const baseline = { ...settlement, population: secondary.activationPrimaryPopulation,
      secondaryFocus: { ...secondary, assignedPopulation: 0, splitRemainder: 0 } };
    // Debug edits bypass payment but keep the same deterministic population split.
    const allocation = allocatePopulationIncrement({ settlement: baseline,
      increment: targetPopulation - baseline.population, fundingConfirmed: true });
    if (allocation.status !== 'applied') return state;
    updated = allocation.settlement;
  }
  if (!isRegionalOrCloudSettlementRecord(updated)) return state;
  return { ...state, [planetId]: { ...planet, settlements: { ...planet.settlements,
    [settlementId]: updated } } };
}

export function syncPlanetPopulations(planets: Record<string, PlanetState>,
  colonization: ColonizationState): Record<string, PlanetState> {
  let result = planets;
  for (const state of [colonization.mars, colonization.venus]) {
    if (!state) continue;
    const planet = result[state.planetId];
    if (!planet) continue;
    const population = [...Object.values(state.settlements),
      ...Object.values(state.terminatorCities), ...Object.values(state.researchOutposts)]
      .reduce((total, settlement) => total + settlement.population, 0);
    if (planet.population === population) continue;
    result = { ...result, [state.planetId]: { ...planet, population } };
  }
  for (const state of Object.values(colonization.outerWorldResearchOutposts)) {
    const planet = result[state.planetId];
    if (!planet) continue;
    const population = Object.values(state.researchOutposts)
      .reduce((total, outpost) => total + outpost.population, 0);
    if (planet.population === population) continue;
    result = { ...result, [state.planetId]: { ...planet, population } };
  }
  return result;
}
