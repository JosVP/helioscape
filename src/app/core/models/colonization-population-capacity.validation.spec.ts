import { describe, expect, it } from 'vitest';
import { hasValidOrdinarySizeFacts, isOrdinaryPopulationCapacityQuery } from './colonization-population-capacity.validation';
import { resolveOrdinaryPopulationCapacity } from '../systems/colonization/colonization-population-capacity';
import { populationRegionSize, tierFixture, withHostileProperty } from '../systems/colonization/colonization-population-test-fixtures';

const query = { planetId: 'mars', regionId: 'region', habitabilityStars: 3,
  regionSize: populationRegionSize(), populationTuning: tierFixture.populationTuning };
const unavailable = { purpose: 'real-map-unavailable', read: { status: 'unavailable',
  mapId: 'real', planetId: 'mars', regionId: 'region', groupId: 'mars-surface-coastal', reason: 'absent-authority' } };

describe('ordinary capacity unknown-input guard', () => {
  it('accepts ready/unavailable matching size and absent/null approved tuning', () => {
    expect(isOrdinaryPopulationCapacityQuery(query)).toBe(true);
    expect(hasValidOrdinarySizeFacts(query)).toBe(true);
    expect(isOrdinaryPopulationCapacityQuery({ ...query, regionSize: unavailable })).toBe(true);
    expect(isOrdinaryPopulationCapacityQuery({ ...query, populationTuning: null })).toBe(true);
    expect(isOrdinaryPopulationCapacityQuery({ planetId: 'mars', regionId: 'region', habitabilityStars: 1,
      regionSize: populationRegionSize() })).toBe(true);
  });

  it('rejects malformed and foreign facts before zero-star, missing-tuning and unavailable gates', () => {
    for (const regionSize of [populationRegionSize(), unavailable]) {
      for (const patch of [{ planetId: 'venus' }, { planetId: 'earth' }, { regionId: 'foreign' },
        { regionId: '' }, { regionSize: undefined }, { populationTuning: {} },
        { populationTuning: undefined }, { habitabilityStars: 6 }, { habitabilityStars: 0.5 }]) {
        const input = { ...query, habitabilityStars: 0, populationTuning: null, regionSize, ...patch };
        expect(isOrdinaryPopulationCapacityQuery(input)).toBe(false);
        expect(resolveOrdinaryPopulationCapacity(input)).toEqual({ status: 'rejected', reason: 'invalid_input' });
      }
    }
  });

  it('requires identity, size and stars, rejecting hidden/symbol/inherited/accessor fields', () => {
    for (const key of ['planetId', 'regionId', 'habitabilityStars', 'regionSize']) {
      const missing = Object.fromEntries(Object.entries(query).filter(([field]) => field !== key));
      expect(isOrdinaryPopulationCapacityQuery(missing)).toBe(false);
      for (const accessor of [true, false]) {
        expect(isOrdinaryPopulationCapacityQuery(withHostileProperty(query, key, accessor))).toBe(false);
      }
    }
    expect(isOrdinaryPopulationCapacityQuery({ ...query, [Symbol('extra')]: 1 })).toBe(false);
    expect(isOrdinaryPopulationCapacityQuery(Object.create(query))).toBe(false);
  });
});