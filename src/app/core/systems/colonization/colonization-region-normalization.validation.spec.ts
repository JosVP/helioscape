import { describe, expect, it } from 'vitest';
import { deriveRegionSizeGroup } from './colonization-region-normalization';
import { areaMembers, normalizationGroup,
  normalizationTuning } from './colonization-region-normalization.spec-fixtures';

describe('deriveRegionSizeGroup rejection boundaries', () => {
  it.each([
    { value: null }, { value: {} },
    { value: { ...normalizationGroup(1), id: 'unsupported' } },
    { value: { ...normalizationGroup(1), planetId: 'venus' } },
    { value: { ...normalizationGroup(1), mapId: '' } },
    { value: normalizationGroup(0) },
    { value: { ...normalizationGroup(1), regionIds: ['duplicate', 'duplicate'] } },
    { value: { ...normalizationGroup(1), extra: true } },
  ])('explicitly throws when no valid group identity/roster exists: $value', ({ value }) => {
    expect(() => deriveRegionSizeGroup(value, [], normalizationTuning))
      .toThrow(new TypeError('Invalid region normalization group'));
  });

  it.each([
    { value: undefined }, { value: null }, { value: {} },
    { value: { ...normalizationTuning, relationship: 'linear' } },
    { value: { ...normalizationTuning, minimumMultiplier: 0 } },
    { value: { ...normalizationTuning, minimumMultiplier: -1 } },
    { value: { ...normalizationTuning, maximumMultiplier: Number.POSITIVE_INFINITY } },
    { value: { ...normalizationTuning, minimumMultiplier: Number.NaN } },
    { value: { ...normalizationTuning, minimumMultiplier: 2 } },
    { value: { ...normalizationTuning, extra: true } },
  ])('returns invalid-tuning without a fallback: $value', ({ value }) => {
    const group = normalizationGroup(1);
    expect(deriveRegionSizeGroup(group, areaMembers(group, [1]), value))
      .toEqual({ status: 'unavailable', group, reason: 'invalid-tuning' });
  });

  it('rejects accessor tuning without reading it', () => {
    const group = normalizationGroup(1);
    const tuning = Object.defineProperty({ ...normalizationTuning }, 'minimumMultiplier', {
      enumerable: true, get: () => { throw new Error('must not read'); },
    });
    expect(deriveRegionSizeGroup(group, areaMembers(group, [1]), tuning))
      .toEqual({ status: 'unavailable', group, reason: 'invalid-tuning' });
  });

  it.each([
    { value: null }, { value: {} }, { value: [] }, { value: new Array(3) },
  ])('rejects absent/malformed/empty/sparse member lists: $value', ({ value }) => {
    const group = normalizationGroup(3);
    expect(deriveRegionSizeGroup(group, value, normalizationTuning))
      .toEqual({ status: 'unavailable', group, reason: 'incomplete-group' });
  });

  it('requires the exact roster, not merely equal counts or loaded subsets', () => {
    const group = normalizationGroup(3);
    const members = areaMembers(group, [1, 2, 3]);
    for (const invalid of [members.slice(0, 2), [...members, members[0]],
      [members[0], members[0], members[2]],
      [members[0], members[1], { ...members[2], regionId: 'foreign' }]]) {
      expect(deriveRegionSizeGroup(group, invalid, normalizationTuning))
        .toEqual({ status: 'unavailable', group, reason: 'incomplete-group' });
    }
  });

  it('rejects valid Venus membership belonging to the other normalization group', () => {
    const group = normalizationGroup(1, 'venus-surface-coastal');
    const members = areaMembers(group, [1]);
    expect(deriveRegionSizeGroup(group, [{ ...members[0], groupId: 'venus-underwater' }], normalizationTuning))
      .toEqual({ status: 'unavailable', group, reason: 'incomplete-group' });
  });

  it('rejects absent identities and malformed array properties without reading accessors', () => {
    const group = normalizationGroup(1);
    const member = areaMembers(group, [1])[0];
    const { regionId: omitted, ...withoutId } = member;
    expect(omitted).toBe(group.regionIds[0]);
    for (const members of [[null], [withoutId],
      Object.defineProperty([member], 'extra', { value: true }),
      Object.defineProperty([member], '0', {
        enumerable: true, get: () => { throw new Error('must not read'); },
      })]) {
      expect(deriveRegionSizeGroup(group, members, normalizationTuning))
        .toEqual({ status: 'unavailable', group, reason: 'incomplete-group' });
    }
  });

  it.each([
    { patch: { mapId: 'other-map' } }, { patch: { planetId: 'venus' } },
    { patch: { groupId: 'venus-underwater' } },
    { patch: { planetId: 'venus', groupId: 'venus-surface-coastal' } },
    { patch: { groupId: 'cloud-sites' } }, { patch: { regionId: '' } },
    { patch: { extra: true } },
  ])('rejects foreign or malformed stable membership: $patch', ({ patch }) => {
    const group = normalizationGroup(1);
    const member = areaMembers(group, [1])[0];
    expect(deriveRegionSizeGroup(group, [{ ...member, ...patch }], normalizationTuning))
      .toEqual({ status: 'unavailable', group, reason: 'incomplete-group' });
  });

  it('rejects hidden, symbol and accessor member fields without invoking getters', () => {
    const group = normalizationGroup(1);
    const member = areaMembers(group, [1])[0];
    for (const invalid of [Object.defineProperty({ ...member }, 'extra', { value: true }),
      { ...member, [Symbol('extra')]: true },
      Object.defineProperty({ ...member }, 'steradians', {
        enumerable: true, get: () => { throw new Error('must not read'); },
      }), Object.defineProperty({ ...member }, 'mapId', {
        enumerable: true, get: () => { throw new Error('must not read'); },
      })]) {
      expect(deriveRegionSizeGroup(group, [invalid], normalizationTuning))
        .toEqual({ status: 'unavailable', group, reason: 'incomplete-group' });
    }
  });

  it.each([undefined, null, '1', 0, -1, Number.NaN, Number.POSITIVE_INFINITY, 4 * Math.PI + 1])
    ('rejects missing or invalid area %s for the entire group', steradians => {
      const group = normalizationGroup(3);
      const members = areaMembers(group, [1, 2, 3]);
      expect(deriveRegionSizeGroup(group, [members[0], { ...members[1], steradians }, members[2]],
        normalizationTuning)).toEqual({ status: 'unavailable', group, reason: 'invalid-area' });
    });

  it('classifies absent area with valid identity as invalid-area', () => {
    const group = normalizationGroup(1);
    const { steradians: omitted, ...identity } = areaMembers(group, [1])[0];
    expect(omitted).toBe(1);
    expect(deriveRegionSizeGroup(group, [identity], normalizationTuning))
      .toEqual({ status: 'unavailable', group, reason: 'invalid-area' });
  });

  it('rejects positive ratio underflow instead of using the sqrt quotient fallback', () => {
    const group = normalizationGroup(3);
    const areas = [Number.MIN_VALUE, 4 * Math.PI, 4 * Math.PI];
    expect(areas[0] / areas[1]).toBe(0);
    expect(Math.sqrt(areas[0]) / Math.sqrt(areas[1])).toBeGreaterThan(0);
    expect(deriveRegionSizeGroup(group, areaMembers(group, areas), normalizationTuning))
      .toEqual({ status: 'unavailable', group, reason: 'unsupported-precision' });
  });

  it('rejects ratio overflow even though a supplied upper clamp would hide it', () => {
    const group = normalizationGroup(3);
    const members = areaMembers(group, [Number.MIN_VALUE, Number.MIN_VALUE, 1]);
    expect(deriveRegionSizeGroup(group, members, normalizationTuning))
      .toEqual({ status: 'unavailable', group, reason: 'unsupported-precision' });
  });

  it.each([[Number.MIN_VALUE, 2 * Number.MIN_VALUE], [Number.MIN_VALUE, 3 * Number.MIN_VALUE],
    [1e-310, 2e-310, 3e-310]])('rejects unresolved subnormal quantiles without false Medium ties: %j', (...areas) => {
    const group = normalizationGroup(areas.length);
    expect(deriveRegionSizeGroup(group, areaMembers(group, areas), normalizationTuning))
      .toEqual({ status: 'unavailable', group, reason: 'unsupported-precision' });
  });

  it('freezes unavailable group copies, with no partial regions or derived defaults', () => {
    const group = normalizationGroup(2);
    const result = deriveRegionSizeGroup(group, [], normalizationTuning);
    expect(result).toEqual({ status: 'unavailable', group, reason: 'incomplete-group' });
    expect(result.group).not.toBe(group);
    expect(result.group.regionIds).not.toBe(group.regionIds);
    for (const value of [result, result.group, result.group.regionIds]) expect(Object.isFrozen(value)).toBe(true);
    expect(Object.isFrozen(group)).toBe(false);
    expect(Object.hasOwn(result, 'regions')).toBe(false);
    expect(Object.hasOwn(result, 'medianSteradians')).toBe(false);
  });
});