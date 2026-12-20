import { describe, expect, it } from 'vitest';
import type { PreparedRegionScaleQuery } from '../../models/colonization-region-scale.model';
import { resolveOrdinaryPopulationCapacity } from './colonization-population-capacity';
import { authoredPopulationTuning, populationRegionSize, withHostileProperty }
  from './colonization-population-test-fixtures';
import { getPreparedRegionScaleRead } from './colonization-region-scale-read';

const query: PreparedRegionScaleQuery = { planetId: 'mars', regionId: 'region',
  regionScale: { mapId: 'population-test-map', regionSize: populationRegionSize(0.7),
    populationTuning: authoredPopulationTuning }, currentHabitabilityStars: 2, forecastHabitabilityStars: 4 };
const invalid = { status: 'rejected', reason: 'invalid_input' };
const invalidBase = { regionSize: null, current: invalid, forecast: null };

describe('prepared region scale read', () => {
  it('retains each category and geographic fact while projection changes only capacity', () => {
    for (const category of ['small', 'medium', 'large'] as const) {
      const regionSize = populationRegionSize(0.7);
      const input = { ...query, regionScale: { ...query.regionScale,
        regionSize: { ...regionSize, read: { ...regionSize.read, category } } } };
      const result = getPreparedRegionScaleRead(input);
      expect(result.regionSize).toEqual(input.regionScale.regionSize);
      expect(result.current).toMatchObject({ status: 'ready', softCapacity: 1_050_000 });
      expect(result.forecast).toMatchObject({ status: 'ready', softCapacity: 2_100_000 });
    }
  });

  it('matches C for each supplied snapshot using the same identity and geographic facts', () => {
    const common = { planetId: query.planetId, regionId: query.regionId,
      regionSize: query.regionScale.regionSize, populationTuning: query.regionScale.populationTuning };
    const result = getPreparedRegionScaleRead(query);
    expect(result.current).toEqual(resolveOrdinaryPopulationCapacity({ ...common,
      habitabilityStars: query.currentHabitabilityStars }));
    expect(result.forecast).toEqual(resolveOrdinaryPopulationCapacity({ ...common,
      habitabilityStars: query.forecastHabitabilityStars }));
    expect(getPreparedRegionScaleRead({ ...query, forecastHabitabilityStars: null }))
      .toEqual({ ...result, forecast: null });
  });

  it('uses fixed sealed capacity independently for current and forecast zero-star values', () => {
    expect(getPreparedRegionScaleRead({ ...query, forecastHabitabilityStars: 0 }))
      .toMatchObject({ current: { status: 'ready' },
        forecast: { status: 'ready', softCapacity: 250_000,
          factors: { kind: 'sealed_pioneer', capacity: 250_000 } } });
    expect(getPreparedRegionScaleRead({ ...query, currentHabitabilityStars: 0 }))
      .toMatchObject({ current: { status: 'ready', softCapacity: 250_000,
        factors: { kind: 'sealed_pioneer', capacity: 250_000 } }, forecast: { status: 'ready' } });
  });

  it('lets C reject each malformed star value without hiding the other snapshot or category', () => {
    for (const stars of [undefined, -1, 0.5, 6, NaN, Infinity, '3', {}, null]) {
      const current = getPreparedRegionScaleRead({ ...query, currentHabitabilityStars: stars });
      expect(current).toMatchObject({ current: invalid, forecast: { status: 'ready' } });
      expect(current.regionSize).toEqual(query.regionScale.regionSize);
      const forecast = getPreparedRegionScaleRead({ ...query, forecastHabitabilityStars: stars });
      expect(forecast.current.status).toBe('ready');
      expect(forecast.forecast).toEqual(stars === null ? null : invalid);
    }
  });

  it('preserves fractional and recoverable extreme products without a second size factor', () => {
    for (const [baseline, multiplier, stars, expected] of [
      [0.5, 0.5, 1, 0.25], [Number.MIN_VALUE, 0.25, 5, Number.MIN_VALUE],
      [Number.MAX_SAFE_INTEGER, 0.1, 5, Number.MAX_SAFE_INTEGER * 0.5],
    ]) {
      const result = getPreparedRegionScaleRead({ ...query, currentHabitabilityStars: stars,
        forecastHabitabilityStars: stars, regionScale: { ...query.regionScale,
          regionSize: populationRegionSize(multiplier), populationTuning: {
            ...authoredPopulationTuning, softCapacityPerHabitabilityStar: baseline } } });
      expect(result.current).toMatchObject({ status: 'ready', softCapacity: expected });
      expect(result.forecast).toEqual(result.current);
    }
    const result = getPreparedRegionScaleRead({ ...query, currentHabitabilityStars: 1,
      regionScale: { ...query.regionScale, regionSize: populationRegionSize(1), populationTuning: {
        ...authoredPopulationTuning, softCapacityPerHabitabilityStar: Number.MAX_SAFE_INTEGER } } });
    expect(result.current.status).toBe('ready');
    expect(result.forecast).toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });

  it('retains unavailable size and its reason; absent tuning is explicit, never a baseline', () => {
    const regionScale = { ...query.regionScale, regionSize: { purpose: 'real-map-unavailable', read: {
      status: 'unavailable', mapId: query.regionScale.mapId, planetId: 'mars', regionId: 'region',
      groupId: 'mars-surface-coastal', reason: 'absent-authority' } } };
    const result = getPreparedRegionScaleRead({ ...query, regionScale });
    expect(result.regionSize).toEqual(regionScale.regionSize);
    expect(result.current).toEqual({ status: 'approval_required', reason: 'region_size' });
    expect(result.forecast).toEqual(result.current);
    const zero = getPreparedRegionScaleRead({ ...query, currentHabitabilityStars: 0,
      forecastHabitabilityStars: 0, regionScale });
    expect(zero.current).toMatchObject({ status: 'ready', softCapacity: 250_000 });
    expect(zero.forecast).toEqual(zero.current);
    const incomplete = getPreparedRegionScaleRead({ ...query, regionScale: { ...regionScale,
      regionSize: { purpose: 'sample', read: { ...regionScale.regionSize.read, reason: 'incomplete-group' } } } });
    expect(incomplete.regionSize?.read).toMatchObject({ status: 'unavailable', reason: 'incomplete-group' });
    expect(incomplete.current).toEqual(result.current);
    expect(incomplete.forecast).toEqual(result.forecast);
    const absent = getPreparedRegionScaleRead({ ...query,
      regionScale: { ...query.regionScale, populationTuning: null } });
    expect(absent.regionSize).toEqual(query.regionScale.regionSize);
    expect(absent.current).toEqual({ status: 'approval_required', reason: 'population_tuning' });
    expect(absent.forecast).toEqual(absent.current);
  });

  it('rejects malformed, missing, foreign and focus-bearing base inputs with no category', () => {
    for (const value of [null, undefined, [], Object.create(query), { ...query, planetId: 'earth' },
      { ...query, planetId: 'venus' }, { ...query, regionId: 'foreign' }, { ...query, regionId: '' },
      { ...query, focus: 'agriculture' }, { ...query, focus: 'mining' },
      { ...query, regionScale: { ...query.regionScale, mapId: 'foreign' } },
      { ...query, regionScale: { ...query.regionScale, populationTuning: undefined } },
      { ...query, regionScale: { ...query.regionScale, regionSize: { ...query.regionScale.regionSize,
        read: { ...query.regionScale.regionSize.read, groupId: undefined } } } }]) {
      expect(getPreparedRegionScaleRead(value)).toEqual(invalidBase);
    }
    for (const key of Object.keys(query)) {
      const missing: Record<string, unknown> = { ...query };
      delete missing[key];
      expect(getPreparedRegionScaleRead(missing)).toEqual(invalidBase);
    }
    // Focus never enters the exact query; identical facts always yield identical capacity.
    expect(getPreparedRegionScaleRead(structuredClone(query))).toEqual(getPreparedRegionScaleRead(query));
  });

  it('rejects hostile descriptors and reflection without executing getters', () => {
    for (const accessor of [true, false]) {
      for (const key of Object.keys(query)) {
        expect(getPreparedRegionScaleRead(withHostileProperty(query, key, accessor))).toEqual(invalidBase);
      }
      expect(getPreparedRegionScaleRead({ ...query,
        regionScale: withHostileProperty(query.regionScale, 'regionSize', accessor) })).toEqual(invalidBase);
    }
    const revoked = Proxy.revocable({}, {});
    revoked.revoke();
    expect(getPreparedRegionScaleRead(revoked.proxy)).toEqual(invalidBase);
  });

  it('returns deeply frozen detached reads without mutating or freezing caller facts', () => {
    const input = structuredClone(query);
    const before = structuredClone(input);
    const result = getPreparedRegionScaleRead(input);
    expect(input).toEqual(before);
    expect(Object.isFrozen(input.regionScale.regionSize.read)).toBe(false);
    expect(Object.isFrozen(input.regionScale.populationTuning)).toBe(false);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.regionSize)).toBe(true);
    expect(Object.isFrozen(result.regionSize?.read)).toBe(true);
    for (const output of [result.current, result.forecast]) {
      expect(Object.isFrozen(output)).toBe(true);
      if (output?.status === 'ready') expect(Object.isFrozen(output.factors)).toBe(true);
    }
    expect(result.regionSize).not.toBe(input.regionScale.regionSize);
    Reflect.set(input.regionScale.regionSize.read, 'multiplier', 1.5);
    expect(result.regionSize).toEqual(before.regionScale.regionSize);
    expect(Object.isFrozen(getPreparedRegionScaleRead(null).current)).toBe(true);
  });
});