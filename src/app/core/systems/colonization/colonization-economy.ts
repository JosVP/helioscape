import type {
  ColonizationRegionDefinition, ColonizationSharedData, DevelopmentStageConfig,
  InvestmentPreset, PlanetColonizationState, ResourceStore, SettlementDevelopmentStage,
} from '@app/core/models';

export interface FoundingEconomy {
  readonly mercuryCost: ResourceStore;
  readonly durationYears: number;
  readonly isAdjacent: boolean;
  readonly isStrategicLeap: boolean;
}

export function getFoundingEconomy(region: ColonizationRegionDefinition,
  state: PlanetColonizationState, tuning: ColonizationSharedData,
  preset: InvestmentPreset): FoundingEconomy {
  const settlements = Object.values(state.settlements);
  const isAdjacent = region.neighborRegionIds.some((neighborId) =>
    settlements.some((settlement) => settlement.regionId === neighborId));
  const isStrategicLeap = settlements.length > 0 && !isAdjacent;
  const connectionMultiplier = isAdjacent
    ? tuning.adjacentCostMultiplier
    : isStrategicLeap ? tuning.strategicLeapCostMultiplier : 1;
  const durationMultiplier = isAdjacent ? tuning.adjacentDurationMultiplier : 1;
  return {
    mercuryCost: scaleResourceCost(preset.mercuryCost,
      region.foundingCostMultiplier * connectionMultiplier),
    durationYears: Math.ceil(region.establishmentYears * preset.durationMultiplier * durationMultiplier),
    isAdjacent,
    isStrategicLeap,
  };
}

export function getDevelopmentDuration(tuning: ColonizationSharedData,
  preset: InvestmentPreset): number {
  return Math.ceil(tuning.baseDevelopmentDurationYears * preset.durationMultiplier);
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
