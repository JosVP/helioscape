import type { ColonyResourceAmounts } from './colonization-economy.model';
import type { ResourceStore } from './mercury-state.model';

/** Approved routine-import prices. Ratios and surcharge fractions are authored in economy.json. */
export interface ColonizationImportConversionTuning {
  readonly foodTonnesPerCommonOre: number;
  readonly mineralsTonnesPerCommonOre: number;
  readonly componentsTonnesPerCommonOre: number;
  readonly foodPolarVolatilesFractionBeforeFusionDrives: number;
  readonly foodPolarVolatilesFractionAfterFusionDrives: number;
}

/** Inputs are uncovered tonne deficits after local production and reserves are applied. */
export interface ColonizationImportCostQuery {
  readonly deficitsTonnes: ColonyResourceAmounts;
  readonly fusionDrivesUnlocked: boolean;
  readonly conversions: ColonizationImportConversionTuning;
}

export interface ColonizationImportCostReady {
  readonly status: 'ready';
  readonly cost: Readonly<ResourceStore>;
}

export type ColonizationImportCostResult =
  | ColonizationImportCostReady
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision' };
