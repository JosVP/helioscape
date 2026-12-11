import { describe, expect, it } from 'vitest';
import type { OrdinaryPopulationCapacityQuery, OrdinaryPopulationCapacityResult } from './colonization-population-capacity.model';
import { populationRegionSize } from '../systems/colonization/colonization-population-test-fixtures';

describe('ordinary capacity model contract', () => {
  it('requires identity and a prepared envelope and retains exact factors in ready results', () => {
    const query: OrdinaryPopulationCapacityQuery = { planetId: 'mars', regionId: 'region',
      habitabilityStars: 1, regionSize: populationRegionSize(0.7) };
    const result: OrdinaryPopulationCapacityResult = { status: 'ready', softCapacity: 0.35,
      factors: { habitabilityStars: query.habitabilityStars, perStarCapacity: 0.5, sizeMultiplier: 0.7 } };
    expect(result.factors.sizeMultiplier).toBe(0.7);
    const sizeGate: OrdinaryPopulationCapacityResult = { status: 'approval_required', reason: 'region_size' };
    const zeroGate: OrdinaryPopulationCapacityResult = { status: 'approval_required', reason: 'zero_star_size_policy' };
    const precisionGate: OrdinaryPopulationCapacityResult = { status: 'rejected', reason: 'arithmetic_precision' };
    expect([sizeGate, zeroGate, precisionGate].every(value => ['approval_required', 'rejected'].includes(value.status))).toBe(true);
  });
});