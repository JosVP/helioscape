import { describe, expect, it } from 'vitest';
import { geographyFixture, geographyReferences, rectangleGeometry,
  rectangleRing, singleRegionSample } from './colonization-geography-test-fixtures';
import { isSampleGeographyMap, validateSampleGeographyMap } from './colonization-geography.validation';

describe('unknown sample geography contracts and identities', () => {
  it('validates sample JSON without modifying it or authorizing live eligibility', () => {
    const sample = geographyFixture(), before = structuredClone(sample);
    expect(isSampleGeographyMap(sample, geographyReferences())).toBe(true);
    expect(sample).toEqual(before);
    expect(sample).not.toHaveProperty('eligibility');
    expect(sample).not.toHaveProperty('focus');
  });

  it.each([null, undefined, [], {},
    { ...geographyFixture(), purpose: 'production' }, { ...geographyFixture(), purpose: undefined },
    { ...geographyFixture(), coordinateSystem: 'geodesic' },
    { ...geographyFixture(), dateline: 'wrap' }, { ...geographyFixture(), poles: 'spherical' },
    { ...geographyFixture(), eligibility: true }, { ...geographyFixture(), regions: [] },
    { ...geographyFixture(), description: ' ' },
  ])('rejects missing/unsupported contracts %j', value => {
    expect(isSampleGeographyMap(value, geographyReferences())).toBe(false);
  });

  it.each(['region', 'boundary-id', 'boundary-region', 'missing-boundary', 'unknown-boundary',
    'unassigned-id', 'unassigned-region'])('rejects invalid %s identities', kind => {
    const sample = geographyFixture();
    if (kind === 'region') sample.regions[1].id = sample.regions[0].id;
    if (kind === 'boundary-id') sample.boundaries[1].id = sample.boundaries[0].id;
    if (kind === 'boundary-region') sample.boundaries[1].regionId = sample.boundaries[0].regionId;
    if (kind === 'missing-boundary') sample.boundaries.pop();
    if (kind === 'unknown-boundary') sample.boundaries[1].regionId = 'sample-missing';
    const unassigned = { id: kind === 'unassigned-region' ? 'sample-a' : 'sample-empty', foundable: false,
      reason: sample.description, geometry: rectangleGeometry(7, 0, 8, 2) };
    const value = kind.startsWith('unassigned') ? { ...sample,
      unassigned: kind === 'unassigned-id' ? [unassigned, unassigned] : [unassigned] } : sample;
    expect(isSampleGeographyMap(value, geographyReferences())).toBe(false);
  });

  it.each([[0, 1], [2, 1], [-1, 1], [NaN, 1], [1, 91], [1, 1, 1]].map(anchor => ({ anchor })))(
    'rejects bad anchor $anchor', ({ anchor }) => {
    const sample = geographyFixture();
    sample.boundaries[0].interiorAnchor = anchor;
    expect(isSampleGeographyMap(sample, geographyReferences())).toBe(false);
  });

  it('requires anchor inside one actual piece, not inside a hole/gap', () => {
    const holes = { type: 'Polygon' as const,
      coordinates: [rectangleRing(0, 0, 6, 6), rectangleRing(2, 2, 4, 4)] };
    expect(isSampleGeographyMap(singleRegionSample(holes, [3, 3]), geographyReferences())).toBe(false);
    const islands = { type: 'MultiPolygon' as const,
      coordinates: [[rectangleRing(0, 0, 2, 2)], [rectangleRing(4, 0, 6, 2)]] };
    expect(isSampleGeographyMap(singleRegionSample(islands, [3, 1]), geographyReferences())).toBe(false);
    expect(isSampleGeographyMap(singleRegionSample(islands, [5, 1]), geographyReferences())).toBe(true);
  });

  it.each(['name', 'subtitle', 'category', 'neighborRegionIds', 'current', 'projections', 'cloudSiteIds',
    'pointOfInterestIds', 'eligible', 'livabilityStars'])('rejects malformed/extra region property %s', key => {
    const sample = geographyFixture();
    const region = { ...sample.regions[0], [key]: undefined };
    expect(isSampleGeographyMap({ ...sample, regions: [region, ...sample.regions.slice(1)] }, geographyReferences())).toBe(false);
  });

  it('validates all categories and authored star traits, but never chooses permissions', () => {
    const sample = geographyFixture();
    const current = { mineralsStars: 0, fertilityStars: 2, habitabilityStars: 3, biome: sample.description };
    for (const category of ['surface', 'coastal', 'shallow_water', 'deep_water']) {
      const regions = sample.regions.map(region => ({ ...region, category, current }));
      expect(isSampleGeographyMap({ ...sample, regions }, geographyReferences())).toBe(true);
    }
    for (const mineralsStars of [1, NaN, 6, -1, 1.5]) {
      const regions = sample.regions.map(region => ({ ...region, category: 'deep_water',
        current: { ...current, mineralsStars } }));
      expect(isSampleGeographyMap({ ...sample, regions }, geographyReferences())).toBe(false);
    }
  });

  it('requires supplied known planet identities', () => {
    expect(() => validateSampleGeographyMap(geographyFixture(), { planetIds: ['venus'] })).toThrow('Unknown geography planet');
    for (const planetIds of [[], ['mars', 'mars'], ['sample-world'], undefined]) {
      expect(isSampleGeographyMap(geographyFixture(), { planetIds } as never)).toBe(false);
    }
  });

  it('rejects hidden/accessor objects without invoking getters', () => {
    let reads = 0;
    const getter = geographyFixture();
    Object.defineProperty(getter, 'regions', { enumerable: true, get: () => { reads += 1; return []; } });
    const hidden = geographyFixture();
    Object.defineProperty(hidden, 'hidden', { value: true });
    const symbol = geographyFixture();
    Object.defineProperty(symbol, Symbol('hidden'), { value: true });
    for (const sample of [getter, hidden, symbol]) expect(isSampleGeographyMap(sample, geographyReferences())).toBe(false);
    expect(reads).toBe(0);
  });
});