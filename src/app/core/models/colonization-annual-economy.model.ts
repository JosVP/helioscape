import type { ColonyResourceAmounts } from './colonization-economy.model';
import type { ColonizationImportConversionTuning } from './colonization-imports.model';
import type { ResourceStore } from './mercury-state.model';

export interface ColonizationAnnualPlanetInput {
  readonly planetId: 'mars' | 'venus';
  readonly annualProduction: ColonyResourceAmounts;
  readonly annualConsumption: ColonyResourceAmounts;
  readonly reserveStock: ColonyResourceAmounts;
}

interface ColonizationAnnualGrowthCandidateBase {
  readonly planetId: 'mars' | 'venus';
  readonly settlementId: string;
  readonly wholeResidents: number;
  readonly fractionalProgress: number;
}

export interface OrdinaryAnnualGrowthCandidate extends ColonizationAnnualGrowthCandidateBase {
  readonly kind: 'ordinary';
}

export interface CloudAnnualGrowthCandidate extends ColonizationAnnualGrowthCandidateBase {
  readonly kind: 'cloud';
  readonly hardCapacity: number;
  readonly incomingResidents: number;
}

export interface TerminatorAnnualGrowthCandidate extends ColonizationAnnualGrowthCandidateBase {
  readonly kind: 'terminator';
  readonly capacity: number;
  readonly incomingResidents: number;
}

export type ColonizationAnnualGrowthCandidate =
  | OrdinaryAnnualGrowthCandidate | CloudAnnualGrowthCandidate | TerminatorAnnualGrowthCandidate;

export interface ColonizationAnnualEconomyQuery {
  readonly paymentMultiplier?: number;
  readonly year: number;
  readonly planets: readonly ColonizationAnnualPlanetInput[];
  readonly availableResources: Readonly<ResourceStore>;
  readonly reserveCapacityConsumptionRatio: number;
  readonly conversions: ColonizationImportConversionTuning;
  readonly fusionDrivesUnlocked: boolean;
}

export interface ColonizationAnnualPlanetResult {
  readonly planetId: 'mars' | 'venus';
  readonly endingReserves: Readonly<ColonyResourceAmounts>;
  readonly requestedImports: Readonly<ColonyResourceAmounts>;
  readonly imported: Readonly<ColonyResourceAmounts>;
  readonly unmet: Readonly<ColonyResourceAmounts>;
  readonly payment: Readonly<ResourceStore>;
}

export interface ColonizationAnnualEconomyReady {
  readonly status: 'ready';
  readonly year: number;
  readonly planets: readonly ColonizationAnnualPlanetResult[];
  readonly payment: Readonly<ResourceStore>;
  readonly remainingResources: Readonly<ResourceStore>;
}

export type ColonizationAnnualEconomyResult = ColonizationAnnualEconomyReady
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision' };
