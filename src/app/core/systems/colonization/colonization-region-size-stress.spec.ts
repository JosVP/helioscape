import { describe, expect, it } from 'vitest';
import { sphericalBandArea } from '../../models/colonization-region-size.spec-fixtures';
import { ColonizationRegionSizeCatalog } from '../../services/data/colonization-region-size.catalog';
import { getCatalogRegionSize, integrationSizeTuning,
  makeRegionSizeSnapshot } from '../../testing/colonization-region-size-test-fixtures';

describe('E1 analytical geometry to catalog normalization', () => {
  it('derives raw areas, median, interpolated terciles and square-root clamps from A through B', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(makeRegionSizeSnapshot(), integrationSizeTuning);
    const unit = sphericalBandArea(0, 0, 1, 2);
    const group = catalog.getGroup('mars-surface-coastal')?.result;
    expect(group?.status).toBe('ready');
    if (group?.status !== 'ready') throw new Error('Expected complete group');
    expect(group.medianSteradians).toBeCloseTo(4 * unit, 14);
    expect(group.lowerCutSteradians).toBeCloseTo(3 * unit, 14);
    expect(group.upperCutSteradians).toBeCloseTo((4 + 5 / 3) * unit, 14);
    [1, 4, 9].forEach((width, index) => {
      const result = getCatalogRegionSize(catalog, 'mars', `region-${index}`);
      expect(result.purpose).toBe('sample');
      expect(result.read).toMatchObject({ status: 'ready', category: ['small', 'medium', 'large'][index] });
      if (result.read.status !== 'ready') throw new Error('Expected analytical size');
      expect(result.read.steradians).toBeCloseTo(width * unit, 14);
      expect(result.read.multiplier).toBeCloseTo(Math.min(integrationSizeTuning.maximumMultiplier,
        Math.max(integrationSizeTuning.minimumMultiplier, Math.sqrt(width / 4))), 14);
    });
  });

  it('normalizes equal ratios at different latitudes/worlds without any radius input', () => {
    const low = new ColonizationRegionSizeCatalog(), high = new ColonizationRegionSizeCatalog();
    low.loadPrepared(makeRegionSizeSnapshot('mars', 'equator', [1, 4, 9], -5, 5), integrationSizeTuning);
    high.loadPrepared(makeRegionSizeSnapshot('venus', 'latitude', [1, 4, 9], 55, 65), integrationSizeTuning);
    for (let index = 0; index < 3; index += 1) {
      const a = getCatalogRegionSize(low, 'mars', `region-${index}`).read;
      const b = getCatalogRegionSize(high, 'venus', `region-${index}`).read;
      if (a.status !== 'ready' || b.status !== 'ready') throw new Error('Expected complete groups');
      expect(b.multiplier).toBeCloseTo(a.multiplier, 14);
      expect(b.category).toBe(a.category);
      // Same flat angular rectangles: high latitude gives half the spherical area.
      expect(b.steradians / a.steradians).toBeCloseTo(Math.cos(Math.PI / 3), 14);
      expect(b.steradians).toBeCloseTo(sphericalBandArea(0, 55, [1, 4, 9][index], 65), 14);
    }
  });

  it('keeps Venus groups independent even when their area ranges differ', () => {
    const input = makeRegionSizeSnapshot('venus', 'independent', [1, 4, 9]);
    // Rebuild valid shared-edge cells: surface widths 1/4/9, underwater widths 2/2/2.
    const alternate = makeRegionSizeSnapshot('venus', 'independent', [1, 4, 9, 2, 2, 2]);
    const ids = input.roster.ordinaryRegionIds;
    const map = { ...alternate.map, regions: input.map.regions,
      boundaries: alternate.map.boundaries.slice(0, 6),
      coverage: { type: 'bounds' as const, bounds: { west: 0, east: 20, south: 0, north: 2 } } };
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared({ ...input, map }, integrationSizeTuning);
    const unit = sphericalBandArea(0, 0, 1, 2);
    const surface = catalog.getGroup('venus-surface-coastal')?.result;
    if (surface?.status !== 'ready') throw new Error('Expected independent surface group');
    expect(surface.medianSteradians).toBeCloseTo(4 * unit, 14);
    expect(surface.regions.map(read => read.category)).toEqual(['small', 'medium', 'large']);
    expect(catalog.getGroup('venus-underwater')?.result).toMatchObject({ status: 'ready' });
    ids.slice(3).forEach(id => {
      const read = getCatalogRegionSize(catalog, 'venus', id).read;
      expect(read).toMatchObject({ status: 'ready', category: 'medium', multiplier: 1 });
      if (read.status !== 'ready') throw new Error('Expected underwater group');
      expect(read.medianSteradians).toBeCloseTo(2 * unit, 14);
    });
  });

  it.each([
    { widths: [4], categories: ['medium'], median: 4 },
    { widths: [1, 9], categories: ['small', 'large'], median: 5 },
    { widths: [4, 4], categories: ['medium', 'medium'], median: 4 },
    { widths: [1, 4, 9], categories: ['small', 'medium', 'large'], median: 4 },
    { widths: [4, 4, 4], categories: ['medium', 'medium', 'medium'], median: 4 },
    { widths: [4, 4 * (1 + 8 * Number.EPSILON), 4 * (1 + 16 * Number.EPSILON)],
      categories: ['medium', 'medium', 'medium'], median: 4 * (1 + 8 * Number.EPSILON) },
    { widths: [1, 1, 9], categories: ['medium', 'medium', 'large'], median: 1 },
    { widths: [1, 9, 9], categories: ['small', 'medium', 'medium'], median: 9 },
  ])('uses B linear (n-1)p cuts; cut equality is Medium: $widths', ({ widths, categories, median }) => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(makeRegionSizeSnapshot('mars', 'ties', widths), integrationSizeTuning);
    widths.forEach((_, index) => {
      const read = getCatalogRegionSize(catalog, 'mars', `region-${index}`).read;
      expect(read).toMatchObject({ status: 'ready', category: categories[index] });
      if (read.status !== 'ready') throw new Error('Expected tied size');
      expect(read.medianSteradians).toBeCloseTo(median * sphericalBandArea(0, 0, 1, 2), 14);
    });
  });

  it('does not collapse raw descriptive categories when all multipliers share a clamp', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(makeRegionSizeSnapshot(), { ...integrationSizeTuning,
      minimumMultiplier: 1, maximumMultiplier: 1 });
    [0, 1, 2].forEach(index => expect(getCatalogRegionSize(catalog, 'mars', `region-${index}`).read)
      .toMatchObject({ multiplier: 1, category: ['small', 'medium', 'large'][index] }));
  });

  it('preserves identity-keyed values across independent map/roster/member load permutations', () => {
    const input = makeRegionSizeSnapshot('venus');
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(input, integrationSizeTuning);
    const expected = input.roster.ordinaryRegionIds.map(id => getCatalogRegionSize(catalog, 'venus', id));
    for (let mask = 0; mask < 16; mask += 1) {
      catalog.loadPrepared({ ...input, map: { ...input.map,
        regions: mask & 1 ? [...input.map.regions].reverse() : input.map.regions,
        boundaries: mask & 2 ? [...input.map.boundaries].reverse() : input.map.boundaries },
      roster: { ...input.roster, ordinaryRegionIds: [...input.roster.ordinaryRegionIds].reverse(),
        memberships: mask & 4 ? [...input.roster.memberships].reverse() : input.roster.memberships,
        groups: (mask & 8 ? [...input.roster.groups].reverse() : input.roster.groups)
          .map(group => ({ ...group, regionIds: [...group.regionIds].reverse() })) } }, integrationSizeTuning);
      expect(input.roster.ordinaryRegionIds.map(id => getCatalogRegionSize(catalog, 'venus', id))).toEqual(expected);
    }
  });
});