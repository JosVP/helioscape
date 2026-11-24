import type {
  ColonizationCommitment, ColonizationSharedData, DevelopmentStageConfig,
  RegionProjection, SettlementDevelopmentStage, SettlementState,
} from '@app/core/models';
import { clamp } from '@app/shared/utils/math.utils';

/** Habitability plus unlocked development determine usable growth potential. */
export function getGrowthEase(habitabilityStars: number, stage: DevelopmentStageConfig,
  tuning: ColonizationSharedData): number {
  const growth = tuning.growth;
  return clamp(growth.baseGrowthEase + habitabilityStars * growth.habitabilityEasePerStar
    + stage.growthEaseBonus, growth.minimumGrowthEase, growth.maximumGrowthEase);
}

/** Smooth density pressure. Always positive; never becomes a population cap. */
export function getDiminishingReturns(population: number, habitabilityStars: number,
  tuning: ColonizationSharedData): number {
  const growth = tuning.growth;
  const habitabilityScale = 1 + habitabilityStars * growth.habitabilityScaleReliefPerStar;
  const density = Math.max(0, population) / (growth.diminishingPopulationScale * habitabilityScale);
  return 1 / (1 + Math.pow(density, growth.diminishingExponent));
}

export function getAnnualGrowthRate(population: number, habitabilityStars: number,
  stage: DevelopmentStageConfig, tuning: ColonizationSharedData): number {
  return tuning.growth.baseAnnualGrowthRate * getGrowthEase(habitabilityStars, stage, tuning)
    * getDiminishingReturns(population, habitabilityStars, tuning);
}

export function getSettlementPopulationAtYear(settlement: SettlementState, targetYear: number,
  projection: RegionProjection | undefined, tuning: ColonizationSharedData): number {
  const elapsed = Math.max(0, targetYear - settlement.growthAnchorYear);
  const habitability = settlement.type === 'surface' ? (projection?.habitabilityStars ?? 0)
    : tuning.growth.engineeredSettlementHabitabilityStars;
  let population = settlement.growthAnchorPopulation;
  for (let year = 0; year < elapsed; year += 1) {
    const stage = getStageConfig(getDevelopmentStage(population,
      settlement.completedDevelopmentInvestments, tuning.developmentStages), tuning.developmentStages);
    population = Math.floor(population * (1 + getAnnualGrowthRate(population,
      habitability, stage, tuning)));
  }
  return population;
}

export function getDevelopmentStage(population: number, completedInvestments: number,
  stages: readonly DevelopmentStageConfig[]): SettlementDevelopmentStage {
  let result: SettlementDevelopmentStage = 'pioneer';
  for (const stage of stages) {
    if (population >= stage.minimumPopulation &&
        completedInvestments >= stage.minimumCompletedInvestments) result = stage.id;
  }
  return result;
}

export function getStageConfig(stageId: SettlementDevelopmentStage,
  stages: readonly DevelopmentStageConfig[]): DevelopmentStageConfig {
  return stages.find((stage) => stage.id === stageId) ?? stages[0];
}

export function getCommitmentProgress(commitment: ColonizationCommitment, year: number): number {
  const duration = commitment.completionYear - commitment.startedYear;
  if (duration <= 0) return year >= commitment.completionYear ? 1 : 0;
  return clamp((year - commitment.startedYear) / duration, 0, 1);
}
