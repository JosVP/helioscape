import type { SettlementIdentityPopulation } from './colonization-settlement.model';
import type { TerminatorCityRecord } from './colonization-site.model';
import type { TerminatorProjectDefinition } from './colonization-special-project.model';
import type { PreparedProjectReference } from './colonization-prepared-project-reference.model';
import type { PreparedTerminatorClaim } from './colonization-prepared-terminator-claim.model';
import type { PreparedTerminatorFailure } from './colonization-prepared-terminator-capacity.model';

export interface PreparedTerminatorReservationQuery {
  readonly definition: TerminatorProjectDefinition | null;
  readonly city: TerminatorCityRecord | null;
  /** Complete pending/retired project facts, not a filtered lookup subset. */
  readonly references: readonly PreparedProjectReference[];
  /** Explicit current resident identity projections, excluding the separately supplied city. */
  readonly identities: readonly SettlementIdentityPopulation[];
  readonly claim: PreparedTerminatorClaim;
}

export type PreparedTerminatorReservationResult = PreparedTerminatorFailure
  | { readonly status: 'blocked'; readonly reason: 'duplicate_project' | 'unique_city'
      | 'duplicate_identity' | 'duplicate_name' | 'owner_mismatch' | 'module_limit' }
  | { readonly status: 'proposed'; readonly funding: 'unfunded'; readonly changed: boolean;
      readonly references: readonly PreparedProjectReference[] };