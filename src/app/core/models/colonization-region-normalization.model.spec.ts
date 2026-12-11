import { describe, expectTypeOf, it } from 'vitest';
import type { ReadyRegionSizeGroup, RegionSizeAreaMember, RegionSizeGroupResult,
  UnavailableRegionSizeGroup } from './colonization-region-normalization.model';
import type { ReadyRegionSizeRead, RegionNormalizationGroup,
  RegionNormalizationMembership, RegionSizeUnavailableReason } from './colonization-region-size.model';

describe('normalization public contracts', () => {
  it('extends the canonical membership with raw steradians', () => {
    expectTypeOf<RegionSizeAreaMember>().toExtend<RegionNormalizationMembership>();
    expectTypeOf<RegionSizeAreaMember['steradians']>().toEqualTypeOf<number>();
  });

  it('discriminates exact ready/unavailable group results', () => {
    expectTypeOf<Extract<RegionSizeGroupResult, { status: 'ready' }>>().toEqualTypeOf<ReadyRegionSizeGroup>();
    expectTypeOf<Extract<RegionSizeGroupResult, { status: 'unavailable' }>>()
      .toEqualTypeOf<UnavailableRegionSizeGroup>();
    expectTypeOf<ReadyRegionSizeGroup['regions']>().toEqualTypeOf<readonly ReadyRegionSizeRead[]>();
    expectTypeOf<ReadyRegionSizeGroup['group']>().toEqualTypeOf<RegionNormalizationGroup>();
    expectTypeOf<UnavailableRegionSizeGroup['reason']>().toEqualTypeOf<RegionSizeUnavailableReason>();
    expectTypeOf<ReadyRegionSizeGroup['medianSteradians']>().toEqualTypeOf<number>();
    expectTypeOf<ReadyRegionSizeGroup['lowerCutSteradians']>().toEqualTypeOf<number>();
    expectTypeOf<ReadyRegionSizeGroup['upperCutSteradians']>().toEqualTypeOf<number>();
  });
});