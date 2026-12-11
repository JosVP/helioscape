import type { ColonyEconomyTuning } from './colonization-economy-tuning.model';
import type { ProductionPreparationFailure, SecondaryRegionalPotential } from './colonization-production.model';
import type { SettlementFocus } from './colonization-settlement.model';

/** Receives the shared ready tier's capacity, never a resident count or area rate multiplier. */
export interface RegionalRolePotentialQuery {
  readonly softCapacity: number;
  readonly focus: SettlementFocus;
  readonly matchingStars: number;
  readonly outputModifier?: number | null;
  readonly economyTuning?: ColonyEconomyTuning | null;
}

export interface RegionalRolePotentialReady extends SecondaryRegionalPotential {
  readonly status: 'ready';
}

export type RegionalRolePotentialResult = RegionalRolePotentialReady | ProductionPreparationFailure;