import type {
  ColonizationCommitment, ColonizationPlanetDefinition, ColonizationState,
  DevelopmentStageConfig, PlanetColonizationState, PlanetState, ResourceStore, SettlementState,
} from '@app/core/models';
import { getDevelopmentStage } from '@app/core/systems/colonization/colonization-growth';

const ZERO_RESOURCES: Readonly<ResourceStore> = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

export interface QueueCommitmentResult {
  readonly state: ColonizationState;
  readonly queued: boolean;
}

export function createInitialColonization(definitions: readonly ColonizationPlanetDefinition[],
  year: number, stages: readonly DevelopmentStageConfig[]): ColonizationState {
  return Object.fromEntries(definitions.map((definition) => {
    const settlements = Object.fromEntries(definition.startingSettlements.map((seed) => [seed.id, {
      id: seed.id, name: seed.name, planetId: definition.planetId, regionId: seed.regionId,
      plannedRegionId: null, type: seed.type, foundedYear: year, population: seed.population,
      growthAnchorPopulation: seed.population, growthAnchorYear: year,
      developmentStage: getDevelopmentStage(seed.population, stages),
      investedMercuryResources: ZERO_RESOURCES, identityTags: [], isCapital: seed.isCapital,
    } satisfies SettlementState]));
    const state: PlanetColonizationState = {
      planetId: definition.planetId, isUnlocked: false, unlockedByPolicyId: null,
      unlockedSettlementTypes: [], availableSettlers: 0, selfSufficiency: 0,
      settlements, commitments: [], lastSimulatedYear: year,
    };
    return [definition.planetId, state];
  })) as ColonizationState;
}

export function queueCommitment(state: ColonizationState,
  commitment: ColonizationCommitment): QueueCommitmentResult {
  const planet = state[commitment.planetId];
  const duplicate = planet.commitments.some((item) => item.id === commitment.id);
  const invalidTarget = commitment.kind === 'founding'
    ? planet.settlements[commitment.settlementId] !== undefined
    : planet.settlements[commitment.settlementId] === undefined;
  if (duplicate || invalidTarget || commitment.settlersCommitted <= 0 ||
      commitment.settlersCommitted > planet.availableSettlers) return { state, queued: false };
  return { queued: true, state: { ...state, [planet.planetId]: { ...planet,
    availableSettlers: planet.availableSettlers - commitment.settlersCommitted,
    commitments: [...planet.commitments, commitment] } } };
}

export function addAvailableSettlers(state: ColonizationState, planetId: keyof ColonizationState,
  amount: number): ColonizationState {
  const planet = state[planetId];
  const availableSettlers = Math.max(0, Math.floor(planet.availableSettlers + amount));
  return { ...state, [planetId]: { ...planet, availableSettlers } };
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
      developmentStage: getDevelopmentStage(safePopulation, stages) } } } };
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
