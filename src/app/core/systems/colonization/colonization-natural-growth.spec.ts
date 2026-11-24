import { describe, expect, it } from 'vitest';
import type { NaturalGrowthQuery } from '../../models/colonization-natural-growth.model';
import { getNaturalGrowthIncrement } from './colonization-natural-growth';
import { growthFixture, naturalGrowthFixture } from './colonization-population-test-fixtures';

function increment(input: NaturalGrowthQuery): number {
  const result = getNaturalGrowthIncrement(input);
  expect(result.status).toBe('proposed');
  if (result.status !== 'proposed') throw new Error('Expected pure proposal');
  return result.increment;
}

/** Fixed environment/checkpoints only; neither funding nor runtime replay coverage. */
function advanceLatestCheckpoint(population: number, years: number): number {
  let latest = population;
  for (let year = 0; year < years; year += 1) {
    latest += increment({ ...growthFixture, population: latest });
  }
  return latest;
}

describe('prepared one-year natural growth proposal', () => {
  it('uses explicit base rate, ease, habitability, exponent and focus parameters', () => {
    const expectedRate = 0.01 * (0.8 + 3 * 0.1) / (1 + Math.pow(100_000 / 2_250_000, 1.2));
    expect(getNaturalGrowthIncrement(growthFixture)).toEqual({ status: 'proposed',
      increment: Math.floor(100_000 * expectedRate), annualGrowthRate: expectedRate,
      softCapacity: 2_250_000 });
  });

  it('City primary multiplier changes growth at identical population/stars', () => {
    expect(increment({ ...growthFixture, primaryFocus: 'city' })).toBeGreaterThan(increment(growthFixture));
    const equalRoles = { ...naturalGrowthFixture, growthByFocus: { agriculture: 1, mining: 1, city: 1 } };
    expect(increment({ ...growthFixture, primaryFocus: 'city', growthTuning: equalRoles }))
      .toBe(increment({ ...growthFixture, growthTuning: equalRoles }));
  });

  it('explicit caller assignment adjustment can represent secondary City without invented weighting', () => {
    // Synthetic caller-supplied modifiers, not a proposed population-weighting formula.
    const noCityAssignment = { ...growthFixture, roleModifier: 1 };
    const withCityAssignment = { ...growthFixture, roleModifier: 1.25 };
    expect(increment(withCityAssignment)).toBeGreaterThan(increment(noCityAssignment));
    expect(withCityAssignment.population).toBe(noCityAssignment.population);
    expect(withCityAssignment.primaryFocus).toBe(noCityAssignment.primaryFocus);
  });

  it('habitability and its explicit ease contribution both affect proposals', () => {
    expect(increment({ ...growthFixture, habitabilityStars: 5 }))
      .toBeGreaterThan(increment({ ...growthFixture, habitabilityStars: 1 }));
    expect(increment({ ...growthFixture, growthTuning: { ...naturalGrowthFixture, habitabilityEasePerStar: 0 } }))
      .toBeLessThan(increment(growthFixture));
  });

  it('changing exponent affects identical checkpoints and stays positive above soft capacity', () => {
    const aboveCapacity = { ...growthFixture, population: 4_500_000 };
    const gentle = increment({ ...aboveCapacity,
      growthTuning: { ...naturalGrowthFixture, diminishingExponent: 1 } });
    const steep = increment({ ...aboveCapacity,
      growthTuning: { ...naturalGrowthFixture, diminishingExponent: 2 } });
    expect(gentle).toBeGreaterThan(steep);
    expect(steep).toBeGreaterThan(0);
    expect(aboveCapacity.population + steep).toBeGreaterThan(aboveCapacity.population);
    for (const population of [2_249_999, 2_250_000, 2_250_001, 22_500_000]) {
      expect(increment({ ...growthFixture, population })).toBeGreaterThan(0);
    }
  });

  it('allows zero increment for zero/tiny population, never forces growth or loses residents', () => {
    for (const population of [0, 1, 2, 10]) {
      expect(increment({ ...growthFixture, population })).toBe(0);
    }
  });

  it('uses latest population exactly once, does not mutate or replay from founding', () => {
    const input = structuredClone(growthFixture);
    const before = structuredClone(input);
    const first = increment(input);
    const next = increment({ ...input, population: input.population + first });
    expect(next).toBeGreaterThan(first);
    expect(input).toEqual(before);
    expect(getNaturalGrowthIncrement({ ...input, foundedYear: 0, targetYear: 100 }).status).toBe('rejected');
    expect(getNaturalGrowthIncrement(Object.freeze(input))).toEqual(getNaturalGrowthIncrement(before));
  });

  it('repeated one-year and skipped pure loops match using latest checkpoints/fixed environment', () => {
    const tenYears = advanceLatestCheckpoint(growthFixture.population, 10);
    let repeated = growthFixture.population;
    for (let year = 0; year < 10; year += 1) repeated = advanceLatestCheckpoint(repeated, 1);
    expect(repeated).toBe(tenYears);
    const checkpoint = advanceLatestCheckpoint(growthFixture.population, 4);
    expect(advanceLatestCheckpoint(checkpoint, 6)).toBe(tenYears);
    expect(tenYears).not.toBe(growthFixture.population + increment(growthFixture) * 10);
  });

  it('absent/null approvals gate; no fallback 2.5% rate or zero-star sealed policy', () => {
    expect(getNaturalGrowthIncrement({ kind: 'ordinary', population: 100_000,
      habitabilityStars: 3, primaryFocus: 'city' })).toEqual({
      status: 'approval_required', reason: 'population_tuning' });
    expect(getNaturalGrowthIncrement({ ...growthFixture, growthTuning: null })).toEqual({
      status: 'approval_required', reason: 'natural_growth_tuning' });
    const { growthTuning: ignored, ...withoutTuning } = growthFixture;
    expect(ignored).toBeDefined();
    expect(getNaturalGrowthIncrement(withoutTuning)).toEqual({
      status: 'approval_required', reason: 'natural_growth_tuning' });
    expect(getNaturalGrowthIncrement({ ...growthFixture, roleModifier: null })).toEqual({
      status: 'approval_required', reason: 'role_modifier' });
    expect(getNaturalGrowthIncrement({ ...growthFixture, habitabilityStars: 0 })).toEqual({
      status: 'approval_required', reason: 'zero_habitability' });
    for (const kind of ['cloud', 'terminator', 'outpost']) {
      expect(getNaturalGrowthIncrement({ ...growthFixture, kind })).toEqual({
        status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('rejects nonfinite intermediates/unsafe increments/sums rather than clamp or cap', () => {
    for (const growthTuning of [
      { ...naturalGrowthFixture, baseAnnualGrowthRate: Number.MAX_VALUE },
      { ...naturalGrowthFixture, habitabilityEasePerStar: Number.MAX_VALUE },
      { ...naturalGrowthFixture, diminishingExponent: Number.MAX_VALUE },
    ]) {
      expect(getNaturalGrowthIncrement({ ...growthFixture, population: 4_500_000, growthTuning }))
        .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    }
    expect(getNaturalGrowthIncrement({ ...growthFixture, population: Number.MAX_SAFE_INTEGER }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    expect(getNaturalGrowthIncrement({ ...growthFixture, roleModifier: Number.MAX_VALUE }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    expect(getNaturalGrowthIncrement({ ...growthFixture, populationTuning: {
      softCapacityPerHabitabilityStar: Number.MAX_SAFE_INTEGER,
      tierThresholds: { established: 0.15, developed: 0.4, highly_developed: 0.75 },
    } })).toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });
});