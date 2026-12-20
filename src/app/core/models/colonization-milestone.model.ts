import type { ColonyResource } from './colonization-economy.model';
import type { OrdinarySettlementEnvironment, SettlementTier } from './colonization-settlement.model';

export type CivilizationProfileId = 'mars' | 'venus_spun' | 'venus_unspun';
export type CivilizationEnvironment = OrdinarySettlementEnvironment | 'cloud' | 'terminator';

export interface ColonizationUnlockedCondition {
  readonly kind: 'colonization_unlocked';
}

export interface VenusProfileCondition {
  readonly kind: 'venus_profile';
  readonly state: 'spun' | 'unspun';
}

export interface ProductionCoverageCondition {
  readonly kind: 'production_coverage';
  readonly resource: ColonyResource;
  readonly minimumRatio: number;
}

export interface EnvironmentDiversityCondition {
  readonly kind: 'environment_diversity';
  readonly environments: readonly CivilizationEnvironment[];
  readonly minimumDistinct: number;
}

export interface OrdinaryDevelopmentCondition {
  readonly kind: 'ordinary_development';
  readonly environment: OrdinarySettlementEnvironment;
  readonly minimumTier: SettlementTier;
}

export interface NonCloudDevelopmentCondition {
  readonly kind: 'non_cloud_development';
  readonly environment: OrdinarySettlementEnvironment;
  readonly minimumTier: SettlementTier;
  readonly terminatorMinimumPopulation: number;
}

/** Authored conditions, not current eligibility flags. */
export type CivilizationCondition = ColonizationUnlockedCondition | ProductionCoverageCondition
  | EnvironmentDiversityCondition | OrdinaryDevelopmentCondition | NonCloudDevelopmentCondition | VenusProfileCondition;

export interface CivilizationProfileDefinition {
  readonly id: CivilizationProfileId;
  readonly planetId: 'mars' | 'venus';
  readonly populationTarget: number;
  readonly conditions: readonly CivilizationCondition[];
}

export interface MilestoneAchievement {
  readonly year: number;
  readonly profileId: CivilizationProfileId;
}

export type NullableMilestoneAchievement = MilestoneAchievement | null;

/** Historical facts; neither milestone implies the other. */
export interface ColonizationMilestoneHistory {
  readonly civilizationAchievement: NullableMilestoneAchievement;
  readonly terraformingCompletionAchievement: NullableMilestoneAchievement;
  readonly highlyDevelopedSettlementYears: Readonly<Record<string, number>>;
}