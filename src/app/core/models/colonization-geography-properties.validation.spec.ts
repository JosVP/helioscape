import { describe, expect, it } from 'vitest';
import type { AuthoredGeographyProjection, AuthoredRegionCharacteristics,
  RegionGeographyCategory, RegionGeographyProperties } from './colonization-geography.model';
import { geographyFixture } from './colonization-geography-test-fixtures';
import { validateRegionGeographyProperties } from './colonization-geography-properties.validation';

function traits(mineralsStars: number): AuthoredRegionCharacteristics {
  return { mineralsStars, fertilityStars: 2, habitabilityStars: 3, biome: 'sample-biome' };
}

function projection(projectionId: string, category: RegionGeographyCategory,
  mineralsStars: number): AuthoredGeographyProjection {
  return { projectionId, category, characteristics: traits(mineralsStars) };
}

function region(category: RegionGeographyCategory, current?: AuthoredRegionCharacteristics,
  projections?: readonly AuthoredGeographyProjection[]): RegionGeographyProperties {
  const base = geographyFixture().regions[0];
  validateRegionGeographyProperties(base);
  return { ...base, category, ...(current === undefined ? {} : { current }),
    ...(projections === undefined ? {} : { projections }) };
}

describe('supplied geography surface/coastal mineral baseline', () => {
  it.each(['surface', 'coastal'] as const)('rejects current %s minerals 1 versus projection 5', category => {
    expect(() => validateRegionGeographyProperties(region(category, traits(1),
      [projection('sample-future', 'coastal', 5)]))).toThrow('minerals must remain fixed');
  });

  it.each(['surface', 'coastal'] as const)('compares every %s projection without current traits', category => {
    expect(() => validateRegionGeographyProperties(region(category, undefined,
      [projection('sample-first', 'surface', 1), projection('sample-second', 'coastal', 1),
        projection('sample-third', category, 5)]))).toThrow('minerals must remain fixed');
  });

  it.each(['shallow_water', 'deep_water'] as const)('uses surface/coastal baseline after current %s', category => {
    expect(() => validateRegionGeographyProperties(region(category, traits(0),
      [projection('sample-land', 'surface', 1), projection('sample-coast', 'coastal', 5)])))
      .toThrow('minerals must remain fixed');
  });

  it('does not reset surface baseline across underwater projections', () => {
    expect(() => validateRegionGeographyProperties(region('surface', traits(1), [
      projection('sample-shallow', 'shallow_water', 0), projection('sample-deep', 'deep_water', 0),
      projection('sample-land', 'surface', 5),
    ]))).toThrow('minerals must remain fixed');
  });

  it.each(['surface', 'coastal', 'shallow_water', 'deep_water'] as const)(
    'accepts matching surface/coastal values with exempt zero-water values, current %s', category => {
      const value = region(category, traits(category === 'surface' || category === 'coastal' ? 4 : 0), [
        projection('sample-shallow', 'shallow_water', 0), projection('sample-land', 'surface', 4),
        projection('sample-deep', 'deep_water', 0), projection('sample-coast', 'coastal', 4),
      ]);
      const before = structuredClone(value);
      expect(() => validateRegionGeographyProperties(value)).not.toThrow();
      expect(value).toEqual(before);
    });

  it.each(['shallow_water', 'deep_water'] as const)('requires zero minerals for %s current and projections', category => {
    expect(() => validateRegionGeographyProperties(region(category, traits(1))))
      .toThrow('Invalid current geography characteristics');
    expect(() => validateRegionGeographyProperties(region('surface', traits(1),
      [projection('sample-water', category, 1)]))).toThrow('Invalid or duplicate geography projection');
  });

  it.each([undefined, []])('does not invent absent current/projection values: %j', projections => {
    expect(() => validateRegionGeographyProperties(region('surface', undefined, projections))).not.toThrow();
    expect(() => validateRegionGeographyProperties(region('coastal', traits(5), projections))).not.toThrow();
  });

  it('compares zero-valued surface baseline rather than treating it as absent', () => {
    expect(() => validateRegionGeographyProperties(region('surface', traits(0),
      [projection('sample-coast', 'coastal', 1)]))).toThrow('minerals must remain fixed');
  });

  it('rejects duplicate projection identities even when mineral values match', () => {
    const entry = projection('sample-duplicate', 'surface', 3);
    expect(() => validateRegionGeographyProperties(region('surface', traits(3), [entry, entry])))
      .toThrow('Invalid or duplicate geography projection');
  });

  it('does not resolve projection references inside the properties validator', () => {
    expect(() => validateRegionGeographyProperties(region('surface', traits(3),
      [projection('sample-unknown-projection', 'surface', 3)]))).not.toThrow();
  });
});