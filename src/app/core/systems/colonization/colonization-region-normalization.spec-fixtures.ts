import { expect } from 'vitest';
import type { ReadyRegionSizeGroup, RegionSizeAreaMember } from '../../models/colonization-region-normalization.model';
import type { RegionNormalizationGroup, RegionNormalizationGroupId,
  RegionSizeTuning } from '../../models/colonization-region-size.model';
import { deriveRegionSizeGroup } from './colonization-region-normalization';

/** Synthetic supplied tuning, not live gameplay content. */
export const normalizationTuning: RegionSizeTuning = {
  relationship: 'square-root', minimumMultiplier: 0.7, maximumMultiplier: 1.5,
};

export function normalizationGroup(count: number,
  id: RegionNormalizationGroupId = 'mars-surface-coastal', mapId = 'synthetic-map'): RegionNormalizationGroup {
  return { id, mapId, planetId: id === 'mars-surface-coastal' ? 'mars' : 'venus',
    regionIds: Array.from({ length: count }, (_, index) => `region-${index}`) };
}

export function areaMembers(group: RegionNormalizationGroup,
  areas: readonly number[]): RegionSizeAreaMember[] {
  return areas.map((steradians, index) => ({ mapId: group.mapId, planetId: group.planetId,
    groupId: group.id, regionId: group.regionIds[index], steradians }));
}

export function readyGroup(areas: readonly number[], tuning: RegionSizeTuning = normalizationTuning,
  id: RegionNormalizationGroupId = 'mars-surface-coastal'): ReadyRegionSizeGroup {
  const group = normalizationGroup(areas.length, id);
  return expectReady(group, areaMembers(group, areas), tuning);
}

export function expectReady(group: unknown, members: unknown,
  tuning: unknown = normalizationTuning): ReadyRegionSizeGroup {
  const result = deriveRegionSizeGroup(group, members, tuning);
  expect(result.status).toBe('ready');
  if (result.status !== 'ready') throw new Error(result.reason);
  return result;
}