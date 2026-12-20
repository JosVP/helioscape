import { describe, expect, it } from 'vitest';
import type { OrdinaryPopulationCapacityQuery, OrdinaryPopulationCapacityResult } from './colonization-population-capacity.model';
import { populationRegionSize } from '../systems/colonization/colonization-population-test-fixtures';

describe('ordinary capacity model contract', () => {
  it('requires identity and a prepared envelope and retains exact factors in ready results', () => {
    const query: OrdinaryPopulationCapacityQuery = { planetId: 'mars', regionId: 'region',
      habitabilityStars: 1, regionSize: populationRegionSize(0.7) };
    const result: OrdinaryPopulationCapacityResult = { status: 'ready', softCapacity: 0.35,
      factors: { kind: 'area_scaled', habitabilityStars: query.habitabilityStars,
        perStarCapacity: 0.5, sizeMultiplier: 0.7 } };
    expect(result.factors).toMatchObject({ kind: 'area_scaled', sizeMultiplier: 0.7 });
    const sizeGate: OrdinaryPopulationCapacityResult = { status: 'approval_required', reason: 'region_size' };
    const sealed: OrdinaryPopulationCapacityResult = { status: 'ready', softCapacity: 250_000,
      factors: { kind: 'sealed_pioneer', capacity: 250_000 } };
    const precisionGate: OrdinaryPopulationCapacityResult = { status: 'rejected', reason: 'arithmetic_precision' };
    expect([sizeGate, sealed, precisionGate].map(value => value.status))
      .toEqual(['approval_required', 'ready', 'rejected']);
  });
});