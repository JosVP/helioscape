import type { ColonizationCommitment, ColonizationRegionDefinition, RegionalOrCloudSettlementRecord } from '@app/core/models';
import type { ResearchOutpostRecord } from '@app/core/models/colonization-site.model';
import type { PreparedResearchOutpostPlanetData, PreparedResearchOutpostSite } from '@app/core/models/colonization-prepared-outpost.model';
import type { ColonizationPreparedDetail } from './colonization-preparation.model';
import { preparedDetailId } from './colonization-preparation-guard';

export interface ColonizationPanelOutpostRead {
  readonly record: ResearchOutpostRecord;
  readonly site: PreparedResearchOutpostSite;
  readonly purpose: 'poc';
  readonly notice: string;
}

/** Distinguish root-owned v6 records from external prepared facts and provisional project data. */
export type ColonizationPanelDetailRead = ColonizationPreparedDetail
  | { readonly kind: 'prototype-region'; readonly region: ColonizationRegionDefinition }
  | { readonly kind: 'live-settlement'; readonly settlement: RegionalOrCloudSettlementRecord }
  | { readonly kind: 'prototype-outpost'; readonly outpost: ColonizationPanelOutpostRead }
  | { readonly kind: 'prototype-project'; readonly commitment: ColonizationCommitment }
  | { readonly kind: 'unavailable'; readonly reason: string };

export interface ColonizationPanelDetailQuery {
  readonly selectedTargetId: string | null;
  readonly prepared: ColonizationPreparedDetail | null;
  readonly settlement: RegionalOrCloudSettlementRecord | null;
  readonly outpost?: ResearchOutpostRecord | null;
  readonly outpostCatalogs?: readonly PreparedResearchOutpostPlanetData[];
  readonly region: ColonizationRegionDefinition | null;
  readonly commitment: ColonizationCommitment | null;
}
export function getColonizationPanelDetailRead(query: ColonizationPanelDetailQuery): ColonizationPanelDetailRead {
  if (query.prepared) return preparedDetailId(query.prepared) === query.selectedTargetId ? query.prepared
    : { kind: 'unavailable', reason: 'Supplied detail does not match our selected target.' };
  if (query.commitment) return { kind: 'prototype-project', commitment: query.commitment };
  if (query.outpost) {
    const catalog = query.outpostCatalogs?.find(item => item.planetId === query.outpost?.planetId);
    const site = catalog?.sites.find(item => item.definition.id === query.outpost?.siteId);
    return catalog && site ? {
      kind: 'prototype-outpost',
      outpost: { record: query.outpost, site, purpose: catalog.purpose, notice: catalog.notice },
    } : { kind: 'unavailable', reason: 'We need the authored outpost location before showing this record.' };
  }
  if (query.settlement) return { kind: 'live-settlement', settlement: query.settlement };
  if (query.region) return { kind: 'prototype-region', region: query.region };
  return { kind: 'unavailable', reason: 'We inspect a region or supply authoritative v6 detail.' };
}