import { describe, expect, it } from 'vitest';
import { isPreparedRegionSizeRead } from './colonization-region-size-read.validation';
import { populationRegionSize, withHostileProperty } from '../systems/colonization/colonization-population-test-fixtures';

const ready = populationRegionSize();
const unavailable = { purpose: 'real-map-unavailable', read: { status: 'unavailable', mapId: 'real',
  planetId: 'mars', regionId: 'region', groupId: 'mars-surface-coastal', reason: 'absent-authority' } };

describe('strict prepared region size read envelope', () => {
  it('accepts ready sample and explicit unavailable reads, not ready real authority', () => {
    expect(isPreparedRegionSizeRead(ready)).toBe(true);
    expect(isPreparedRegionSizeRead(unavailable)).toBe(true);
    expect(isPreparedRegionSizeRead({ ...unavailable, purpose: 'sample' })).toBe(true);
    expect(isPreparedRegionSizeRead({ ...ready, purpose: 'mock' })).toBe(true);
    expect(isPreparedRegionSizeRead({ ...ready, purpose: 'real-map-unavailable' })).toBe(false);
  });

  it('rejects missing, bare, foreign, malformed and extra fields', () => {
    for (const value of [null, undefined, [], ready.read, { read: ready.read }, { purpose: 'sample' },
      { ...ready, purpose: 'production' }, { ...ready, extra: 1 }, { ...ready, [Symbol('extra')]: 1 },
      { ...ready, read: { ...ready.read, planetId: 'earth' } },
      { ...ready, read: { ...ready.read, groupId: 'venus-underwater' } },
      { ...ready, read: { ...ready.read, multiplier: 0 } },
      { ...ready, read: { ...ready.read, steradians: 0 } },
      { ...ready, read: { ...ready.read, medianSteradians: Infinity } },
      { ...unavailable, read: { ...unavailable.read, multiplier: 1 } },
      { ...unavailable, read: { ...unavailable.read, reason: 'unknown' } }]) {
      expect(isPreparedRegionSizeRead(value)).toBe(false);
    }
  });

  it('does not execute hostile descriptors at either envelope level', () => {
    for (const accessor of [true, false]) {
      for (const key of ['purpose', 'read']) {
        expect(isPreparedRegionSizeRead(withHostileProperty(ready, key, accessor))).toBe(false);
      }
      for (const key of ['status', 'planetId', 'multiplier']) {
        expect(isPreparedRegionSizeRead({ ...ready, read: withHostileProperty(ready.read, key, accessor) }))
          .toBe(false);
      }
    }
    expect(isPreparedRegionSizeRead(Object.create(ready))).toBe(false);
    expect(isPreparedRegionSizeRead({ ...ready, read: Object.create(ready.read) })).toBe(false);
  });
});