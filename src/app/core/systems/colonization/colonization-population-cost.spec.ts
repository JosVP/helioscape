import { describe, expect, it } from 'vitest';
import type { ColonizationPopulationCostQuery } from '../../models/colonization-population-cost.model';
import {
  getSecondaryActivationBenchmark, quoteColonyPopulationCost,
} from './colonization-population-cost';

const tuning = {
  firstYearTonnesPerResident: { food: 0.4, minerals: 1, components: 0.3 },
  tierCostMultipliers: { pioneer: 1, established: 1.3, developed: 1.7, highly_developed: 2.2 },
} as const;
const conversions = {
  foodTonnesPerCommonOre: 100_000, mineralsTonnesPerCommonOre: 36_000,
  componentsTonnesPerCommonOre: 6_000, foodPolarVolatilesFractionBeforeFusionDrives: 0.05,
  foodPolarVolatilesFractionAfterFusionDrives: 0.005,
} as const;

function query(overrides: Partial<ColonizationPopulationCostQuery> = {}): ColonizationPopulationCostQuery {
  return { kind: 'population_investment', residentCount: 10_000, settlementTier: 'developed',
    localReserves: { food: 0, minerals: 0, components: 0 }, supportTuning: tuning,
    importConversions: conversions, fusionDrivesUnlocked: false, ...overrides };
}

describe('quoteColonyPopulationCost', () => {
  it('uses the documented ceil convention for an odd secondary benchmark', () => {
    expect(getSecondaryActivationBenchmark(9)).toBe(5);
  });

  it('rounds each material total once, uses local reserves first and prices only the shortfall', () => {
    const result = quoteColonyPopulationCost(query({
      localReserves: { food: 20, minerals: 5_000, components: 1_000 },
    }));
    expect(result).toMatchObject({
      status: 'ready',
      totalTonnes: { food: 6_800, minerals: 17_000, components: 5_100 },
      localTonnes: { food: 20, minerals: 5_000, components: 1_000 },
      importTonnes: { food: 6_780, minerals: 12_000, components: 4_100 },
      mercuryCost: { commonOre: 2, rareMetals: 0, polarVolatiles: 1 },
    });
  });

  it('uses reserves only when they cover the full invoice', () => {
    const result = quoteColonyPopulationCost(query({
      localReserves: { food: 6_800, minerals: 17_000, components: 5_100 },
    }));
    expect(result).toMatchObject({ status: 'ready',
      importTonnes: { food: 0, minerals: 0, components: 0 },
      mercuryCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 } });
  });

  it('prices secondary activation on half the primary benchmark with no food or tier surcharge', () => {
    const result = quoteColonyPopulationCost(query({ kind: 'secondary_activation',
      residentCount: 50_000, settlementTier: 'highly_developed' }));
    expect(result).toMatchObject({
      status: 'ready',
      totalTonnes: { food: 0, minerals: 50_000, components: 15_000 },
      importTonnes: { food: 0, minerals: 50_000, components: 15_000 },
      mercuryCost: { commonOre: 4, rareMetals: 0, polarVolatiles: 0 },
    });
  });

  it('rejects invalid quote envelopes and fractional local stock', () => {
    expect(quoteColonyPopulationCost(null)).toMatchObject({ status: 'rejected', reason: 'invalid_input' });
    expect(quoteColonyPopulationCost(query({
      localReserves: { food: 0.5, minerals: 0, components: 0 },
    }))).toMatchObject({ status: 'rejected', reason: 'invalid_input' });
    expect(quoteColonyPopulationCost(query({
      localReserves: { food: 0, minerals: -1, components: 0 },
    }))).toMatchObject({ status: 'rejected', reason: 'invalid_input' });
  });
});
