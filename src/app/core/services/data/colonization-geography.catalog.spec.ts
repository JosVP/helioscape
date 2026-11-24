import { describe, expect, expectTypeOf, it } from 'vitest';
import type { RegionGeographyProperties } from '../../models/colonization-geography.model';
import { geographyFixture, geographyReferences } from '../../models/colonization-geography-test-fixtures';
import { ColonizationGeographyCatalog } from './colonization-geography.catalog';
import { ColonizationDataCatalog } from './colonization-data.catalog';

describe('standalone sample-only geography catalog', () => {
  it('throws before load; no live startup or sample activation', () => {
    const catalog = new ColonizationGeographyCatalog();
    for (const read of [() => catalog.getMap(), () => catalog.getReport(), () => catalog.getRegions(),
      () => catalog.getRegion('sample-a'), () => catalog.getBoundary('sample-a'), () => catalog.getRecommendations()]) {
      expect(read).toThrow('Sample geography not loaded');
    }
    const active = new ColonizationDataCatalog();
    expect(active.getAllPlanets()).toEqual([]);
    catalog.loadSample(geographyFixture(), geographyReferences());
    expect(active.getAllPlanets()).toEqual([]);
  });

  it('returns all regions independent from eligibility, recommendation applicability or environment', () => {
    const catalog = new ColonizationGeographyCatalog();
    catalog.loadSample(geographyFixture(), geographyReferences());
    expectTypeOf(catalog.getRegions()).toEqualTypeOf<readonly RegionGeographyProperties[]>();
    expect(catalog.getMap().purpose).toBe('sample');
    expect(catalog.getRegions().map(region => region.id)).toEqual(['sample-a', 'sample-b', 'sample-c']);
    expect(catalog.getRegion('sample-c')?.category).toBe('shallow_water');
    expect(catalog.getBoundary('sample-c')?.id).toBe('sample-boundary-c');
    expect(catalog.getRegion('missing')).toBeUndefined();
    expect(catalog.getBoundary('missing')).toBeUndefined();
    expect(catalog.getRecommendations().map(entry => entry.order)).toEqual([20, 10]);
  });

  it('recursively freezes all descendants even below a shallow-frozen parent', () => {
    const catalog = new ColonizationGeographyCatalog();
    const sample = Object.freeze(geographyFixture());
    catalog.loadSample(sample, geographyReferences());
    const assertFrozen = (value: unknown): void => {
      if (typeof value !== 'object' || value === null) return;
      expect(Object.isFrozen(value)).toBe(true);
      Object.values(value).forEach(assertFrozen);
    };
    assertFrozen(catalog.getMap());
    assertFrozen(catalog.getReport());
    expect(Reflect.set(catalog.getRegions()[0], 'name', 'changed')).toBe(false);
    expect(Reflect.set(catalog.getMap().boundaries[0].geometry.coordinates[0][0], '0', 99)).toBe(false);
    expect(() => Reflect.apply(Array.prototype.push, catalog.getRegions(), [{}])).toThrow();
    expect(() => Reflect.apply(Array.prototype.push, catalog.getRecommendations(), [{}])).toThrow();
  });

  it('preserves prior map and report on failed replacement and freezes only successful input', () => {
    const catalog = new ColonizationGeographyCatalog();
    catalog.loadSample(geographyFixture(), geographyReferences());
    const map = catalog.getMap(), report = catalog.getReport();
    const replacement = geographyFixture();
    replacement.boundaries[0].interiorAnchor = [99, 99];
    for (const input of [replacement, {}, { ...geographyFixture(), purpose: 'production' }]) {
      expect(() => catalog.loadSample(input, geographyReferences())).toThrow();
      expect(catalog.getMap()).toBe(map);
      expect(catalog.getReport()).toBe(report);
    }
    expect(Object.isFrozen(replacement)).toBe(false);
  });

  it('replaces a valid sample atomically and supplies immutable empty optional recommendations', () => {
    const catalog = new ColonizationGeographyCatalog();
    catalog.loadSample(geographyFixture(), geographyReferences());
    const old = catalog.getMap();
    const { recommendations: _recommendations, ...without } = geographyFixture();
    catalog.loadSample(without, geographyReferences());
    expect(catalog.getMap()).not.toBe(old);
    expect(catalog.getRecommendations()).toEqual([]);
    expect(Object.isFrozen(catalog.getRecommendations())).toBe(true);
    expect(() => catalog.loadSample(geographyFixture(), { planetIds: ['venus'] })).toThrow();
    expect(catalog.getMap()).toBe(without);
  });
});