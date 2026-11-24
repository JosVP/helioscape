import type {
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetColonizationOutput,
  PlanetColonizationState, SettlementRegionalOutput, SettlementState,
} from '@app/core/models';
import { clamp } from '@app/shared/utils/math.utils';
import { getStageConfig } from './colonization-growth';
import { DEFAULT_PROJECTION_CONTEXT, findRegionProjection,
  type ActiveProjectionContext } from './colonization-projection';

export function calculateRegionalOutput(settlement: SettlementState,
  definition: ColonizationPlanetDefinition, tuning: ColonizationSharedData,
  phaseId: string | null,
  context: ActiveProjectionContext = DEFAULT_PROJECTION_CONTEXT): SettlementRegionalOutput {
  const region = settlement.regionId === null ? undefined
    : definition.regions.find((item) => item.id === settlement.regionId);
  const projection = region ? findRegionProjection(region.projections, phaseId,
    context.activeVariant, context.activeChoiceIds) : undefined;
  const stage = getStageConfig(settlement.developmentStage, tuning.developmentStages);
  const multiplier = stage.regionalOutputMultiplier;
  const minerals = projection?.mineralsStars ?? 0;
  const fertility = projection?.fertilityStars ?? 0;
  const habitability = projection?.habitabilityStars
    ?? tuning.growth.engineeredSettlementHabitabilityStars;
  const modifiers = region?.economyModifiers;
  const regional = tuning.regionalEconomy;
  const fertilitySelfSufficiency = fertility * regional.selfSufficiencyPerFertilityStar
    * multiplier * (modifiers?.selfSufficiencyMultiplier ?? 1);
  const habitabilitySelfSufficiency = habitability * regional.selfSufficiencyPerHabitabilityStar
    * multiplier * (modifiers?.selfSufficiencyMultiplier ?? 1);
  const engineeredSelfSufficiency = (regional.engineeredSupportBySettlementType[settlement.type]
    + (modifiers?.engineeredSupport ?? 0)) * multiplier;
  return {
    settlementId: settlement.id,
    regionId: settlement.regionId,
    mineralPotential: minerals,
    fertilityPotential: fertility,
    habitability,
    unlockedMultiplier: multiplier,
    localIndustry: minerals * regional.industryPerMineralStar * multiplier
      * (modifiers?.industryMultiplier ?? 1),
    fertilitySelfSufficiency,
    habitabilitySelfSufficiency,
    engineeredSelfSufficiency,
    selfSufficiency: fertilitySelfSufficiency + habitabilitySelfSufficiency
      + engineeredSelfSufficiency,
  };
}

export function calculateIndustryDiscount(localIndustry: number,
  tuning: ColonizationSharedData): number {
  const economy = tuning.regionalEconomy;
  return clamp(localIndustry * economy.industryDiscountPerPoint,
    0, economy.maximumIndustryDiscount);
}

export function calculatePlanetOutput(state: PlanetColonizationState,
  definition: ColonizationPlanetDefinition, tuning: ColonizationSharedData,
  phaseId: string | null,
  context: ActiveProjectionContext = DEFAULT_PROJECTION_CONTEXT): PlanetColonizationOutput {
  const settlements = Object.values(state.settlements).map((settlement) =>
    calculateRegionalOutput(settlement, definition, tuning, phaseId, context));
  const localIndustry = settlements.reduce((total, output) => total + output.localIndustry, 0);
  return {
    localIndustry,
    selfSufficiency: clamp(settlements.reduce((total, output) =>
      total + output.selfSufficiency, 0), 0, 100),
    industryDiscountRate: calculateIndustryDiscount(localIndustry, tuning),
    settlements,
  };
}
