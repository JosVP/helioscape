import type { ColonyEconomyTuning } from './colonization-economy-tuning.model';
import type { ColonyPopulationTuning } from './colonization-population-tuning.model';
import type { RegionalOrCloudSettlementRecord, SettlementTier } from './colonization-settlement.model';

/** Explicit ordinary-only numeric kernel; never pass special-site population here. */
export interface OrdinaryTierQuery {
  readonly population: number;
  readonly habitabilityStars: number;
  readonly populationTuning?: ColonyPopulationTuning | null;
  readonly economyTuning?: ColonyEconomyTuning | null;
}

export interface SettlementTierQuery {
  readonly settlement: RegionalOrCloudSettlementRecord;
  readonly habitabilityStars: number;
  readonly populationTuning?: ColonyPopulationTuning | null;
  readonly economyTuning?: ColonyEconomyTuning | null;
}

export type PopulationPreparationGate =
  | { readonly status: 'approval_required'; readonly reason: 'population_tuning'
      | 'economy_tuning' | 'zero_habitability' | 'cloud_development'
      | 'natural_growth_tuning' | 'role_modifier' }
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'arithmetic_overflow' };

export interface OrdinaryTierReady {
  readonly status: 'ready';
  readonly tier: SettlementTier;
  readonly softCapacity: number;
  readonly outputModifier: number;
  // Tier alone grants no secondary action, landing treatment or culture event.
}

export type SettlementTierResult = OrdinaryTierReady | PopulationPreparationGate;