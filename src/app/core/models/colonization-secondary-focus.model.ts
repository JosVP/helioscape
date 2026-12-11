import type { OrdinarySettlementRecord, SettlementFocus } from './colonization-settlement.model';
import type { SettlementTierQuery } from './colonization-tier.model';
import type { RegionalOrCloudSettlementRecord } from './colonization-settlement.model';

/** Prepared preconditions only: true does not debit resources or authorize a runtime action. */
export interface SecondaryFocusActivationQuery extends SettlementTierQuery {
  readonly focus: SettlementFocus;
  readonly mineralsStars: number;
  readonly fundingConfirmed?: boolean;
}

/** Identical accounting for already-funded natural proposals and incoming settlers. */
export interface PopulationIncrementQuery {
  readonly settlement: RegionalOrCloudSettlementRecord;
  readonly increment: number;
  readonly fundingConfirmed?: boolean;
}

export type SecondaryFocusRejectionReason = 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision'
  | 'population_tuning' | 'economy_tuning' | 'zero_star_size_policy' | 'region_size' | 'cloud_development'
  | 'funding_required' | 'secondary_exists' | 'same_focus' | 'tier_required'
  | 'mining_unavailable' | 'underwater_single_focus';

export type SecondaryFocusEligibilityResult =
  | { readonly status: 'eligible' }
  | { readonly status: 'rejected'; readonly reason: SecondaryFocusRejectionReason };

export type SecondaryFocusMutationResult =
  | { readonly status: 'applied'; readonly settlement: OrdinarySettlementRecord }
  | { readonly status: 'rejected'; readonly reason: SecondaryFocusRejectionReason;
      /** Exact caller reference, even for an invalid record. Never mutated/frozen on rejection. */
      readonly settlement: unknown };

export interface SecondaryFocusPopulationRules {
  readonly targetDivisor: 2;
  readonly primaryShares: 2;
  readonly secondaryShares: 1;
  readonly splitDivisor: 3;
}

export interface SecondaryFocusPopulationView {
  readonly totalPopulation: number;
  readonly primaryPopulation: number;
  readonly primaryFocus: SettlementFocus;
  readonly secondaryFocus: SettlementFocus | null;
  readonly secondaryPopulation: number;
  readonly activationPrimaryPopulation: number | null;
  readonly activationTarget: number | null;
  readonly fillRemaining: number;
  readonly splitRemainder: 0 | 1 | 2;
  readonly rules: SecondaryFocusPopulationRules;
}

export type SecondaryFocusPopulationViewResult =
  | { readonly status: 'ready'; readonly view: SecondaryFocusPopulationView }
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'cloud_development' };