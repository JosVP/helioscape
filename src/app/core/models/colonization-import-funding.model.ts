import type { ColonyResourceAmounts } from './colonization-economy.model';
import type { ColonizationImportConversionTuning } from './colonization-imports.model';
import type { ResourceStore } from './mercury-state.model';

export interface ColonizationRoutineImportBill {
  readonly planetId: 'mars' | 'venus';
  readonly requestedTonnes: ColonyResourceAmounts;
}

export interface ColonizationRoutineImportFundingQuery {
  readonly paymentMultiplier?: number;
  readonly year: number;
  readonly bills: readonly ColonizationRoutineImportBill[];
  readonly availableResources: Readonly<ResourceStore>;
  readonly fusionDrivesUnlocked: boolean;
  readonly conversions: ColonizationImportConversionTuning;
}

export interface ColonizationRoutineImportInvoiceResult {
  readonly planetId: 'mars' | 'venus';
  readonly requestedTonnes: ColonyResourceAmounts;
  readonly importedTonnes: ColonyResourceAmounts;
  readonly unmetTonnes: ColonyResourceAmounts;
  readonly payment: Readonly<ResourceStore>;
}

export interface ColonizationRoutineImportFundingReady {
  readonly status: 'ready';
  readonly invoices: readonly ColonizationRoutineImportInvoiceResult[];
  readonly payment: Readonly<ResourceStore>;
  readonly remainingResources: Readonly<ResourceStore>;
}

export type ColonizationRoutineImportFundingResult =
  | ColonizationRoutineImportFundingReady
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision' };
