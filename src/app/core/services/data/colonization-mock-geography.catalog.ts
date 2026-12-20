import type { MockGeographyMap } from '../../models/colonization-mock-geography.model';
import type { ColonizationPlanetId } from '../../models/colonization.model';
import type { RegionNormalizationGroupId, RegionNormalizationRoster, RegionSizePlanetId,
  RegionSizeTuning } from '../../models/colonization-region-size.model';
import type { PreparedRegionSizeRead } from '../../models/colonization-region-size-catalog.model';
import { ColonizationRegionSizeCatalog } from './colonization-region-size.catalog';
import { freezeColonizationContracts } from './colonization-contract-freeze';

/** Separate replaceable development geography; never used as production authorization. */
export class ColonizationMockGeographyCatalog {
  private maps: ReadonlyMap<ColonizationPlanetId, MockGeographyMap> | null = null;
  private sizes: ReadonlyMap<ColonizationPlanetId, ColonizationRegionSizeCatalog> | null = null;

  load(values: readonly MockGeographyMap[], tuning: RegionSizeTuning): void {
    if (values.length !== 2 || values.some(map => map.purpose !== 'mock'
      || map.planetId !== 'mars' && map.planetId !== 'venus')
      || new Set(values.map(map => map.planetId)).size !== 2) {
      throw new Error('DataService: expected one mock geography map per colonization planet');
    }
    const next = new Map<ColonizationPlanetId, MockGeographyMap>();
    const nextSizes = new Map<ColonizationPlanetId, ColonizationRegionSizeCatalog>();
    for (const map of values) {
      next.set(map.planetId, freezeColonizationContracts(map));
      const sizeCatalog = new ColonizationRegionSizeCatalog();
      sizeCatalog.loadPrepared({
        purpose: 'mock', mapId: map.id, planetId: map.planetId,
        regions: map.regions.map(({ id, geometry }) => ({ id, geometry })),
        roster: createRoster(map.id, map.planetId, map.regions),
      }, tuning);
      nextSizes.set(map.planetId, sizeCatalog);
    }
    this.maps = next;
    this.sizes = nextSizes;
  }

  getMap(planetId: ColonizationPlanetId): MockGeographyMap {
    const map = this.maps?.get(planetId);
    if (!map) throw new Error(`DataService: mock geography not loaded for "${planetId}"`);
    return map;
  }

  getRegionSize(planetId: ColonizationPlanetId, regionId: string): PreparedRegionSizeRead | undefined {
    const catalog = this.sizes?.get(planetId);
    if (!catalog) throw new Error(`DataService: mock geography not loaded for "${planetId}"`);
    return catalog.getRegionSize(planetId, regionId);
  }
}

function createRoster(mapId: string, planetId: RegionSizePlanetId,
  regions: MockGeographyMap['regions']): RegionNormalizationRoster {
  const groupRegions = new Map<RegionNormalizationGroupId, string[]>();
  for (const region of regions) {
    const memberIds = groupRegions.get(region.normalizationGroupId) ?? [];
    memberIds.push(region.id);
    groupRegions.set(region.normalizationGroupId, memberIds);
  }
  const groups = [...groupRegions].map(([id, regionIds]) => ({ id, mapId, planetId, regionIds }));
  const memberships = regions.map(region => ({
    mapId, planetId, regionId: region.id, groupId: region.normalizationGroupId,
  }));
  return { mapId, planetId, ordinaryRegionIds: regions.map(region => region.id), groups, memberships };
}
