import type {
  ColonizationCommitment, ColonizationSharedData, DevelopmentStageConfig,
  RegionProjection, SettlementDevelopmentStage, SettlementState,
} from '@app/core/models';
import { clamp } from '@app/shared/utils/math.utils';

export function getSettlementPopulationAtYear(settlement: SettlementState, targetYear: number,
  projection: RegionProjection | undefined, tuning: ColonizationSharedData): number {
  const elapsed = Math.max(0, targetYear - settlement.growthAnchorYear);
  const livability = settlement.type === 'surface' ? (projection?.livabilityStars ?? 0) : 2;
  const annualRate = tuning.baseAnnualGrowthRate + livability * tuning.livabilityGrowthRatePerStar;
  const population = settlement.growthAnchorPopulation * Math.pow(1 + annualRate, elapsed);
  return Math.min(Number.MAX_SAFE_INTEGER, Math.floor(population + Number.EPSILON));
}

export function getDevelopmentStage(population: number,
  stages: readonly DevelopmentStageConfig[]): SettlementDevelopmentStage {
  let result: SettlementDevelopmentStage = 'pioneer';
  for (const stage of stages) {
    if (population >= stage.minimumPopulation) result = stage.id;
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
