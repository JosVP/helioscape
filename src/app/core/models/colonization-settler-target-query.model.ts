import type { ColonizationIdentityTuning } from './colonization-history.model';
import type { InvestmentPreset } from './colonization-config.model';
import type { SettlementFocusDefinition } from './colonization-focus.model';
import type { PreparedRegionReachState, RegionEnvironmentEligibility,
  RegionReachGraph } from './colonization-reach.model';
import type { OrdinarySettlementEnvironment,
  RegionalOrCloudSettlementRecord } from './colonization-settlement.model';
import type { CloudSiteDefinition } from './colonization-site.model';
import type { CloudProjectSettlerTarget, OrdinaryFoundingSettlerTarget,
  PreparedSettlerTarget } from './colonization-settler.model';

/** Full UNFUNDED project payload plus explicit ownership of an actual prepared claim. */
export interface PreparedOrdinarySettlerClaim {
  readonly target: OrdinaryFoundingSettlerTarget;
  readonly reservationId: string;
}

/** Cloud sites use separate project ownership, never ordinary-region reservation release. */
export interface PreparedCloudSettlerClaim {
  readonly target: CloudProjectSettlerTarget;
}

export interface SettlerOrdinaryReachFacts {
  readonly graph: RegionReachGraph;
  readonly state: PreparedRegionReachState;
}

/** Explicit CURRENT environmental permission. Neither stars nor forecasts authorize it. */
export interface SettlerEnvironmentPermission {
  readonly planetId: 'mars' | 'venus';
  readonly regionId: string;
  readonly environment: OrdinarySettlementEnvironment;
  readonly eligibility: RegionEnvironmentEligibility;
}

/** All keys required. Null means unavailable dependency; malformed supplied facts reject
 * before any missing-dependency gate, including facts unrelated to this target branch.
 * Arrays describe the complete current world, not filtered selections. No live claim release.
 */
export interface SettlerTargetAvailabilityQuery {
  readonly target: PreparedSettlerTarget;
  readonly settlements: readonly RegionalOrCloudSettlementRecord[];
  readonly pendingOrdinaryProjects: readonly PreparedOrdinarySettlerClaim[];
  readonly pendingCloudProjects: readonly PreparedCloudSettlerClaim[];
  readonly ordinaryReach: SettlerOrdinaryReachFacts | null;
  readonly ordinaryEnvironmentPermission: SettlerEnvironmentPermission | null;
  readonly focusDefinitions: readonly SettlementFocusDefinition[] | null;
  readonly cloudSites: readonly CloudSiteDefinition[] | null;
  readonly investmentPresets: readonly InvestmentPreset[] | null;
  readonly namePolicy: ColonizationIdentityTuning | null;
}

export type SettlerTargetBlockReason = 'unknown_settlement' | 'pending_claim_missing'
  | 'pending_claim_mismatch' | 'unknown_site' | 'focus_not_permitted' | 'unknown_investment_preset'
  | 'invalid_name' | 'unknown_target' | 'occupied' | 'reserved' | 'pending_network_root'
  | 'unreachable' | 'environment_ineligible';

export type SettlerTargetApprovalReason = 'reach_facts' | 'environment_permission'
  | 'focus_definitions' | 'cloud_sites' | 'investment_presets' | 'name_policy';

/** Availability is not dispatch authorization. D2/funding remain required for EVERY result. */
export type SettlerTargetAvailabilityResult =
  | { readonly status: 'available' }
  | { readonly status: 'blocked'; readonly reason: SettlerTargetBlockReason }
  | { readonly status: 'approval_required'; readonly reason: SettlerTargetApprovalReason }
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' };