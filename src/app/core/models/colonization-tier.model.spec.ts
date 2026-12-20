import { describe, expect, it } from 'vitest';
import type { OrdinaryTierQuery, SettlementTierQuery, SettlementTierResult } from './colonization-tier.model';
import { ordinaryFixture, populationRegionSize, tierFixture } from '../systems/colonization/colonization-population-test-fixtures';

describe('required size-aware tier model contracts', () => {
  it('carries identities and prepared envelopes through numeric and record queries', () => {
    const ordinary: OrdinaryTierQuery = tierFixture;
    const adapter: SettlementTierQuery = { settlement: ordinaryFixture, habitabilityStars: ordinary.habitabilityStars,
      regionSize: populationRegionSize(1, 'mars', ordinaryFixture.regionId) };
    const ready: SettlementTierResult = { status: 'ready', tier: 'pioneer', softCapacity: 0.5,
      capacityFactors: { kind: 'area_scaled', habitabilityStars: 1, perStarCapacity: 0.5,
        sizeMultiplier: 1 }, outputModifier: 1 };
    expect(adapter.regionSize.read.regionId).toBe(ordinaryFixture.regionId);
    expect(ready.capacityFactors).toMatchObject({ kind: 'area_scaled', sizeMultiplier: 1 });
  });
});