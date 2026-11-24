import type { ColonyResourceAmounts } from './colonization-economy.model';
import type { ColonyEconomyTuning } from './colonization-economy-tuning.model';
import type { RegionalOrCloudSettlementRecord } from './colonization-settlement.model';
import type { ResearchOutpostRecord } from './colonization-site.model';

export interface PopulationConsumptionQuery {
  readonly population: number;
  readonly economyTuning?: ColonyEconomyTuning | null;
}

export interface SettlementConsumptionQuery {
  readonly settlement: RegionalOrCloudSettlementRecord;
  readonly economyTuning?: ColonyEconomyTuning | null;
}

/** Explicit rates in tonnes/resident/year; no inferred ordinary or authored outpost defaults. */
export interface OutpostImportRates {
  readonly food: number;
  readonly components: number;
}

export interface OutpostConsumptionQuery {
  readonly outpost: ResearchOutpostRecord;
  readonly importRates?: OutpostImportRates | null;
}

export type ConsumptionPreparationFailure =
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision' }
  | { readonly status: 'approval_required'; readonly reason: 'economy_tuning' | 'outpost_import_tuning' };

export interface PopulationConsumptionReady {
  readonly status: 'ready';
  readonly annualConsumption: ColonyResourceAmounts;
}

/** Intentionally separate from ordinary pool consumption; imports never become local production. */
export interface OutpostConsumptionReady {
  readonly status: 'ready';
  readonly annualImports: ColonyResourceAmounts;
}

export type PopulationConsumptionResult = PopulationConsumptionReady | ConsumptionPreparationFailure;
export type OutpostConsumptionResult = OutpostConsumptionReady | ConsumptionPreparationFailure;