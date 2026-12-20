import type { ColonyResourceAmounts } from './colonization-economy.model';
import type { ColonizationFoundingSupportTuning } from './colonization-support.model';
import type { ColonizationImportConversionTuning } from './colonization-imports.model';
import type { SettlementTier } from './colonization-settlement.model';
import type { ResourceStore } from './mercury-state.model';
import type { SecondaryFocusRejectionReason } from './colonization-secondary-focus.model';

export type ColonizationPopulationCostKind = 'population_investment' | 'secondary_activation';

export interface ColonizationPopulationCostQuery {
  readonly kind: ColonizationPopulationCostKind;
  readonly residentCount: number;
  readonly settlementTier: SettlementTier;
  readonly localReserves: Readonly<ColonyResourceAmounts>;
  readonly supportTuning: ColonizationFoundingSupportTuning;
  readonly importConversions: ColonizationImportConversionTuning;
  readonly fusionDrivesUnlocked: boolean;
}

export interface ColonizationPopulationCostQuote {
  readonly status: 'ready';
  readonly totalTonnes: Readonly<ColonyResourceAmounts>;
  readonly localTonnes: Readonly<ColonyResourceAmounts>;
  readonly importTonnes: Readonly<ColonyResourceAmounts>;
  readonly mercuryCost: Readonly<ResourceStore>;
}

export type ColonizationPopulationCostResult = ColonizationPopulationCostQuote
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision' };

export type SecondaryFocusCommandEvaluation =
  | { readonly status: 'ready'; readonly quote: ColonizationPopulationCostQuote }
  | { readonly status: 'rejected';
      readonly reason: SecondaryFocusRejectionReason | 'unknown_settlement'
        | 'funding_unavailable' | 'insufficient_mercury_resources' | 'colonization_locked';
      readonly quote: ColonizationPopulationCostQuote | null };
