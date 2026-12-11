import { describe, expect, it } from 'vitest';
import { rectangleGeometry } from '../../models/colonization-region-size.spec-fixtures';
import { ColonizationRegionSizeCatalog } from './colonization-region-size.catalog';
import { sizeSnapshot, sizeTuning } from './colonization-region-size.catalog.spec-fixtures';

describe('prepared size snapshot rebuild boundaries', () => {
  it('legitimately rebuilds size, median and category when immutable geometry is replaced', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    const input = sizeSnapshot();
    catalog.loadPrepared(input, sizeTuning);
    const old = catalog.getRegionSize('mars', 'sample-a');
    const edges = [0, 1, 3, 6];
    const replacement = { ...input, map: { ...input.map,
      boundaries: input.map.boundaries.map((boundary, index) => ({ ...boundary,
        geometry: rectangleGeometry(edges[index], 0, edges[index + 1], 2),
        interiorAnchor: [(edges[index] + edges[index + 1]) / 2, 1] as const })) } };
    catalog.loadPrepared(replacement, sizeTuning);
    expect(old?.read).toMatchObject({ category: 'medium', multiplier: 1 });
    expect(catalog.getRegionSize('mars', 'sample-a')?.read)
      .toMatchObject({ category: 'small', multiplier: Math.sqrt(0.5) });
    expect(catalog.getRegionSize('mars', 'sample-b')?.read).toMatchObject({ category: 'medium', multiplier: 1 });
    expect(catalog.getRegionSize('mars', 'sample-c')?.read).toMatchObject({ category: 'large' });
    expect(catalog.getRegionSize('mars', 'sample-a')).not.toBe(old);
  });

  it('holds one bounded snapshot across repeated map and region identity replacements', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    let previousId = '';
    for (let index = 0; index < 20; index += 1) {
      const input = sizeSnapshot('mars', `sample-map-${index}`);
      const rename = (id: string): string => `${id}-${index}`;
      catalog.loadPrepared({ ...input,
        map: { ...input.map, regions: input.map.regions.map(region => ({ ...region,
          id: rename(region.id), neighborRegionIds: region.neighborRegionIds.map(rename) })),
        boundaries: input.map.boundaries.map(boundary => ({ ...boundary, regionId: rename(boundary.regionId) })) },
        roster: { ...input.roster, ordinaryRegionIds: input.roster.ordinaryRegionIds.map(rename),
          groups: input.roster.groups.map(group => ({ ...group, regionIds: group.regionIds.map(rename) })),
          memberships: input.roster.memberships.map(member => ({ ...member, regionId: rename(member.regionId) })) } }, sizeTuning);
      if (previousId) expect(catalog.getRegionSize('mars', previousId)).toBeUndefined();
      previousId = rename('sample-a');
      expect(catalog.getRegionSize('mars', previousId)?.read).toMatchObject({ mapId: input.mapId });
      expect(catalog.getSnapshot().roster.ordinaryRegionIds).toHaveLength(3);
    }
  });

  it('does not let one complete Venus group excuse missing expected members of another', () => {
    const input = sizeSnapshot('venus');
    const missing = { mapId: input.mapId, planetId: 'venus' as const,
      groupId: 'venus-underwater' as const, regionId: 'sample-missing-water' };
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared({ ...input, roster: { ...input.roster,
      ordinaryRegionIds: [...input.roster.ordinaryRegionIds, missing.regionId],
      memberships: [...input.roster.memberships, missing],
      groups: input.roster.groups.map(group => group.id === missing.groupId
        ? { ...group, regionIds: [...group.regionIds, missing.regionId] } : group) } }, sizeTuning);
    expect(catalog.getGroup('venus-surface-coastal')?.result.status).toBe('ready');
    expect(catalog.getGroup('venus-underwater')?.result).toMatchObject({ status: 'unavailable', reason: 'missing-geometry' });
    expect(catalog.getRegionSize('venus', 'sample-c')?.read).toMatchObject({ status: 'unavailable' });
  });

  it('reordered geography and metadata preserve results without category tie breaks by ID', () => {
    const input = sizeSnapshot();
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(input, sizeTuning);
    const old = ['sample-a', 'sample-b', 'sample-c'].map(id => catalog.getRegionSize('mars', id));
    catalog.loadPrepared({ ...input, map: { ...input.map,
      regions: [...input.map.regions].reverse(), boundaries: [...input.map.boundaries].reverse() },
      roster: { ...input.roster, ordinaryRegionIds: [...input.roster.ordinaryRegionIds].reverse(),
        memberships: [...input.roster.memberships].reverse(), groups: input.roster.groups.map(group =>
          ({ ...group, regionIds: [...group.regionIds].reverse() })) } }, sizeTuning);
    expect(['sample-a', 'sample-b', 'sample-c'].map(id => catalog.getRegionSize('mars', id))).toEqual(old);
  });
});