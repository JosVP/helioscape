import type { ColonizationCommitment, ColonizationRegionDefinition, SettlementState } from '@app/core/models';
import type { ColonizationPreparedDetail } from './colonization-preparation.model';
import { preparedDetailId } from './colonization-preparation-guard';

/** Explicitly distinguish actual prototype records from supplied v6 facts. No identity conversion. */
export type ColonizationPanelDetailRead = ColonizationPreparedDetail
  | { readonly kind: 'prototype-region'; readonly region: ColonizationRegionDefinition }
  | { readonly kind: 'prototype-settlement'; readonly settlement: SettlementState }
  | { readonly kind: 'prototype-project'; readonly commitment: ColonizationCommitment }
  | { readonly kind: 'unavailable'; readonly reason: string };

export interface ColonizationPanelDetailQuery {
  readonly selectedTargetId: string | null;
  readonly prepared: ColonizationPreparedDetail | null;
  readonly settlement: SettlementState | null;
  readonly region: ColonizationRegionDefinition | null;
  readonly commitment: ColonizationCommitment | null;
}
export function getColonizationPanelDetailRead(query: ColonizationPanelDetailQuery): ColonizationPanelDetailRead {
  if (query.prepared) return preparedDetailId(query.prepared) === query.selectedTargetId ? query.prepared
    : { kind: 'unavailable', reason: 'Supplied detail does not match our selected target.' };
  if (query.commitment) return { kind: 'prototype-project', commitment: query.commitment };
  if (query.settlement) return { kind: 'prototype-settlement', settlement: query.settlement };
  if (query.region) return { kind: 'prototype-region', region: query.region };
  return { kind: 'unavailable', reason: 'We inspect a region or supply authoritative v6 detail.' };
}