import { describe, expect, it } from 'vitest';
import { authoredPopulationTuning, populationRegionSize, withHostileProperty }
  from '../systems/colonization/colonization-population-test-fixtures';
import type { PreparedRegionScaleFacts } from './colonization-region-scale.model';
import { isPreparedRegionScaleFacts } from './colonization-region-scale.validation';

const facts: PreparedRegionScaleFacts = { mapId: 'population-test-map', regionSize: populationRegionSize(),
  populationTuning: authoredPopulationTuning };

describe('prepared region scale facts guard', () => {
  it('accepts exact ready facts, null tuning and explicit unavailable authority', () => {
    expect(isPreparedRegionScaleFacts(facts)).toBe(true);
    expect(isPreparedRegionScaleFacts({ ...facts, populationTuning: null })).toBe(true);
    expect(isPreparedRegionScaleFacts({ ...facts, regionSize: { purpose: 'real-map-unavailable', read: {
      status: 'unavailable', mapId: facts.mapId, planetId: 'mars', regionId: 'region',
      groupId: 'mars-surface-coastal', reason: 'absent-authority' } } })).toBe(true);
    expect(isPreparedRegionScaleFacts(Object.assign(Object.create(null), facts))).toBe(true);
  });

  it('requires every field and rejects extra, symbol and inherited keys', () => {
    for (const key of Object.keys(facts)) {
      const missing: Record<string, unknown> = { ...facts };
      delete missing[key];
      expect(isPreparedRegionScaleFacts(missing)).toBe(false);
    }
    for (const value of [null, undefined, [], 1, 'facts', Object.create(facts),
      { ...facts, extra: true }, { ...facts, [Symbol('hidden')]: true },
      { ...facts, populationTuning: undefined }, { ...facts, mapId: '' },
      { ...facts, mapId: '  ' }, { ...facts, mapId: 'foreign-map' }]) {
      expect(isPreparedRegionScaleFacts(value)).toBe(false);
    }
  });

  it('rejects invalid envelope, missing group and malformed tuning rather than defaulting', () => {
    for (const regionSize of [undefined, null, { ...facts.regionSize, purpose: 'live' },
      { ...facts.regionSize, purpose: 'real-map-unavailable' },
      { ...facts.regionSize, read: { ...facts.regionSize.read, groupId: undefined } }]) {
      expect(isPreparedRegionScaleFacts({ ...facts, regionSize })).toBe(false);
    }
    for (const populationTuning of [{}, { ...authoredPopulationTuning, softCapacityPerHabitabilityStar: 0 },
      { ...authoredPopulationTuning, regionSize: undefined },
      { ...authoredPopulationTuning, extra: 1 }]) {
      expect(isPreparedRegionScaleFacts({ ...facts, populationTuning })).toBe(false);
    }
  });

  it('rejects hostile descriptors at every nested level without executing getters', () => {
    for (const accessor of [true, false]) {
      for (const key of Object.keys(facts)) {
        expect(isPreparedRegionScaleFacts(withHostileProperty(facts, key, accessor))).toBe(false);
      }
      for (const regionSize of [withHostileProperty(facts.regionSize, 'read', accessor),
        { ...facts.regionSize, read: withHostileProperty(facts.regionSize.read, 'mapId', accessor) }]) {
        expect(isPreparedRegionScaleFacts({ ...facts, regionSize })).toBe(false);
      }
      const populationTuning = withHostileProperty(authoredPopulationTuning, 'tierThresholds', accessor);
      expect(isPreparedRegionScaleFacts({ ...facts, populationTuning })).toBe(false);
      expect(isPreparedRegionScaleFacts({ ...facts, populationTuning: { ...authoredPopulationTuning,
        regionSize: withHostileProperty(authoredPopulationTuning.regionSize, 'minimumMultiplier', accessor) } }))
        .toBe(false);
    }
  });

  it('treats throwing reflection and revoked proxies as invalid unknown facts', () => {
    const revoked = Proxy.revocable({}, {});
    revoked.revoke();
    expect(isPreparedRegionScaleFacts(revoked.proxy)).toBe(false);
    expect(isPreparedRegionScaleFacts(new Proxy(facts, {
      ownKeys: (): never => { throw new Error('Reflection denied'); },
    }))).toBe(false);
  });
});