import { describe, expect, it } from 'vitest';
import { geographyFixture, geographyReferences } from './colonization-geography-test-fixtures';
import { isSampleGeographyMap } from './colonization-geography.validation';

describe('authored sample recommendations and supplied references', () => {
  it('allows absent recommendations without defaults and preserves original authored order', () => {
    const sample = geographyFixture();
    const { recommendations: _recommendations, ...without } = sample;
    expect(isSampleGeographyMap(without, geographyReferences())).toBe(true);
    expect(isSampleGeographyMap({ ...without, recommendations: [] }, geographyReferences())).toBe(true);
    expect(isSampleGeographyMap(sample, geographyReferences())).toBe(true);
    expect(sample.recommendations.map(entry => entry.order)).toEqual([20, 10]);
  });

  it.each(['mapId', 'planetId', 'regionId', 'profileId', 'pathId'])('rejects unknown/mismatched %s reference', key => {
    const sample = geographyFixture();
    const recommendations = [{ ...sample.recommendations[0], [key]: key === 'planetId' ? 'venus' : 'sample-unknown' }];
    expect(isSampleGeographyMap({ ...sample, recommendations }, geographyReferences())).toBe(false);
  });

  it.each([' ', '', undefined, null, 3])('rejects empty/missing/nontext reason %j', reason => {
    const sample = geographyFixture();
    expect(isSampleGeographyMap({ ...sample, recommendations: [{ ...sample.recommendations[0], reason }] },
      geographyReferences())).toBe(false);
  });

  it.each([-1, NaN, Infinity, 0.5, Number.MAX_SAFE_INTEGER + 1, undefined])('rejects bad order %j', order => {
    const sample = geographyFixture();
    expect(isSampleGeographyMap({ ...sample, recommendations: [{ ...sample.recommendations[0], order }] },
      geographyReferences())).toBe(false);
  });

  it('rejects duplicate orders and duplicate full applicability identities', () => {
    const sample = geographyFixture();
    const first = sample.recommendations[0];
    expect(isSampleGeographyMap({ ...sample, recommendations: [first,
      { ...sample.recommendations[1], order: first.order }] }, geographyReferences())).toBe(false);
    expect(isSampleGeographyMap({ ...sample, recommendations: [first, { ...first, order: 21 }] },
      geographyReferences())).toBe(false);
  });

  it('rejects unknown optional fields and explicitly missing applicability values', () => {
    const sample = geographyFixture();
    for (const fields of [{ defaultFocus: 'city' }, { score: 10 }, { eligible: true },
      { profileId: undefined }, { pathId: ' ' }]) {
      expect(isSampleGeographyMap({ ...sample, recommendations: [{ ...sample.recommendations[0], ...fields }] },
        geographyReferences())).toBe(false);
    }
  });

  it('requires supplied profile/path tables and explicit combination compatibility', () => {
    const sample = geographyFixture();
    expect(isSampleGeographyMap(sample, { planetIds: ['mars'] })).toBe(false);
    const references = geographyReferences();
    for (const paths of [[], [{ id: 'sample-path', planetId: 'venus' as const }],
      [{ id: 'sample-path', planetId: 'mars' as const }],
      [{ id: 'sample-path', planetId: 'mars' as const, profileIds: [] }]]) {
      expect(isSampleGeographyMap(sample, { ...references, planetIds: ['mars', 'venus'], paths })).toBe(false);
    }
    expect(isSampleGeographyMap(sample, { ...references,
      profiles: [{ id: 'sample-profile', planetId: 'venus' }], planetIds: ['mars', 'venus'] })).toBe(false);
  });

  it('requires supplied projection/cloud/POI identities; no guessed runtime references', () => {
    const sample = geographyFixture();
    const characteristics = { mineralsStars: 0, fertilityStars: 2, habitabilityStars: 3, biome: sample.description };
    const region = { ...sample.regions[0], projections: [{ projectionId: 'sample-projection',
      category: 'shallow_water', characteristics }], cloudSiteIds: ['sample-cloud'], pointOfInterestIds: ['sample-poi'] };
    const value = { ...sample, regions: [region, ...sample.regions.slice(1)] };
    expect(isSampleGeographyMap(value, geographyReferences())).toBe(false);
    const supplied = { ...geographyReferences(), projections: [{ id: 'sample-projection', planetId: 'mars' as const }],
      cloudSites: [{ id: 'sample-cloud', planetId: 'mars' as const }],
      pointsOfInterest: [{ id: 'sample-poi', planetId: 'mars' as const }] };
    expect(isSampleGeographyMap(value, supplied)).toBe(true);
    for (const table of ['projections', 'cloudSites', 'pointsOfInterest']) {
      expect(isSampleGeographyMap(value, { ...supplied, [table]: [] })).toBe(false);
      expect(isSampleGeographyMap(value, { ...supplied, [table]: undefined })).toBe(false);
    }
    const badProjection = { ...region, projections: [{ ...region.projections[0],
      characteristics: { ...characteristics, mineralsStars: 3 } }] };
    expect(isSampleGeographyMap({ ...value, regions: [badProjection, ...sample.regions.slice(1)] }, supplied)).toBe(false);
    expect(isSampleGeographyMap({ ...value, regions: [{ ...region,
      projections: [region.projections[0], region.projections[0]] }, ...sample.regions.slice(1)] }, supplied)).toBe(false);
  });

  it('rejects duplicated, malformed and wrong-planet supplied identities', () => {
    const references = geographyReferences();
    const profile = { id: 'sample-profile', planetId: 'mars' as const };
    for (const profiles of [[profile, profile], [{ ...profile, extra: true }],
      [{ id: ' ', planetId: 'mars' }], [{ id: 'sample-profile', planetId: 'venus' }]]) {
      expect(isSampleGeographyMap(geographyFixture(), { ...references, profiles } as never)).toBe(false);
    }
  });
});