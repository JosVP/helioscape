import { describe, expect, it } from 'vitest';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationSharedData, SettlementDevelopmentStage, SettlementState,
} from '@app/core/models';
import {
  getAnnualGrowthRate, getDevelopmentStage, getDiminishingReturns, getGrowthEase,
  getSettlementPopulationAtYear,
} from './colonization-growth';

const tuning = sharedJson as unknown as ColonizationSharedData;

describe('colonization growth curves', () => {
  it('keeps density pressure monotonic and strictly above zero without a cap', () => {
    const populations = [0, 10_000, 100_000, 1_000_000, 10_000_000];
    const factors = populations.map((population) =>
      getDiminishingReturns(population, 2, tuning));
    expect(factors[0]).toBe(1);
    expect(factors.every((value) => value > 0 && value <= 1)).toBe(true);
    expect(factors).toEqual([...factors].sort((left, right) => right - left));

    const settlement = makeSettlement(2_000_000, 'highly_developed', 3);
    const later = getSettlementPopulationAtYear(settlement, 3033,
      { phaseId: 'test', mineralsStars: 1, fertilityStars: 1, livabilityStars: 1,
        biome: 'test', surfaceState: 'land', flags: [] }, tuning);
    expect(later).toBeGreaterThan(settlement.population);
  });

  it('makes Livability raise ease, density relief, and annual growth', () => {
    const stage = tuning.developmentStages[1];
    expect(getGrowthEase(5, stage, tuning)).toBeGreaterThan(getGrowthEase(1, stage, tuning));
    expect(getDiminishingReturns(1_000_000, 5, tuning))
      .toBeGreaterThan(getDiminishingReturns(1_000_000, 1, tuning));
    expect(getAnnualGrowthRate(1_000_000, 5, stage, tuning))
      .toBeGreaterThan(getAnnualGrowthRate(1_000_000, 1, stage, tuning));
    expect(getGrowthEase(100, stage, tuning)).toBe(tuning.growth.maximumGrowthEase);
  });

  it.each([
    [0, 0, 'pioneer'],
    [100_000, 0, 'pioneer'],
    [100_000, 1, 'established'],
    [500_000, 1, 'established'],
    [500_000, 2, 'developed'],
    [2_000_000, 2, 'developed'],
    [2_000_000, 3, 'highly_developed'],
  ] as const)('derives stage at %i population and %i investments',
    (population, investments, expected) => {
      expect(getDevelopmentStage(population, investments, tuning.developmentStages)).toBe(expected);
    });
});

function makeSettlement(population: number, developmentStage: SettlementDevelopmentStage,
  completedDevelopmentInvestments: number): SettlementState {
  return { id: 'city', name: 'City', planetId: 'mars', regionId: 'mars_elysium',
    plannedRegionId: null, type: 'surface', foundedYear: 2033, population,
    growthAnchorPopulation: population, growthAnchorYear: 2033, developmentStage,
    completedDevelopmentInvestments,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    identityTags: [], isCapital: true, cloudCityState: null, transitionState: null };
}
