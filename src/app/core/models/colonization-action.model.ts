import type { SettlementDevelopmentStage } from './colonization.model';
import type { ColonizationPopulationCostQuote } from './colonization-population-cost.model';
import type { ResourceStore } from './mercury-state.model';

export type ColonizationActionBlockReason =
  | 'colonization_locked' | 'settlement_type_locked' | 'unknown_region' | 'region_occupied'
  | 'region_unreachable' | 'pending_network_root' | 'invalid_settlers'
  | 'invalid_investment_preset' | 'insufficient_settlers' | 'insufficient_mercury_resources'
  | 'duplicate_commitment' | 'unknown_settlement' | 'invalid_development_stage'
  | 'invalid_settlement_name' | 'duplicate_settlement_name' | 'threshold_not_reached'
  | 'settlers_require_transport'
  | 'funding_unavailable';

export interface ColonizationActionEvaluation {
  readonly isValid: boolean;
  readonly reason: ColonizationActionBlockReason | null;
  readonly reasonLabel: string | null;
  readonly mercuryCost: Readonly<ResourceStore>;
  readonly baseMercuryCost: Readonly<ResourceStore>;
  readonly durationYears: number;
  readonly isAdjacent: boolean;
  readonly populationCost?: ColonizationPopulationCostQuote | null;
}
