import type {
  ColonizationRegionDefinition, ColonizationSharedData, DevelopmentStageConfig,
  InvestmentPreset, PlanetColonizationState, RegionProjection, ResourceStore,
  SettlementDevelopmentStage, RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import { getDiminishingReturns, getGrowthEase } from './colonization-growth';
import { getColonizationSettlementRegionId } from './colonization-settlement-read';

export interface FoundingEconomy {
  readonly mercuryCost: ResourceStore;
  readonly baseMercuryCost: ResourceStore;
  readonly durationYears: number;
  readonly isAdjacent: boolean;
}

export function getFoundingEconomy(region: ColonizationRegionDefinition,
  state: PlanetColonizationState, tuning: ColonizationSharedData,
  preset: InvestmentPreset, projection?: RegionProjection,
  neighborRegionIds: readonly string[] = region.neighborRegionIds): FoundingEconomy {
  const settlements = Object.values(state.settlements);
  const isAdjacent = neighborRegionIds.some((neighborId) =>
    settlements.some((settlement) => getColonizationSettlementRegionId(settlement) === neighborId));
  const stage = tuning.developmentStages[0];
  const habitability = projection?.habitabilityStars ?? 0;
  const durationMultiplier = 1 / getGrowthEase(habitability, stage, tuning);
  const baseMercuryCost = scaleResourceCost(preset.mercuryCost, region.foundingCostMultiplier);
  return {
    mercuryCost: baseMercuryCost,
    baseMercuryCost,
    durationYears: Math.ceil(tuning.baseFoundingDurationYears
      * region.establishmentDurationMultiplier * preset.durationMultiplier * durationMultiplier),
    isAdjacent,
  };
}

export function getDevelopmentEconomy(settlement: RegionalOrCloudSettlementRecord,
  projection: RegionProjection | undefined, targetStage: DevelopmentStageConfig,
  tuning: ColonizationSharedData, preset: InvestmentPreset): FoundingEconomy {
  const baseMercuryCost = scaleResourceCost(preset.mercuryCost,
    targetStage.developmentDurationMultiplier);
  return {
    mercuryCost: baseMercuryCost,
    baseMercuryCost,
    durationYears: getDevelopmentDuration(settlement, projection, targetStage, tuning, preset),
    isAdjacent: false,
  };
}

export function getDevelopmentDuration(settlement: RegionalOrCloudSettlementRecord,
  projection: RegionProjection | undefined, targetStage: DevelopmentStageConfig,
  tuning: ColonizationSharedData, preset: InvestmentPreset): number {
  const habitability = projection?.habitabilityStars ?? tuning.growth.engineeredSettlementHabitabilityStars;
  const densityPressure = 1 + (1 - getDiminishingReturns(settlement.population,
    habitability, tuning)) * tuning.growth.developmentDurationPressure;
  const ease = getGrowthEase(habitability, targetStage, tuning);
  return Math.ceil(tuning.baseDevelopmentDurationYears * preset.durationMultiplier
    * targetStage.developmentDurationMultiplier * densityPressure / ease);
}

export function getNextDevelopmentStage(current: SettlementDevelopmentStage,
  stages: readonly DevelopmentStageConfig[]): DevelopmentStageConfig | null {
  const index = stages.findIndex((stage) => stage.id === current);
  return index >= 0 ? stages[index + 1] ?? null : null;
}

export function canAffordResources(resources: Readonly<ResourceStore>,
  cost: Readonly<ResourceStore>): boolean {
  return resources.commonOre >= cost.commonOre && resources.rareMetals >= cost.rareMetals
    && resources.polarVolatiles >= cost.polarVolatiles;
}

export function subtractResources(resources: Readonly<ResourceStore>,
  cost: Readonly<ResourceStore>): ResourceStore {
  return {
    commonOre: resources.commonOre - cost.commonOre,
    rareMetals: resources.rareMetals - cost.rareMetals,
    polarVolatiles: resources.polarVolatiles - cost.polarVolatiles,
  };
}

function scaleResourceCost(cost: Readonly<ResourceStore>, multiplier: number): ResourceStore {
  return {
    commonOre: Math.ceil(cost.commonOre * multiplier),
    rareMetals: Math.ceil(cost.rareMetals * multiplier),
    polarVolatiles: Math.ceil(cost.polarVolatiles * multiplier),
  };
}
