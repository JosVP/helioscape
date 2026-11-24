import type {
  ColonizationRegionDefinition, ColonizationSharedData, DevelopmentStageConfig,
  InvestmentPreset, PlanetColonizationState, RegionProjection, ResourceStore,
  SettlementDevelopmentStage, SettlementState,
} from '@app/core/models';
import { getDiminishingReturns, getGrowthEase } from './colonization-growth';
import { calculateIndustryDiscount } from './colonization-output';

export interface FoundingEconomy {
  readonly mercuryCost: ResourceStore;
  readonly baseMercuryCost: ResourceStore;
  readonly durationYears: number;
  readonly isAdjacent: boolean;
  readonly isStrategicLeap: boolean;
  readonly connectionCostMultiplier: number;
  readonly industryDiscountRate: number;
}

export function getFoundingEconomy(region: ColonizationRegionDefinition,
  state: PlanetColonizationState, tuning: ColonizationSharedData,
  preset: InvestmentPreset, localIndustry = 0,
  projection?: RegionProjection): FoundingEconomy {
  const settlements = Object.values(state.settlements);
  const isAdjacent = region.neighborRegionIds.some((neighborId) =>
    settlements.some((settlement) => settlement.regionId === neighborId &&
      settlement.developmentStage !== 'pioneer'));
  const hasTerritorialCommitment = settlements.length > 0 || state.commitments.some((commitment) =>
    commitment.kind === 'founding');
  const isStrategicLeap = hasTerritorialCommitment && !isAdjacent;
  const connectionMultiplier = isAdjacent
    ? tuning.adjacentCostMultiplier
    : isStrategicLeap ? tuning.strategicLeapCostMultiplier : 1;
  const stage = tuning.developmentStages[0];
  const habitability = projection?.habitabilityStars ?? 0;
  const durationMultiplier = (isAdjacent ? tuning.adjacentDurationMultiplier : 1)
    / getGrowthEase(habitability, stage, tuning);
  const baseMercuryCost = scaleResourceCost(preset.mercuryCost,
    region.foundingCostMultiplier * connectionMultiplier);
  const industryDiscountRate = calculateIndustryDiscount(localIndustry, tuning);
  return {
    mercuryCost: scaleResourceCost(baseMercuryCost, 1 - industryDiscountRate),
    baseMercuryCost,
    durationYears: Math.ceil(tuning.baseFoundingDurationYears
      * region.establishmentDurationMultiplier * preset.durationMultiplier * durationMultiplier),
    isAdjacent,
    isStrategicLeap,
    connectionCostMultiplier: connectionMultiplier,
    industryDiscountRate,
  };
}

export function getDevelopmentEconomy(settlement: SettlementState,
  projection: RegionProjection | undefined, targetStage: DevelopmentStageConfig,
  tuning: ColonizationSharedData, preset: InvestmentPreset,
  localIndustry = 0): FoundingEconomy {
  const habitability = projection?.habitabilityStars ?? tuning.growth.engineeredSettlementHabitabilityStars;
  const densityPressure = 1 + (1 - getDiminishingReturns(settlement.population,
    habitability, tuning)) * tuning.growth.developmentDurationPressure;
  const ease = getGrowthEase(habitability, targetStage, tuning);
  const industryDiscountRate = calculateIndustryDiscount(localIndustry, tuning);
  const baseMercuryCost = scaleResourceCost(preset.mercuryCost,
    targetStage.developmentDurationMultiplier);
  return {
    mercuryCost: scaleResourceCost(baseMercuryCost, 1 - industryDiscountRate),
    baseMercuryCost,
    durationYears: Math.ceil(tuning.baseDevelopmentDurationYears * preset.durationMultiplier
      * targetStage.developmentDurationMultiplier * densityPressure / ease),
    isAdjacent: false,
    isStrategicLeap: false,
    connectionCostMultiplier: 1,
    industryDiscountRate,
  };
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
