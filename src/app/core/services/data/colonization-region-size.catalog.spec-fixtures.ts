import { geographyFixture, geographyReferences } from '../../models/colonization-geography-test-fixtures';
import { parseSampleGeographyMap } from '../../models/colonization-geography.validation';
import type { SampleRegionSizeSnapshot } from '../../models/colonization-region-size-catalog.model';
import type { RegionNormalizationGroupId, RegionNormalizationRoster,
  RegionSizePlanetId, RegionSizeTuning } from '../../models/colonization-region-size.model';

export const sizeTuning: RegionSizeTuning = {
  relationship: 'square-root', minimumMultiplier: 0.7, maximumMultiplier: 1.5,
};

/** All membership authored explicitly here, never in production property rosters.
 * Mars sample-c's water category exercises independence from changing traits;
 * this synthetic cross-category sample is not an approved Mars geography case.
 */
export function sizeSnapshot(planetId: RegionSizePlanetId = 'mars', mapId = 'sample-chain'): SampleRegionSizeSnapshot {
  const parsed = parseSampleGeographyMap(geographyFixture(), geographyReferences()).map;
  const { recommendations: _recommendations, ...base } = parsed;
  const groups: RegionNormalizationGroupId[] = planetId === 'mars'
    ? ['mars-surface-coastal'] : ['venus-surface-coastal', 'venus-underwater'];
  const ids = parsed.regions.map(region => region.id);
  const memberships = ids.map((regionId, index) => ({ mapId, planetId, regionId,
    groupId: groups[planetId === 'venus' && index === 2 ? 1 : 0] }));
  const roster: RegionNormalizationRoster = { mapId, planetId, ordinaryRegionIds: ids,
    memberships, groups: groups.map(id => ({ id, mapId, planetId,
      regionIds: memberships.filter(member => member.groupId === id).map(member => member.regionId) })) };
  return { purpose: 'sample', mapId, planetId, roster, references: { planetIds: [planetId] },
    map: { ...base, id: mapId, planetId, regions: base.regions.map(region => ({ ...region, planetId })) } };
}

export function expectedMissingSnapshot(): SampleRegionSizeSnapshot {
  const snapshot = sizeSnapshot();
  const regionId = 'sample-missing';
  return { ...snapshot, roster: { ...snapshot.roster,
    ordinaryRegionIds: [...snapshot.roster.ordinaryRegionIds, regionId],
    memberships: [...snapshot.roster.memberships, { mapId: snapshot.mapId, planetId: snapshot.planetId,
      groupId: 'mars-surface-coastal', regionId }],
    groups: snapshot.roster.groups.map(group => ({ ...group, regionIds: [...group.regionIds, regionId] })) } };
}

export function assertDeepFrozen(value: unknown): void {
  if (typeof value !== 'object' || value === null) return;
  if (!Object.isFrozen(value)) throw new Error('Mutable catalog descendant');
  Object.values(value).forEach(assertDeepFrozen);
}