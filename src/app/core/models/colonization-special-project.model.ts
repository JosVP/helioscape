import type { ResourceStore } from './mercury-state.model';

/** Explicit authored Mercury debit, not a conversion from colony tonnes or a new stream. */
export interface SpecialProjectFunding {
  readonly mercuryCost: Readonly<ResourceStore>;
  readonly durationYears: number;
}

/** D6 required data if supplied; presence is not an unlock or commissioning command. */
export interface TerminatorProjectDefinition {
  readonly routeId: string;
  readonly unlockConditionId: string;
  readonly basePopulationCapacity: number;
  readonly expansionPopulationCapacity: number;
  readonly maximumExpansionModules: number;
  readonly commissioning: SpecialProjectFunding;
  readonly expansion: SpecialProjectFunding;
}

/** D9 required data if supplied; no default population, price or discovery delay. */
export interface ResearchOutpostProjectDefinition {
  readonly siteId: string;
  readonly unlockConditionId: string;
  readonly population: number;
  readonly discoveryDelayYears: number;
  readonly commissioning: SpecialProjectFunding;
}