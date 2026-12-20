import type { ColonyResourceAmounts } from './colonization-economy.model';
import type { ResourceStore } from './mercury-state.model';
import type { SettlementTier } from './colonization-settlement.model';
import type { ColonizationImportConversionTuning } from './colonization-imports.model';

export type ColonizationResidentCohortSource =
  | 'founding'
  | 'settler_arrival'
  | 'population_investment'
  | 'natural_birth';

export interface ColonizationFoundingSupportTuning {
  readonly firstYearTonnesPerResident: ColonyResourceAmounts;
  readonly tierCostMultipliers: Readonly<Record<SettlementTier, number>>;
}

export interface FirstYearSupportCostQuery {
  readonly residentCount: number;
  readonly settlementTier: SettlementTier;
  readonly supportTuning: ColonizationFoundingSupportTuning;
  readonly importConversions: ColonizationImportConversionTuning;
  readonly fusionDrivesUnlocked: boolean;
}

export interface FirstYearSupportCostReady {
  readonly status: 'ready';
  readonly firstYearTonnes: Readonly<ColonyResourceAmounts>;
  readonly mercuryCost: Readonly<ResourceStore>;
}

export interface FirstYearSupportCostRejected {
  readonly status: 'rejected';
  readonly reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision';
}

export type FirstYearSupportCostResult =
  | FirstYearSupportCostReady
  | FirstYearSupportCostRejected;

export interface FirstYearSupportOffsetQuery {
  readonly source: ColonizationResidentCohortSource;
  readonly residentCount: number;
  readonly arrivalYear: number;
  readonly annualSettlementYear: number;
}

export interface FirstYearSupportOffsetReady {
  readonly status: 'ready';
  readonly supportedResidents: number;
}

export interface FirstYearSupportOffsetRejected {
  readonly status: 'rejected';
  readonly reason: 'invalid_input';
}

export type FirstYearSupportOffsetResult =
  | FirstYearSupportOffsetReady
  | FirstYearSupportOffsetRejected;
