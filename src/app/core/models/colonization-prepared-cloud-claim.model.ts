import type { SettlerTargetAvailabilityQuery, SettlerTargetAvailabilityResult,
  PreparedCloudSettlerClaim } from './colonization-settler-target-query.model';
import type { CloudProjectSettlerTarget } from './colonization-settler.model';

/** Complete current Venus residents/claims/catalog facts. Null dependency gates, no defaults. */
export interface PreparedCloudSiteQuery extends Pick<SettlerTargetAvailabilityQuery,
  'settlements' | 'pendingOrdinaryProjects' | 'pendingCloudProjects' | 'cloudSites'
  | 'focusDefinitions' | 'investmentPresets' | 'namePolicy'> {
  readonly target: CloudProjectSettlerTarget;
}

export type CloudSiteAvailabilityResult = SettlerTargetAvailabilityResult
  | { readonly status: 'blocked'; readonly reason: 'duplicate_identity' | 'duplicate_name' };

/** Hypothetical UNFUNDED claim set only. Never paid admission, debit or live mutation. */
export type PreparedCloudSiteReservationResult = Exclude<CloudSiteAvailabilityResult, { readonly status: 'available' }>
  | { readonly status: 'proposed'; readonly funding: 'unfunded'; readonly changed: boolean;
      readonly pendingCloudProjects: readonly PreparedCloudSettlerClaim[] };