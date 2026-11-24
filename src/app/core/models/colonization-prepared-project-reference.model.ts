import type { CloudProjectSettlerTarget } from './colonization-settler.model';
import type { PreparedTerminatorCommissionClaim, PreparedTerminatorExpansionClaim } from './colonization-prepared-terminator-claim.model';

/** Complete supplied pending AND retired roster. Retirement never frees a project ID. */
export type PreparedProjectReference =
  | { readonly kind: 'cloud_construction'; readonly phase: 'pending' | 'retired'; readonly target: CloudProjectSettlerTarget }
  | { readonly kind: 'terminator_commission'; readonly phase: 'pending' | 'retired'; readonly claim: PreparedTerminatorCommissionClaim }
  | { readonly kind: 'terminator_expansion'; readonly phase: 'pending' | 'retired'; readonly claim: PreparedTerminatorExpansionClaim };

export interface PreparedProjectLookupQuery {
  readonly projectId: string;
  readonly references: readonly PreparedProjectReference[];
}

export type PreparedProjectLookupResult =
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' }
  | { readonly status: 'unknown' }
  | { readonly status: 'resolved'; readonly kind: PreparedProjectReference['kind'];
      readonly reference: PreparedProjectReference };