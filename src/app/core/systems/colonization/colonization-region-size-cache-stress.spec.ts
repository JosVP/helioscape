import { describe, expect, it, vi } from 'vitest';
import { sphericalBandArea } from '../../models/colonization-region-size.spec-fixtures';
import { ColonizationRegionSizeCatalog } from '../../services/data/colonization-region-size.catalog';
import { assertDeepFrozen } from '../../services/data/colonization-region-size.catalog.spec-fixtures';
import { getCatalogRegionSize, integrationSizeTuning,
  makeRegionSizeSnapshot } from '../../testing/colonization-region-size-test-fixtures';

describe('E1 immutable bounded prepared catalog', () => {
  it('detaches caller inputs, freezes descendants and replaces same-map geometry on reload', () => {
    const input = makeRegionSizeSnapshot();
    const tuning = { ...integrationSizeTuning };
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(input, tuning);
    const snapshot = catalog.getSnapshot(), read = getCatalogRegionSize(catalog, 'mars', 'region-0');
    const group = catalog.getGroup('mars-surface-coastal');
    [snapshot, catalog.getTuning(), read, group].forEach(assertDeepFrozen);
    expect(Object.isFrozen(input)).toBe(false);
    expect(Object.isFrozen(input.map.boundaries[0].geometry)).toBe(false);
    expect(Object.isFrozen(tuning)).toBe(false);
    expect(snapshot).not.toBe(input);
    Object.defineProperty(input.map.boundaries[0], 'geometry', { value: null, configurable: true });
    tuning.minimumMultiplier = 0.9;
    expect(getCatalogRegionSize(catalog, 'mars', 'region-0')).toBe(read);
    expect(catalog.getTuning().minimumMultiplier).toBe(integrationSizeTuning.minimumMultiplier);
    catalog.loadPrepared(makeRegionSizeSnapshot('mars', 'integration-map', [9, 4, 1]), integrationSizeTuning);
    const replacement = getCatalogRegionSize(catalog, 'mars', 'region-0');
    expect(replacement).not.toBe(read);
    expect(replacement.read).toMatchObject({ status: 'ready', category: 'large' });
    expect(read.read).toMatchObject({ status: 'ready', category: 'small' });
    expect(catalog.getSnapshot()).not.toBe(snapshot);
    expect(catalog.getGroup('mars-surface-coastal')).not.toBe(group);
    assertDeepFrozen(read);
  });

  it('failed snapshot, geometry, roster and tuning loads retain all prior identities atomically', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(makeRegionSizeSnapshot(), integrationSizeTuning);
    const snapshot = catalog.getSnapshot(), tuning = catalog.getTuning();
    const read = getCatalogRegionSize(catalog, 'mars', 'region-0');
    const group = catalog.getGroup('mars-surface-coastal');
    const malformed = makeRegionSizeSnapshot();
    const failures = [null, { ...malformed, mapId: 'foreign' },
      { ...malformed, map: { ...malformed.map, boundaries: [] } },
      { ...malformed, map: { ...malformed.map, boundaries: malformed.map.boundaries.map(boundary =>
        ({ ...boundary, geometry: null })) } },
      { ...malformed, roster: { ...malformed.roster, memberships: [] } }];
    failures.forEach(input => {
      expect(() => catalog.loadPrepared(input, integrationSizeTuning)).toThrow();
      expect(catalog.getSnapshot()).toBe(snapshot);
      expect(catalog.getTuning()).toBe(tuning);
      expect(getCatalogRegionSize(catalog, 'mars', 'region-0')).toBe(read);
      expect(catalog.getGroup('mars-surface-coastal')).toBe(group);
    });
    expect(() => catalog.loadPrepared(malformed, { ...integrationSizeTuning, minimumMultiplier: 0 })).toThrow();
    expect(catalog.getSnapshot()).toBe(snapshot);
    expect(catalog.getTuning()).toBe(tuning);
    expect(getCatalogRegionSize(catalog, 'mars', 'region-0')).toBe(read);
    expect(catalog.getGroup('mars-surface-coastal')).toBe(group);
    expect(Object.isFrozen(malformed)).toBe(false);
  });

  it('replaces tuning, map, world and roster, removing stale keys with no exposed history', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(makeRegionSizeSnapshot('venus'), integrationSizeTuning);
    const old = getCatalogRegionSize(catalog, 'venus', 'region-5');
    for (let index = 0; index < 20; index += 1) {
      const size = index % 2 === 0 ? 1 : 3;
      catalog.loadPrepared(makeRegionSizeSnapshot('mars', `bounded-${index}`, [1, 4, 9].slice(0, size)),
        { ...integrationSizeTuning, minimumMultiplier: 1, maximumMultiplier: 1 });
      expect(catalog.getSnapshot().mapId).toBe(`bounded-${index}`);
      expect(catalog.getSnapshot().roster.ordinaryRegionIds).toHaveLength(size);
      expect(catalog.getGroup('venus-surface-coastal')).toBeUndefined();
      expect(catalog.getGroup('venus-underwater')).toBeUndefined();
      expect(catalog.getRegionSize('venus', 'region-5')).toBeUndefined();
      if (size === 1) expect(catalog.getRegionSize('mars', 'region-2')).toBeUndefined();
      expect(getCatalogRegionSize(catalog, 'mars', 'region-0').read).toMatchObject({ multiplier: 1 });
    }
    expect(old.read).toMatchObject({ status: 'ready', planetId: 'venus', category: 'large' });
    assertDeepFrozen(old);
    catalog.loadPrepared(makeRegionSizeSnapshot(), integrationSizeTuning);
    const final = getCatalogRegionSize(catalog, 'mars', 'region-0').read;
    if (final.status !== 'ready') throw new Error('Expected reloaded size');
    expect(final.steradians).toBeCloseTo(sphericalBandArea(0, 0, 1, 2), 14);
    expect(final.multiplier).toBe(integrationSizeTuning.minimumMultiplier);
  });

  it('100 cached reads perform no spherical sine work or normalization sorts', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(makeRegionSizeSnapshot('venus'), integrationSizeTuning);
    const read = getCatalogRegionSize(catalog, 'venus', 'region-0');
    const group = catalog.getGroup('venus-underwater');
    const snapshot = catalog.getSnapshot(), tuning = catalog.getTuning();
    // Math and Array methods are configurable; Angular namespace exports are not.
    // Actual normalization uses sort, not toSorted. Scope instrumentation synchronously.
    const sine = vi.spyOn(Math, 'sin');
    const sort = vi.spyOn(Array.prototype, 'sort');
    let sineCalls = -1, sortCalls = -1, identical = true;
    try {
      for (let index = 0; index < 100; index += 1) {
        identical = identical && catalog.getRegionSize('venus', 'region-0') === read
          && catalog.getGroup('venus-underwater') === group
          && catalog.getSnapshot() === snapshot && catalog.getTuning() === tuning;
      }
      sineCalls = sine.mock.calls.length;
      sortCalls = sort.mock.calls.length;
    } finally {
      sort.mockRestore();
      sine.mockRestore();
    }
    expect(identical).toBe(true);
    expect(sineCalls).toBe(0);
    expect(sortCalls).toBe(0);
  });
});