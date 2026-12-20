import type { PlanetEconomyQuery } from './colonization-economy-query.model';
import type { CivilizationCondition, CivilizationProfileId, MilestoneAchievement } from './colonization-milestone.model';

/** Supplied current facts only; never adapts prototype population or opaque output. */
export interface ColonizationMilestoneQuery {
  readonly economy: PlanetEconomyQuery;
  readonly isUnlocked: boolean;
  /** Actual physical spin qualification, not the opening decision/path name. */
  readonly venusSpin: 'spun' | 'unspun' | 'unresolved';
  readonly venusMirrorsOperational: boolean;
  readonly terminators: readonly MilestoneTerminatorFact[];
  readonly achievement: MilestoneAchievement | null;
}

export interface MilestoneTerminatorFact {
  readonly id: string;
  readonly population: number;
}

export type MilestoneConditionState = 'met' | 'unmet' | 'approval_required';
export interface MilestoneConditionStatus {
  readonly condition: CivilizationCondition | { readonly kind: 'population'; readonly minimum: number };
  readonly status: MilestoneConditionState;
  readonly current: number | boolean | string | null;
}

export interface ColonizationMilestoneRead {
  readonly status: 'evaluated';
  readonly profileId: CivilizationProfileId;
  readonly population: number;
  readonly populationTarget: number;
  readonly conditions: readonly MilestoneConditionStatus[];
  readonly isEligible: boolean;
  readonly achievement: MilestoneAchievement | null;
}

export type ColonizationMilestoneResult = ColonizationMilestoneRead
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' }
  | { readonly status: 'approval_required'; readonly reason: 'venus_spin' };