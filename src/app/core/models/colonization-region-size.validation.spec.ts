import { describe, expect, it } from 'vitest';
import type { RegionNormalizationRoster, RegionSizeRead, RegionSizeTuning } from './colonization-region-size.model';
import { isRegionNormalizationGroup, isRegionNormalizationGroupId, isRegionNormalizationMembership,
  isRegionNormalizationRoster, isRegionSizeRead, isRegionSizeSteradians,
  isRegionSizeTuning } from './colonization-region-size.validation';

// Complete synthetic ordinary identities only; no geometry, eligibility or founding authority.
const membership = { mapId: 'synthetic-map', planetId: 'mars', regionId: 'a',
  groupId: 'mars-surface-coastal' } as const;
const group = { id: membership.groupId, mapId: membership.mapId, planetId: membership.planetId,
  regionIds: ['a', 'b'] } as const;
const roster: RegionNormalizationRoster = { mapId: membership.mapId, planetId: membership.planetId,
  ordinaryRegionIds: ['a', 'b'], groups: [group], memberships: [membership, { ...membership, regionId: 'b' }] };
const tuning: RegionSizeTuning = { relationship: 'square-root', minimumMultiplier: 0.7, maximumMultiplier: 1.5 };
const ready: RegionSizeRead = { ...membership, status: 'ready', steradians: 0.1,
  medianSteradians: 0.2, multiplier: Math.sqrt(0.5), category: 'small' };
const unavailable: RegionSizeRead = { ...membership, status: 'unavailable', reason: 'incomplete-group' };

function hostile(source: object, key: string, enumerable = true): object {
  const result = { ...source };
  Object.defineProperty(result, key, { enumerable, get: (): never => { throw new Error('Getter executed'); } });
  return result;
}

describe('required region size tuning', () => {
  it('accepts provisional/editable positive ordered clamps, including equal bounds', () => {
    expect(isRegionSizeTuning(tuning)).toBe(true);
    expect(isRegionSizeTuning({ ...tuning, minimumMultiplier: 0.6, maximumMultiplier: 1.8 })).toBe(true);
    expect(isRegionSizeTuning({ ...tuning, minimumMultiplier: 1, maximumMultiplier: 1 })).toBe(true);
  });
  it.each([0, -1, NaN, Infinity, -Infinity, '0.7', null, undefined])('rejects invalid clamp %s', value => {
    expect(isRegionSizeTuning({ ...tuning, minimumMultiplier: value })).toBe(false);
    expect(isRegionSizeTuning({ ...tuning, maximumMultiplier: value })).toBe(false);
  });
  it('rejects missing fields, other relationships, reversed clamps and reference areas', () => {
    for (const value of [{ relationship: 'square-root', minimumMultiplier: 0.7 },
      { ...tuning, relationship: 'linear' }, { ...tuning, minimumMultiplier: 1.6 },
      { ...tuning, referenceAreas: {} }, { ...tuning, defaultMultiplier: 1 },
    ]) expect(isRegionSizeTuning(value)).toBe(false);
  });
});

describe('stable ordinary normalization identities and complete roster', () => {
  it('accepts coherent Mars and separately normalized Venus groups', () => {
    expect(isRegionNormalizationMembership(membership)).toBe(true);
    expect(isRegionNormalizationGroup(group)).toBe(true);
    expect(isRegionNormalizationRoster(roster)).toBe(true);
    const venus = { ...roster, planetId: 'venus',
      groups: [
        { ...group, planetId: 'venus', id: 'venus-surface-coastal', regionIds: ['a'] },
        { ...group, planetId: 'venus', id: 'venus-underwater', regionIds: ['b'] },
      ], memberships: [
        { ...membership, planetId: 'venus', groupId: 'venus-surface-coastal' },
        { ...membership, planetId: 'venus', regionId: 'b', groupId: 'venus-underwater' },
      ] };
    expect(isRegionNormalizationRoster(venus)).toBe(true);
    expect(isRegionNormalizationRoster({ ...venus,
      memberships: [venus.memberships[0], { ...venus.memberships[1], groupId: 'venus-surface-coastal' }] })).toBe(false);
  });
  it('rejects foreign/unsupported groups and nonordinary identities', () => {
    for (const groupId of ['cloud', 'terminator', 'outpost', 'mars-underwater', '', null]) {
      expect(isRegionNormalizationGroupId(groupId)).toBe(false);
      expect(isRegionNormalizationMembership({ ...membership, groupId })).toBe(false);
    }
    expect(isRegionNormalizationMembership({ ...membership, groupId: 'venus-underwater' })).toBe(false);
    expect(isRegionNormalizationGroup({ ...group, planetId: 'earth' })).toBe(false);
    expect(isRegionNormalizationMembership({ ...membership, regionId: ' ' })).toBe(false);
  });
  it('requires a distinct complete ordinary roster, exact partition and one membership each', () => {
    for (const patch of [
      { ordinaryRegionIds: [] }, { ordinaryRegionIds: ['a', 'a'] }, { ordinaryRegionIds: ['a', 'b', 'c'] },
      { ordinaryRegionIds: ['a'] }, { groups: [] }, { groups: [group, group] },
      { groups: [{ ...group, regionIds: ['a'] }] }, { groups: [{ ...group, regionIds: ['a', 'b', 'c'] }] },
      { groups: [{ ...group, regionIds: ['a', 'a'] }] }, { groups: [{ ...group, regionIds: [] }] },
      { memberships: [membership] }, { memberships: [membership, membership] },
      { memberships: [membership, { ...membership, regionId: 'c' }] },
      { memberships: [membership, { ...membership, regionId: 'b', mapId: 'foreign' }] },
      { groups: [{ ...group, mapId: 'foreign' }] },
      { groups: [{ ...group, planetId: 'venus', id: 'venus-underwater' }] },
    ]) expect(isRegionNormalizationRoster({ ...roster, ...patch })).toBe(false);
  });
  it('does not treat selected geometry, current category or eligibility as completeness', () => {
    const { ordinaryRegionIds: _ids, ...missing } = roster;
    expect(isRegionNormalizationRoster(missing)).toBe(false);
    for (const patch of [{ boundaries: [] }, { eligibleRegionIds: ['a'] }, { selectedRegionIds: ['a'] },
      { complete: true }, { currentCategory: 'surface' },
    ]) expect(isRegionNormalizationRoster({ ...roster, ...patch })).toBe(false);
    expect(isRegionNormalizationMembership({ ...membership, eligible: true })).toBe(false);
  });
  it('accepts reordered full rosters without mutation and rejects sparse arrays', () => {
    const frozen = Object.freeze({ ...roster, ordinaryRegionIds: Object.freeze(['b', 'a']),
      memberships: Object.freeze([...roster.memberships].reverse()) });
    const before = structuredClone(frozen);
    expect(isRegionNormalizationRoster(frozen)).toBe(true);
    expect(frozen).toEqual(before);
    for (const key of ['ordinaryRegionIds', 'groups', 'memberships']) {
      expect(isRegionNormalizationRoster({ ...roster, [key]: new Array(2) })).toBe(false);
    }
  });
});

describe('strict descriptive ready/unavailable size reads', () => {
  it('accepts positive unrounded areas and explicit unavailability without fallback facts', () => {
    expect(isRegionSizeRead(ready)).toBe(true);
    expect(isRegionSizeRead({ ...ready, steradians: Number.MIN_VALUE })).toBe(true);
    for (const reason of ['missing-geometry', 'incomplete-group', 'absent-authority',
      'invalid-geometry', 'invalid-area', 'unsupported-precision', 'invalid-tuning']) {
      expect(isRegionSizeRead({ ...unavailable, reason })).toBe(true);
    }
    expect(isRegionSizeRead({ ...unavailable, multiplier: 1 })).toBe(false);
    expect(isRegionSizeRead({ ...unavailable, reason: 'unknown' })).toBe(false);
    expect(isRegionSizeRead({ ...ready, reason: 'absent-authority' })).toBe(false);
  });
  it('rejects invalid areas/medians/multipliers, unknown categories and incoherent identity', () => {
    for (const value of [0, -1, NaN, Infinity, -Infinity, null, undefined, '1']) {
      expect(isRegionSizeSteradians(value)).toBe(false);
      for (const key of ['steradians', 'medianSteradians', 'multiplier']) {
        expect(isRegionSizeRead({ ...ready, [key]: value })).toBe(false);
      }
    }
    expect(isRegionSizeSteradians(4 * Math.PI)).toBe(true);
    expect(isRegionSizeRead({ ...ready, steradians: 4 * Math.PI + 1 })).toBe(false);
    expect(isRegionSizeRead({ ...ready, medianSteradians: 4 * Math.PI + 1 })).toBe(false);
    expect(isRegionSizeRead({ ...ready, category: 'huge' })).toBe(false);
    expect(isRegionSizeRead({ ...ready, planetId: 'venus' })).toBe(false);
    expect(isRegionSizeRead({ ...ready, mapId: '' })).toBe(false);
    expect(isRegionSizeRead({ ...ready, eligible: true })).toBe(false);
    expect(isRegionSizeRead({ ...ready, status: 'rejected' })).toBe(false);
  });
  it('requires every identity/read field and rejects hostile descriptors without access', () => {
    for (const key of Object.keys(ready)) {
      const missing: Record<string, unknown> = { ...ready };
      delete missing[key];
      expect(isRegionSizeRead(missing)).toBe(false);
      expect(isRegionSizeRead(hostile(ready, key))).toBe(false);
    }
    for (const [value, guard] of [[tuning, isRegionSizeTuning], [group, isRegionNormalizationGroup],
      [membership, isRegionNormalizationMembership], [roster, isRegionNormalizationRoster]] as const) {
      for (const key of Object.keys(value)) expect(guard(hostile(value, key))).toBe(false);
      expect(guard({ ...value, [Symbol('hidden')]: 1 })).toBe(false);
      expect(guard(hostile(value, 'hidden', false))).toBe(false);
    }
    for (const value of [null, undefined, [], {}, 1, 'size', new Date()]) {
      for (const guard of [isRegionSizeTuning, isRegionNormalizationGroup,
        isRegionNormalizationMembership, isRegionNormalizationRoster, isRegionSizeRead]) {
        expect(guard(value)).toBe(false);
      }
    }
  });
});