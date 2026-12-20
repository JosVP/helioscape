import type { RegionSizeAreaMember, RegionSizeGroupResult } from '../../models/colonization-region-normalization.model';
import type { PreparedRegionSizeGroupRead, PreparedRegionSizeRead,
  PreparedRegionSizeSnapshot } from '../../models/colonization-region-size-catalog.model';
import { parsePreparedRegionSizeSnapshot } from '../../models/colonization-region-size-catalog.validation';
import type { RegionNormalizationGroup, RegionNormalizationGroupId,
  RegionSizeTuning, RegionSizeUnavailableReason } from '../../models/colonization-region-size.model';
import { isRegionSizeTuning } from '../../models/colonization-region-size.validation';
import { deriveRegionSizeGroup } from '../../systems/colonization/colonization-region-normalization';
import { getSphericalRegionArea } from '../../systems/colonization/colonization-spherical-area';
import { freezeColonizationContracts } from './colonization-contract-freeze';

interface RegionSizeCatalogCache {
  readonly snapshot: PreparedRegionSizeSnapshot;
  readonly tuning: RegionSizeTuning;
  readonly regions: ReadonlyMap<string, PreparedRegionSizeRead>;
  readonly groups: ReadonlyMap<RegionNormalizationGroupId, PreparedRegionSizeGroupRead>;
}

function regionKey(mapId: string, planetId: string, regionId: string): string {
  return JSON.stringify([mapId, planetId, regionId]);
}

function deriveGroup(snapshot: PreparedRegionSizeSnapshot, group: RegionNormalizationGroup,
  tuning: RegionSizeTuning, areas: ReadonlyMap<string, RegionSizeAreaMember>,
  failures: ReadonlyMap<string, RegionSizeUnavailableReason>): RegionSizeGroupResult {
  if (snapshot.purpose === 'real-map-unavailable') {
    return { status: 'unavailable', group, reason: 'absent-authority' };
  }
  // Whole expected roster, not the subset with loaded/eligible boundaries.
  for (const id of group.regionIds) {
    const reason = failures.get(id);
    if (reason) return { status: 'unavailable', group, reason };
    if (!areas.has(id)) return { status: 'unavailable', group, reason: 'missing-geometry' };
  }
  const members = group.regionIds.flatMap(id => {
    const member = areas.get(id);
    return member ? [member] : [];
  });
  return deriveRegionSizeGroup(group, members, tuning);
}

/** One bounded immutable map+tuning+roster snapshot; O(1) reads, no signals or tick sorts.
 * The separate mock-geography catalog may load explicit mock geometry here; this is not
 * active gameplay or production geography authority.
 * Every successful explicit load rebuilds the entire cache, even for the same IDs.
 */
export class ColonizationRegionSizeCatalog {
  private cache: RegionSizeCatalogCache | null = null;

  loadPrepared(value: unknown, tuning: unknown): void {
    const parsed = parsePreparedRegionSizeSnapshot(value);
    if (!isRegionSizeTuning(tuning)) throw new TypeError('Invalid region size tuning');
    // Detach before freezing; failed load cannot freeze/mutate supplied objects.
    const snapshot = freezeColonizationContracts(structuredClone(parsed));
    const copiedTuning = freezeColonizationContracts({ ...tuning });
    const areas = new Map<string, RegionSizeAreaMember>();
    const failures = new Map<string, RegionSizeUnavailableReason>();
    const memberships = new Map(snapshot.roster.memberships.map(member => [member.regionId, member]));
    if (snapshot.purpose === 'sample') {
      for (const boundary of snapshot.map.boundaries) {
        const member = memberships.get(boundary.regionId);
        if (!member) throw new TypeError('Boundary without ordinary membership');
        const result = getSphericalRegionArea(boundary.geometry);
        if (result.status === 'ready') areas.set(boundary.regionId, { ...member, steradians: result.steradians });
        else failures.set(boundary.regionId, result.reason);
      }
    } else if (snapshot.purpose === 'mock') {
      for (const region of snapshot.regions) {
        const member = memberships.get(region.id);
        if (!member) throw new TypeError('Mock geometry without ordinary membership');
        const result = getSphericalRegionArea(region.geometry);
        if (result.status === 'ready') areas.set(region.id, { ...member, steradians: result.steradians });
        else failures.set(region.id, result.reason);
      }
    }
    const regions = new Map<string, PreparedRegionSizeRead>();
    const groups = new Map<RegionNormalizationGroupId, PreparedRegionSizeGroupRead>();
    for (const group of snapshot.roster.groups) {
      const result = freezeColonizationContracts(deriveGroup(snapshot, group, copiedTuning, areas, failures));
      groups.set(group.id, Object.freeze({ purpose: snapshot.purpose, result }));
      if (result.status === 'ready') {
        for (const read of result.regions) {
          regions.set(regionKey(snapshot.mapId, read.planetId, read.regionId),
            Object.freeze({ purpose: snapshot.purpose, read }));
        }
      } else {
        for (const regionId of group.regionIds) {
          const read = Object.freeze({ status: 'unavailable' as const, mapId: snapshot.mapId,
            planetId: group.planetId, regionId, groupId: group.id, reason: result.reason });
          regions.set(regionKey(snapshot.mapId, group.planetId, regionId),
            Object.freeze({ purpose: snapshot.purpose, read }));
        }
      }
    }
    // Only publication point. No retained old maps, membership or tuning caches.
    this.cache = { snapshot, tuning: copiedTuning, regions, groups };
  }

  getSnapshot(): PreparedRegionSizeSnapshot { return this.loaded().snapshot; }
  getTuning(): RegionSizeTuning { return this.loaded().tuning; }

  getRegionSize(planetId: string, regionId: string): PreparedRegionSizeRead | undefined {
    const cache = this.loaded();
    return cache.regions.get(regionKey(cache.snapshot.mapId, planetId, regionId));
  }

  getGroup(groupId: RegionNormalizationGroupId): PreparedRegionSizeGroupRead | undefined {
    return this.loaded().groups.get(groupId);
  }

  private loaded(): RegionSizeCatalogCache {
    if (!this.cache) throw new Error('Prepared region size not loaded');
    return this.cache;
  }
}