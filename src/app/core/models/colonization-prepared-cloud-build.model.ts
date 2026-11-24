import type { PreparedCloudSiteQuery } from './colonization-prepared-cloud-claim.model';
import type { CloudProjectSettlerTarget } from './colonization-settler.model';
import type { CloudSettlementRecord } from './colonization-settlement.model';

/** UNFUNDED preparation. Committed count is hypothetical, not proof of debit/transport. */
export interface PreparedCloudBuildProject {
  readonly target: CloudProjectSettlerTarget;
  readonly startedYear: number;
  readonly settlersCommitted: number;
  readonly requiredComponentIds: readonly string[];
}

/** Actual supplied arrival, not fabrication completion or estimated arrival. */
export interface PreparedCloudComponentArrival {
  readonly deliveryId: string;
  readonly projectId: string;
  readonly planetId: 'venus';
  readonly componentId: string;
  readonly launchedYear: number;
  readonly arrivalYear: number;
}

/** Durable full identity/provenance survives project retirement and later descent. */
export interface PreparedCloudCompletionFact {
  readonly project: PreparedCloudBuildProject;
  readonly completedYear: number;
}

export interface PreparedCloudCompletionBook {
  readonly projects: readonly PreparedCloudBuildProject[];
  readonly arrivals: readonly PreparedCloudComponentArrival[];
  readonly completions: readonly PreparedCloudCompletionFact[];
}

export interface PreparedCloudArrivalQuery extends Pick<PreparedCloudSiteQuery,
  'cloudSites' | 'focusDefinitions' | 'investmentPresets' | 'namePolicy'> {
  readonly state: PreparedCloudCompletionBook;
  readonly arrival: PreparedCloudComponentArrival;
  /** Caller extracts the three IDs from the existing Venus JSON catalog. No TS content copy. */
  readonly requiredComponentIds: readonly string[];
  readonly observedYear: number;
}

export type PreparedCloudArrivalResult =
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' }
  | { readonly status: 'approval_required'; readonly reason: 'cloud_sites' | 'focus_definitions'
      | 'investment_presets' | 'name_policy' }
  | { readonly status: 'proposed'; readonly funding: 'unfunded'; readonly changed: boolean;
      readonly state: PreparedCloudCompletionBook; readonly completionProposal: CloudSettlementRecord | null };