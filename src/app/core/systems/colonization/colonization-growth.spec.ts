import { describe, expect, it } from 'vitest';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationSharedData,
} from '@app/core/models';
import {
  getAnnualGrowthRate, getDiminishingReturns, getGrowthEase, getPopulationDevelopmentStage,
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

    expect(getAnnualGrowthRate(2_000_000, 1, tuning.developmentStages[3], tuning)).toBeGreaterThan(0);
  });

  it('makes Habitability raise ease, density relief, and annual growth', () => {
    const stage = tuning.developmentStages[1];
    expect(getGrowthEase(5, stage, tuning)).toBeGreaterThan(getGrowthEase(1, stage, tuning));
    expect(getDiminishingReturns(1_000_000, 5, tuning))
      .toBeGreaterThan(getDiminishingReturns(1_000_000, 1, tuning));
    expect(getAnnualGrowthRate(1_000_000, 5, stage, tuning))
      .toBeGreaterThan(getAnnualGrowthRate(1_000_000, 1, stage, tuning));
    expect(getGrowthEase(100, stage, tuning)).toBe(tuning.growth.maximumGrowthEase);
  });

  it.each([
    [0, 'pioneer'],
    [100_000, 'established'],
    [500_000, 'developed'],
    [2_000_000, 'highly_developed'],
  ] as const)('derives presentation stage at %i population',
    (population, expected) => {
      expect(getPopulationDevelopmentStage(population, tuning.developmentStages)).toBe(expected);
    });
});
