import { describe, expect, it } from 'vitest';
import type { NaturalGrowthProposal, NaturalGrowthQuery } from '../../models/colonization-natural-growth.model';
import { getCloudNaturalGrowthIncrement, getNaturalGrowthIncrement,
  getTerminatorNaturalGrowthIncrement } from './colonization-natural-growth';
import { authoredPopulationTuning, growthFixture,
  naturalGrowthFixture, populationRegionSize } from './colonization-population-test-fixtures';

function proposal(input: NaturalGrowthQuery): NaturalGrowthProposal {
  const result = getNaturalGrowthIncrement(input);
  expect(result.status).toBe('proposed');
  if (result.status !== 'proposed') throw new Error('Expected pure proposal');
  return result;
}

describe('Plan10-C prepared fractional one-year natural growth', () => {
  it('uses the authored three-field tuning and square-root shared-capacity pressure', () => {
    expect(naturalGrowthFixture).toEqual({ baseAnnualGrowthRate: 0.005,
      baseGrowthEase: 0.65, habitabilityEasePerStar: 0.1 });
    const expectedRate = 0.005 * (0.65 + 3 * 0.1) / (1 + Math.sqrt(100_000 / 2_250_000));
    expect(getNaturalGrowthIncrement(growthFixture)).toEqual({ status: 'proposed',
      increment: 100_000 * expectedRate, annualGrowthRate: expectedRate, softCapacity: 2_250_000 });
    expect(Number.isInteger(proposal(growthFixture).increment)).toBe(false);
  });

  it('uses fixed three-star cloud pressure and rejects reservations above hard capacity', () => {
    const query = { kind: 'cloud' as const, population: 500_000, incomingResidents: 20_000,
      hardCapacity: 973_750, growthTuning: naturalGrowthFixture };
    const rate = 0.005 * (0.65 + 3 * 0.1) / (1 + Math.sqrt(query.population / query.hardCapacity));
    expect(getCloudNaturalGrowthIncrement(query)).toEqual({ status: 'proposed',
      increment: query.population * rate, annualGrowthRate: rate, hardCapacity: query.hardCapacity });
    expect(getCloudNaturalGrowthIncrement({ ...query, incomingResidents: 473_751 }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(getCloudNaturalGrowthIncrement({ ...query, extra: true }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('uses completed Terminator beds for pressure and rejects reservations beyond them', () => {
    const query = { kind: 'terminator' as const, population: 200_000, incomingResidents: 100_000,
      capacity: 600_000, growthTuning: naturalGrowthFixture };
    const rate = 0.005 * (0.65 + 3 * 0.1) / (1 + Math.sqrt(query.population / query.capacity));
    expect(getTerminatorNaturalGrowthIncrement(query)).toEqual({ status: 'proposed',
      increment: query.population * rate, annualGrowthRate: rate, capacity: query.capacity });
    expect(getTerminatorNaturalGrowthIncrement({ ...query, incomingResidents: 400_001 }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(getTerminatorNaturalGrowthIncrement({ ...query, capacity: 0 }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('all ordinary focuses are neutral, including poor Habitability agriculture', () => {
    for (const habitabilityStars of [1, 3, 5]) {
      const expected = proposal({ ...growthFixture, habitabilityStars });
      for (const primaryFocus of ['agriculture', 'mining', 'city'] as const) {
        expect(proposal({ ...growthFixture, habitabilityStars, primaryFocus })).toEqual(expected);
      }
    }
    expect(proposal({ ...growthFixture, habitabilityStars: 1 }).softCapacity).toBe(750_000);
    // Fertility is a production trait, not a growth-query input or fertility fallback.
    expect(getNaturalGrowthIncrement({ ...growthFixture, habitabilityStars: 1, fertilityStars: 5 }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('size changes capacity pressure once, never directly multiplies the rate', () => {
    let previousRate = 0;
    for (const multiplier of [0.7, 1, 1.5]) {
      const result = proposal({ ...growthFixture, regionSize: populationRegionSize(multiplier) });
      const capacity = 750_000 * multiplier * 3;
      expect(result.softCapacity).toBe(capacity);
      expect(result.annualGrowthRate).toBe(0.005 * (0.65 + 3 * 0.1)
        / (1 + Math.sqrt(growthFixture.population / capacity)));
      expect(result.annualGrowthRate).toBeGreaterThan(previousRate);
      previousRate = result.annualGrowthRate;
    }
    const atCapacity = [0.7, 1, 1.5].map(multiplier => proposal({ ...growthFixture,
      regionSize: populationRegionSize(multiplier), population: 750_000 * multiplier * 3 }));
    const expectedRate = 0.005 * (0.65 + 3 * 0.1) / 2;
    expect(atCapacity.map(result => result.annualGrowthRate)).toEqual([expectedRate, expectedRate, expectedRate]);
  });

  it('retains positive growth below, at and beyond capacity without a hard cap', () => {
    for (const multiplier of [0.7, 1, 1.5]) {
      const capacity = 750_000 * multiplier * 3;
      let previousRate = Infinity;
      for (const population of [capacity - 1, capacity, capacity + 1, capacity * 10]) {
        const result = proposal({ ...growthFixture, population, regionSize: populationRegionSize(multiplier) });
        expect(result.increment).toBeGreaterThan(0);
        expect(result.annualGrowthRate).toBeLessThan(previousRate);
        previousRate = result.annualGrowthRate;
      }
    }
  });

  it('zero residents produce zero; small positive proposals are neither floored nor forced to one', () => {
    expect(proposal({ ...growthFixture, population: 0 }).increment).toBe(0);
    for (const population of [1, 2, 10]) {
      const result = proposal({ ...growthFixture, population });
      expect(result.increment).toBeGreaterThan(0);
      expect(result.increment).toBeLessThan(1);
      expect(result.increment).toBe(population * result.annualGrowthRate);
    }
    const tiny = proposal({ ...growthFixture, population: 1,
      growthTuning: { ...naturalGrowthFixture, baseAnnualGrowthRate: 1e-200 } });
    expect(tiny.increment).toBeGreaterThan(0);
    expect(tiny.increment).toBeLessThan(1e-200);
  });

  it('uses only current stars for trait changes and never mutates caller facts', () => {
    const input = structuredClone(growthFixture);
    const before = structuredClone(input);
    const first = proposal(input);
    const nextPopulation = input.population + Math.floor(first.increment);
    expect(proposal({ ...input, population: nextPopulation }).increment).toBeGreaterThan(first.increment);
    const improved = proposal({ ...input, habitabilityStars: 5 });
    expect(improved.increment).toBeGreaterThan(proposal({ ...input, habitabilityStars: 1 }).increment);
    expect(proposal({ ...input, habitabilityStars: 3 })).toEqual(first);
    expect(input).toEqual(before);
    expect(getNaturalGrowthIncrement(Object.freeze(input))).toEqual(getNaturalGrowthIncrement(before));
    for (const patch of [{ foundedYear: 0 }, { targetYear: 100 }, { forecastHabitabilityStars: 5 },
      { fundingConfirmed: false }, { birthCost: 1 }, { roleModifier: 1 }]) {
      expect(getNaturalGrowthIncrement({ ...input, ...patch })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('gates missing/null tuning and unavailable positive-star size; zero-star capacity is fixed', () => {
    const { populationTuning, growthTuning, ...withoutTuning } = growthFixture;
    expect(populationTuning).toBeDefined();
    expect(growthTuning).toBeDefined();
    expect(getNaturalGrowthIncrement(withoutTuning)).toEqual({ status: 'approval_required', reason: 'population_tuning' });
    for (const patch of [{ populationTuning: null }, { growthTuning: null }]) {
      expect(getNaturalGrowthIncrement({ ...growthFixture, ...patch })).toEqual({ status: 'approval_required',
        reason: 'populationTuning' in patch ? 'population_tuning' : 'natural_growth_tuning' });
    }
    expect(getNaturalGrowthIncrement({ ...withoutTuning, populationTuning }))
      .toEqual({ status: 'approval_required', reason: 'natural_growth_tuning' });
    for (const population of [0, 1, 100_000]) {
      expect(getNaturalGrowthIncrement({ ...growthFixture, population, habitabilityStars: 0 }))
        .toMatchObject({ status: 'proposed', softCapacity: 250_000 });
    }
    const regionSize = { purpose: 'real-map-unavailable', read: { status: 'unavailable', mapId: 'real',
      planetId: 'mars', regionId: 'region', groupId: 'mars-surface-coastal', reason: 'absent-authority' } };
    expect(getNaturalGrowthIncrement({ ...growthFixture, regionSize }))
      .toEqual({ status: 'approval_required', reason: 'region_size' });
    expect(getNaturalGrowthIncrement({ ...growthFixture, habitabilityStars: 0, regionSize }))
      .toMatchObject({ status: 'proposed', softCapacity: 250_000 });
  });

  it('rejects unsupported special environments rather than borrowing ordinary growth', () => {
    for (const kind of ['cloud', 'terminator', 'outpost', 'underwater']) {
      expect(getNaturalGrowthIncrement({ ...growthFixture, kind }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('distinguishes nonfinite growth intermediates from positive underflow', () => {
    for (const { growthTuning, reason } of [
      { growthTuning: { ...naturalGrowthFixture, baseAnnualGrowthRate: Number.MAX_VALUE }, reason: 'arithmetic_overflow' },
      { growthTuning: { baseAnnualGrowthRate: Number.MAX_VALUE, baseGrowthEase: 2, habitabilityEasePerStar: 0 }, reason: 'arithmetic_overflow' },
      { growthTuning: { ...naturalGrowthFixture, habitabilityEasePerStar: Number.MAX_VALUE }, reason: 'arithmetic_overflow' },
      { growthTuning: { baseAnnualGrowthRate: Number.MIN_VALUE, baseGrowthEase: Number.MIN_VALUE, habitabilityEasePerStar: 0 }, reason: 'arithmetic_precision' },
    ]) {
      expect(getNaturalGrowthIncrement({ ...growthFixture, growthTuning }))
        .toEqual({ status: 'rejected', reason });
    }
    expect(getNaturalGrowthIncrement({ ...growthFixture, population: Number.MAX_SAFE_INTEGER,
      growthTuning: { baseAnnualGrowthRate: Number.MIN_VALUE, baseGrowthEase: 1, habitabilityEasePerStar: 0 } }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_precision' });
  });

  it('recovers finite square-root pressure when population/capacity itself overflows', () => {
    const result = proposal({ ...growthFixture, population: 1, habitabilityStars: 1,
      populationTuning: { ...authoredPopulationTuning, softCapacityPerHabitabilityStar: Number.MIN_VALUE } });
    expect(1 / Number.MIN_VALUE).toBe(Infinity);
    expect(Number.isFinite(result.annualGrowthRate)).toBe(true);
    expect(result.increment).toBeGreaterThan(0);
    expect(result.increment).toBeLessThan(1e-160);
  });

  it('rejects unsafe final capacity or resident sum without flooring away overflow', () => {
    expect(getNaturalGrowthIncrement({ ...growthFixture, population: Number.MAX_SAFE_INTEGER }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    expect(getNaturalGrowthIncrement({ ...growthFixture, populationTuning: {
      ...growthFixture.populationTuning, softCapacityPerHabitabilityStar: Number.MAX_SAFE_INTEGER } }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    const population = Number.MAX_SAFE_INTEGER - 1;
    const rate = 1.5 / population * (1 + Math.sqrt(population / 2_250_000));
    expect(getNaturalGrowthIncrement({ ...growthFixture, population,
      growthTuning: { baseAnnualGrowthRate: rate, baseGrowthEase: 1, habitabilityEasePerStar: 0 } }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });
});