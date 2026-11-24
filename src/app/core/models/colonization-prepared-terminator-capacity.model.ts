import type { TerminatorCityRecord } from './colonization-site.model';
import type { TerminatorProjectDefinition } from './colonization-special-project.model';
import type { PreparedTerminatorExpansionClaim } from './colonization-prepared-terminator-claim.model';

export interface PreparedTerminatorCapacityQuery {
  /** Explicit null means missing approval; presence never proves D6 approval. */
  readonly definition: TerminatorProjectDefinition | null;
  readonly city: TerminatorCityRecord;
  readonly pendingExpansions: readonly PreparedTerminatorExpansionClaim[];
}

export type PreparedTerminatorFailure =
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' }
  | { readonly status: 'approval_required'; readonly reason: 'terminator_definition' };

/** Ready means structural hypothetical arithmetic, never admission/unlock/funding. */
export type PreparedTerminatorCountResult = PreparedTerminatorFailure
  | { readonly status: 'ready'; readonly value: number };