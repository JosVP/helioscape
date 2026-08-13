import type {
  ColonizationCommitment, ColonizationPlanetDefinition, ColonizationSharedData,
  PlanetColonizationState, RegionProjection, ResourceStore, SettlementState,
} from '@app/core/models';
import {
  getDevelopmentStage, getSettlementPopulationAtYear, getStageConfig,
} from './colonization-growth';

export function advancePlanetColonization(state: PlanetColonizationState, targetYear: number,
  definition: ColonizationPlanetDefinition, tuning: ColonizationSharedData,
  currentPhaseId: string | null): PlanetColonizationState {
  if (targetYear < state.lastSimulatedYear) return state;
  let settlements = { ...state.settlements };
  const due = state.commitments.filter((item) => item.completionYear <= targetYear)
    .slice().sort((a, b) => a.completionYear - b.completionYear || a.id.localeCompare(b.id));
  for (const commitment of due) {
    settlements = growSettlements(settlements, commitment.completionYear, definition, tuning, currentPhaseId);
    settlements = applyCommitment(settlements, commitment, definition, tuning);
  }
  settlements = growSettlements(settlements, targetYear, definition, tuning, currentPhaseId);
  const dueIds = new Set(due.map((item) => item.id));
  return {
    ...state,
    settlements,
    commitments: state.commitments.filter((item) => !dueIds.has(item.id)),
    selfSufficiency: calculateSelfSufficiency(settlements, definition, tuning, currentPhaseId),
    lastSimulatedYear: targetYear,
  };
}

function growSettlements(settlements: Readonly<Record<string, SettlementState>>, year: number,
  definition: ColonizationPlanetDefinition, tuning: ColonizationSharedData,
  phaseId: string | null): Record<string, SettlementState> {
  return Object.fromEntries(Object.values(settlements).map((settlement) => {
    const projection = getProjection(definition, settlement.regionId, phaseId);
    const population = getSettlementPopulationAtYear(settlement, year, projection, tuning);
    return [settlement.id, { ...settlement, population,
      developmentStage: getDevelopmentStage(population, tuning.developmentStages) }];
  }));
}

function applyCommitment(settlements: Record<string, SettlementState>, commitment: ColonizationCommitment,
  definition: ColonizationPlanetDefinition, tuning: ColonizationSharedData): Record<string, SettlementState> {
  if (commitment.kind === 'founding') {
    if (settlements[commitment.settlementId] ||
        (commitment.regionId !== null && !definition.regions.some((region) => region.id === commitment.regionId))) {
      return settlements;
    }
    const settlement: SettlementState = {
      id: commitment.settlementId, name: commitment.settlementName, planetId: commitment.planetId,
      regionId: commitment.regionId, plannedRegionId: null, type: commitment.settlementType,
      foundedYear: commitment.completionYear, population: commitment.settlersCommitted,
      growthAnchorPopulation: commitment.settlersCommitted, growthAnchorYear: commitment.completionYear,
      developmentStage: getDevelopmentStage(commitment.settlersCommitted, tuning.developmentStages),
      investedMercuryResources: commitment.mercuryCost, identityTags: ['first_settlement'],
      isCapital: commitment.isCapital,
    };
    return { ...settlements, [settlement.id]: settlement };
  }
  const current = settlements[commitment.settlementId];
  if (!current) return settlements;
  const population = current.population + commitment.settlersCommitted;
  return { ...settlements, [current.id]: { ...current, population,
    growthAnchorPopulation: population, growthAnchorYear: commitment.completionYear,
    developmentStage: getDevelopmentStage(population, tuning.developmentStages),
    investedMercuryResources: addResources(current.investedMercuryResources, commitment.mercuryCost) } };
}

function calculateSelfSufficiency(settlements: Readonly<Record<string, SettlementState>>,
  definition: ColonizationPlanetDefinition, tuning: ColonizationSharedData, phaseId: string | null): number {
  const total = Object.values(settlements).reduce((sum, settlement) => {
    const projection = getProjection(definition, settlement.regionId, phaseId);
    if (!projection) return sum;
    const stage = getStageConfig(settlement.developmentStage, tuning.developmentStages);
    return sum + projection.fertilityStars * stage.regionalOutputMultiplier
      * tuning.selfSufficiencyPerFertilityStar;
  }, 0);
  return Math.min(100, total);
}

function getProjection(definition: ColonizationPlanetDefinition, regionId: string | null,
  phaseId: string | null): RegionProjection | undefined {
  if (regionId === null || phaseId === null) return undefined;
  return definition.regions.find((region) => region.id === regionId)
    ?.projections.find((projection) => projection.phaseId === phaseId);
}

function addResources(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): ResourceStore {
  return { commonOre: left.commonOre + right.commonOre, rareMetals: left.rareMetals + right.rareMetals,
    polarVolatiles: left.polarVolatiles + right.polarVolatiles };
}
