import type { ResourceStore } from '@app/core/models';
import type { RegionCharacteristicSnapshot } from '@app/core/models/colonization-characteristics.model';
import type { PlanetEconomyQuery } from '@app/core/models/colonization-economy-query.model';
import type { SettlementFocusDefinition } from '@app/core/models/colonization-focus.model';
import type { ColonizationMilestoneQuery } from '@app/core/models/colonization-milestone-query.model';
import type { ColonizationMilestoneHistory } from '@app/core/models/colonization-milestone.model';
import type { RegionRecommendation } from '@app/core/models/colonization-recommendation.model';
import type { CloudSettlementRecord, OrdinarySettlementRecord,
  OrdinarySettlementEnvironment } from '@app/core/models/colonization-settlement.model';
import type { PreparedRegionScaleFacts } from '@app/core/models/colonization-region-scale.model';
import type { SettlementProductionResult } from '@app/core/models/colonization-production.model';

export interface PreparedEligibility {
  readonly isEligible: boolean;
  readonly reason: string;
}
export interface PreparedForecast {
  readonly phaseLabel: string;
  readonly characteristics: RegionCharacteristicSnapshot;
  readonly biome: string;
  /** Authored illustration only; never inferred from a region name or eligibility. */
  readonly illustrationPath: string | null;
}
export interface PreparedLocationFacts {
  readonly id: string;
  readonly name: string;
  readonly current: RegionCharacteristicSnapshot;
  readonly forecast: PreparedForecast | null;
  readonly eligibility: PreparedEligibility;
}
export interface PreparedRegionLocationDetail extends PreparedLocationFacts {
  readonly kind: 'region';
  readonly environment: OrdinarySettlementEnvironment;
  readonly regionScale: PreparedRegionScaleFacts;
}
export interface PreparedSiteLocationDetail extends PreparedLocationFacts {
  readonly kind: 'site';
  readonly environment: 'cloud';
  readonly regionScale?: never;
}
export type PreparedLocationDetail = PreparedRegionLocationDetail | PreparedSiteLocationDetail;
export interface PreparedSettlementFacts {
  readonly kind: 'settlement';
  readonly locationName: string;
  readonly current: RegionCharacteristicSnapshot;
  readonly forecast: PreparedForecast | null;
  readonly production: SettlementProductionResult;
  readonly nextPopulationThreshold: number | null;
  readonly growthPercent: number | null;
  readonly secondaryRule: string | null;
}
export interface PreparedOrdinarySettlementDetail extends PreparedSettlementFacts {
  readonly settlement: OrdinarySettlementRecord;
  readonly regionScale: PreparedRegionScaleFacts;
}
export interface PreparedCloudSettlementDetail extends PreparedSettlementFacts {
  readonly settlement: CloudSettlementRecord;
  readonly regionScale?: never;
}
export type PreparedSettlementDetail = PreparedOrdinarySettlementDetail | PreparedCloudSettlementDetail;
export interface PreparedTerminatorDetail {
  readonly kind: 'terminator';
  readonly regionScale?: never;
  readonly id: string;
  readonly name: string;
  readonly population: number;
  readonly completedCapacity: number;
  readonly reservedBeds: number;
  readonly completedModules: number;
  readonly construction: string;
  readonly operation: string;
}
export interface PreparedOutpostDetail {
  readonly kind: 'outpost';
  readonly regionScale?: never;
  readonly id: string;
  readonly name: string;
  readonly staff: number;
  readonly researchStatus: string;
  readonly discoveryStatus: string;
  readonly importStatus: string;
}
export type ColonizationPreparedDetail = PreparedLocationDetail | PreparedSettlementDetail
  | PreparedTerminatorDetail | PreparedOutpostDetail;

export interface PreparedSuggestion {
  readonly metadata: RegionRecommendation;
  readonly name: string;
  readonly eligibility: PreparedEligibility;
}
export interface PreparedFoundingRead {
  readonly targetId: string;
  readonly environment: PreparedLocationDetail['environment'];
  readonly eligibility: PreparedEligibility;
  readonly localCost: string | null;
  readonly mercuryCost: Readonly<ResourceStore> | null;
  readonly launchProgress: number | null;
  readonly launchStatus: string | null;
}
/** Frozen caller-supplied facts; no adapter from prototype records, no command permission. */
export interface ColonizationPanelPreparation {
  readonly planetId: 'mars' | 'venus';
  readonly focuses: readonly SettlementFocusDefinition[];
  readonly detail: ColonizationPreparedDetail | null;
  readonly founding: PreparedFoundingRead | null;
  readonly economy: PlanetEconomyQuery | null;
  /** Actual funded accounting supplied separately from projected demand. */
  readonly importPayment: Readonly<ResourceStore> | null;
  readonly importStatus: string | null;
  readonly milestone: ColonizationMilestoneQuery | null;
  readonly history: ColonizationMilestoneHistory | null;
  readonly firstRegionContext: 'surface' | 'cloud' | null;
  /** Explicit author approval, not inferred from a sample map's presence. */
  readonly suggestionsApproved: boolean;
  readonly suggestions: readonly PreparedSuggestion[];
}