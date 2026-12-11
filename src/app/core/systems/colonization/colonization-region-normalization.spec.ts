import { describe, expect, it } from 'vitest';
import { isRegionSizeRead } from '../../models/colonization-region-size.validation';
import { areaMembers, expectReady, normalizationGroup, normalizationTuning,
  readyGroup } from './colonization-region-normalization.spec-fixtures';

describe('deriveRegionSizeGroup mathematics', () => {
  it('uses the odd raw median and linear terciles, not square-root quantiles', () => {
    const result = readyGroup([1, 4, 9]);
    expect(result.medianSteradians).toBe(4);
    expect(result.lowerCutSteradians).toBe(3);
    expect(result.upperCutSteradians).toBeCloseTo(17 / 3, 14);
    expect(result.regions.map(region => region.category)).toEqual(['small', 'medium', 'large']);
    expect(result.regions.map(region => region.multiplier)).toEqual([0.7, 1, 1.5]);
    expect(result.regions.every(isRegionSizeRead)).toBe(true);
  });

  it('uses the mean of the two middle raw areas for even groups', () => {
    const result = readyGroup([1, 2, 8, 10]);
    expect(result.medianSteradians).toBe(5);
    expect(result.lowerCutSteradians).toBe(2);
    expect(result.upperCutSteradians).toBe(8);
    expect(result.regions.map(region => region.category)).toEqual(['small', 'medium', 'medium', 'large']);
  });

  it('keeps Mars, Venus surface/coastal and Venus underwater references separate', () => {
    const mars = readyGroup([1, 2, 3]);
    const surface = readyGroup([2, 4, 6], normalizationTuning, 'venus-surface-coastal');
    const water = readyGroup([3, 6, 9], normalizationTuning, 'venus-underwater');
    expect([mars, surface, water].map(result => result.medianSteradians)).toEqual([2, 4, 6]);
    for (const result of [mars, surface, water]) {
      expect(result.regions.every(region => region.groupId === result.group.id
        && region.planetId === result.group.planetId)).toBe(true);
      expect(result.regions[1].multiplier).toBe(1);
    }
  });

  it.each([1, 2, 3, 7])('makes all %s equal members Medium', count => {
    const result = readyGroup(Array.from({ length: count }, () => 2));
    expect(result.medianSteradians).toBe(2);
    expect(result.regions.every(region => region.category === 'medium' && region.multiplier === 1)).toBe(true);
  });

  it('gives two unequal members Small/Large', () => {
    const result = readyGroup([1, 4]);
    expect(result.medianSteradians).toBe(2.5);
    expect(result.regions.map(region => region.category)).toEqual(['small', 'large']);
  });

  it('keeps cut equality and ties Medium, even when categories are absent', () => {
    expect(readyGroup([1, 1, 1, 2]).regions.map(region => region.category))
      .toEqual(['medium', 'medium', 'medium', 'large']);
    expect(readyGroup([1, 2, 2, 2]).regions.map(region => region.category))
      .toEqual(['small', 'medium', 'medium', 'medium']);
    expect(readyGroup([1, 1, 1, 1, 2, 2, 2]).regions.map(region => region.category))
      .toEqual(Array.from({ length: 7 }, () => 'medium'));
  });

  it.each([1, 1e-200])('uses relative-only tie precision at magnitude %s', scale => {
    const within = readyGroup([scale, scale * (1 + 8 * Number.EPSILON), scale * (1 + 16 * Number.EPSILON)]);
    expect(within.regions.every(region => region.category === 'medium')).toBe(true);
    expect(readyGroup([scale, scale * 2]).regions.map(region => region.category)).toEqual(['small', 'large']);
  });

  it('does not merge differences outside the documented comparison precision', () => {
    const result = readyGroup([1, 1 + 1024 * Number.EPSILON]);
    expect(result.regions.map(region => region.category)).toEqual(['small', 'large']);
  });

  it('clamps only multipliers, leaving raw categories and cuts intact', () => {
    const areas = [0.01, 0.04, 0.09, 1, 4, 9, 12];
    const result = readyGroup(areas);
    expect(result.regions.slice(0, 3).map(region => region.multiplier)).toEqual([0.7, 0.7, 0.7]);
    expect(result.regions.slice(0, 3).map(region => region.category)).toEqual(['small', 'small', 'medium']);
    expect(result.regions.slice(4).map(region => region.multiplier)).toEqual([1.5, 1.5, 1.5]);
    expect(result.regions.slice(4).map(region => region.category)).toEqual(['medium', 'large', 'large']);
    const fixed = readyGroup(areas, { relationship: 'square-root', minimumMultiplier: 1.2, maximumMultiplier: 1.2 });
    expect(fixed.regions.every(region => region.multiplier === 1.2)).toBe(true);
    expect(fixed.regions.map(region => region.category)).toEqual(result.regions.map(region => region.category));
  });

  it('keeps equal-area categories stable when member and roster order change', () => {
    const group = normalizationGroup(7);
    const members = areaMembers(group, [1, 1, 2, 3, 4, 4, 5]);
    const original = expectReady(group, members);
    const reordered = expectReady({ ...group, regionIds: [...group.regionIds].reverse() }, [...members].reverse());
    expect(reordered.medianSteradians).toBe(original.medianSteradians);
    expect(reordered.lowerCutSteradians).toBe(original.lowerCutSteradians);
    expect(reordered.upperCutSteradians).toBe(original.upperCutSteradians);
    expect(reordered.regions).toEqual([...original.regions].reverse());
    expect(original.regions[0].category).toBe(original.regions[1].category);
    expect(original.regions[4].category).toBe(original.regions[5].category);
  });

  it('cancels a common radius-squared factor and preserves tiny raw areas', () => {
    const areas = [0.01, 0.04, 0.09];
    const original = readyGroup(areas);
    for (const scale of [100, 1e-200]) {
      const scaled = readyGroup(areas.map(area => area * scale));
      expect(scaled.medianSteradians / scale).toBeCloseTo(original.medianSteradians, 14);
      scaled.regions.forEach((region, index) => {
        expect(region.multiplier).toBeCloseTo(original.regions[index].multiplier, 14);
        expect(region.category).toBe(original.regions[index].category);
      });
    }
  });

  it('accepts whole-sphere areas and representable subnormal equal areas', () => {
    expect(readyGroup([4 * Math.PI]).medianSteradians).toBe(4 * Math.PI);
    expect(readyGroup([Number.MIN_VALUE, Number.MIN_VALUE]).medianSteradians).toBe(Number.MIN_VALUE);
  });

  it('deep freezes detached results without freezing or mutating inputs', () => {
    const group = normalizationGroup(3);
    const members = areaMembers(group, [9, 1, 4]);
    const tuning = { ...normalizationTuning };
    const before = structuredClone({ group, members, tuning });
    const result = expectReady(group, members, tuning);
    expect({ group, members, tuning }).toEqual(before);
    expect(result.group).not.toBe(group);
    expect(result.group.regionIds).not.toBe(group.regionIds);
    expect(result.regions[0]).not.toBe(members[0]);
    for (const value of [result, result.group, result.group.regionIds, result.regions, ...result.regions]) {
      expect(Object.isFrozen(value)).toBe(true);
    }
    for (const value of [group, group.regionIds, members, ...members, tuning]) expect(Object.isFrozen(value)).toBe(false);
    members.pop();
    tuning.minimumMultiplier = 0.2;
    expect(result.regions).toHaveLength(3);
    expect(result.regions[1].multiplier).toBe(0.7);
    expect(Reflect.set(result.group.regionIds, '0', 'changed')).toBe(false);
    expect(Reflect.set(result.regions[0], 'steradians', 2)).toBe(false);
  });
});