import { describe, expect, it } from 'vitest';
import { rectangleGeometry } from '../../models/colonization-region-size.spec-fixtures';
import { ColonizationRegionSizeCatalog } from '../../services/data/colonization-region-size.catalog';
import { getCatalogRegionSize, integrationSizeTuning,
  makeRegionSizeSnapshot } from '../../testing/colonization-region-size-test-fixtures';

describe('E1 complete authored membership and unavailable authority', () => {
  it('missing expected Venus geometry withholds the whole affected group, not the other group', () => {
    const input = makeRegionSizeSnapshot('venus');
    const catalog = new ColonizationRegionSizeCatalog();
    const missingId = 'region-5';
    // A legitimate partial map still partitions its smaller declared coverage exactly.
    const partial = { ...input, map: { ...input.map,
      coverage: { type: 'geometry' as const, geometry: rectangleGeometry(0, 0, 19, 2) },
      regions: input.map.regions.filter(region => region.id !== missingId).map(region => ({ ...region,
        neighborRegionIds: region.neighborRegionIds.filter(id => id !== missingId) })),
      boundaries: input.map.boundaries.filter(boundary => boundary.regionId !== missingId) } };
    catalog.loadPrepared(partial, integrationSizeTuning);
    expect(catalog.getGroup('venus-surface-coastal')?.result.status).toBe('ready');
    expect(catalog.getGroup('venus-underwater')?.result)
      .toMatchObject({ status: 'unavailable', reason: 'missing-geometry' });
    [0, 1, 2].forEach(index => expect(getCatalogRegionSize(catalog, 'venus', `region-${index}`).read.status)
      .toBe('ready'));
    [3, 4, 5].forEach(index => {
      const result = getCatalogRegionSize(catalog, 'venus', `region-${index}`);
      expect(result.read).toMatchObject({ status: 'unavailable', reason: 'missing-geometry' });
      expect(result.read).not.toHaveProperty('medianSteradians');
      expect(result.read).not.toHaveProperty('multiplier');
    });
    // Removing only a boundary is malformed, not permission for a partial median.
    expect(() => catalog.loadPrepared({ ...input, map: { ...input.map,
      boundaries: input.map.boundaries.slice(0, 5) } }, integrationSizeTuning)).toThrow();
    expect(catalog.getSnapshot().roster.ordinaryRegionIds).toHaveLength(6);
    expect(catalog.getGroup('venus-underwater')?.result.status).toBe('unavailable');
  });

  it('explicit absent real authority replaces ready samples without fabricating size statistics', () => {
    const input = makeRegionSizeSnapshot('venus');
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(input, integrationSizeTuning);
    const sample = getCatalogRegionSize(catalog, 'venus', 'region-0');
    catalog.loadPrepared({ purpose: 'real-map-unavailable', mapId: input.mapId,
      planetId: input.planetId, roster: input.roster }, integrationSizeTuning);
    input.roster.groups.forEach(group => expect(catalog.getGroup(group.id))
      .toMatchObject({ purpose: 'real-map-unavailable', result: { status: 'unavailable', reason: 'absent-authority' } }));
    input.roster.ordinaryRegionIds.forEach(id => {
      const result = getCatalogRegionSize(catalog, 'venus', id);
      expect(result).toMatchObject({ purpose: 'real-map-unavailable',
        read: { status: 'unavailable', reason: 'absent-authority' } });
      expect(result.read).not.toHaveProperty('steradians');
      expect(result.read).not.toHaveProperty('category');
    });
    expect(catalog.getSnapshot()).not.toHaveProperty('map');
    expect(sample).toMatchObject({ purpose: 'sample', read: { status: 'ready' } });
  });

  it('cloud/POI/unassigned facts and changing categories do not enter authored group statistics', () => {
    const input = makeRegionSizeSnapshot('venus');
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(input, integrationSizeTuning);
    const expected = input.roster.ordinaryRegionIds.map(id => getCatalogRegionSize(catalog, 'venus', id));
    const references = { ...input.references,
      cloudSites: [{ id: 'cloud-site', planetId: 'venus' as const }],
      pointsOfInterest: ['research-outpost', 'terminator-project'].map(id => ({ id, planetId: 'venus' as const })) };
    catalog.loadPrepared({ ...input, references, map: { ...input.map,
      coverage: { type: 'geometry', geometry: rectangleGeometry(0, 0, 100, 2) },
      regions: input.map.regions.map(region => ({ ...region, category: 'deep_water',
        cloudSiteIds: ['cloud-site'], pointOfInterestIds: ['research-outpost', 'terminator-project'] })),
      unassigned: [{ id: 'excluded-land', foundable: false, reason: 'Synthetic unassigned coverage',
        geometry: rectangleGeometry(28, 0, 100, 2) }] } }, integrationSizeTuning);
    expect(input.roster.ordinaryRegionIds.map(id => getCatalogRegionSize(catalog, 'venus', id))).toEqual(expected);
    ['cloud-site', 'research-outpost', 'terminator-project', 'excluded-land'].forEach(id =>
      expect(catalog.getRegionSize('venus', id)).toBeUndefined());
    expect(catalog.getSnapshot().roster.ordinaryRegionIds).toHaveLength(6);
  });

  it.each(['venus-cloud', 'terminator', 'research-outpost', 'unassigned'])
    ('rejects unsupported %s normalization membership without publishing partial statistics', groupId => {
      const input = makeRegionSizeSnapshot('venus');
      const catalog = new ColonizationRegionSizeCatalog();
      const malformed = { ...input, roster: { ...input.roster,
        memberships: input.roster.memberships.map((member, index) => index === 0 ? { ...member, groupId } : member) } };
      expect(() => catalog.loadPrepared(malformed, integrationSizeTuning)).toThrow();
      expect(() => catalog.getSnapshot()).toThrow('Prepared region size not loaded');
      expect(() => catalog.getGroup('venus-surface-coastal')).toThrow('Prepared region size not loaded');
    });

  it('rejects foreign, duplicate and nonpartitioned rosters without any published stats', () => {
    const input = makeRegionSizeSnapshot();
    const rosters = [
      { ...input.roster, ordinaryRegionIds: [...input.roster.ordinaryRegionIds, 'region-0'] },
      { ...input.roster, memberships: input.roster.memberships.map(member => ({ ...member, mapId: 'foreign' })) },
      { ...input.roster, groups: input.roster.groups.map(group => ({ ...group, regionIds: ['region-0'] })) },
      { ...input.roster, ordinaryRegionIds: input.roster.ordinaryRegionIds.slice(0, 2) },
    ];
    rosters.forEach(roster => {
      const catalog = new ColonizationRegionSizeCatalog();
      expect(() => catalog.loadPrepared({ ...input, roster }, integrationSizeTuning)).toThrow();
      expect(() => catalog.getRegionSize('mars', 'region-0')).toThrow('Prepared region size not loaded');
    });
  });
});