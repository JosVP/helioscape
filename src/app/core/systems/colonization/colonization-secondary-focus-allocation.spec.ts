import { describe, expect, it } from 'vitest';
import { isOrdinarySettlementRecord } from '../../models/colonization-settlement.validation';
import { growthFixture } from './colonization-population-test-fixtures';
import { getNaturalGrowthIncrement } from './colonization-natural-growth';
import { allocatePopulationIncrement, getSecondaryFocusPopulationView, SECONDARY_FOCUS_POPULATION_RULES } from './colonization-secondary-focus';
import { activatedSettlement, addResidents, secondaryHistory, secondaryCloudFixture } from './colonization-secondary-focus-test-fixtures';

describe('exact ordinary population allocation', () => {
  it.each([
    [6, 2, 2, 0], [6, 3, 3, 0], [6, 4, 3, 1], [6, 8, 4, 2],
    [5, 2, 2, 0], [5, 3, 3, 0], [5, 6, 4, 0],
    [1, 1, 1, 0], [0, 1, 0, 1], [0, 2, 0, 2], [0, 3, 1, 0],
  ])('P=%s increment=%s assigns S=%s carry=%s', (population, increment, secondary, remainder) => {
    const original = secondaryHistory(population);
    const result = addResidents(original, increment);
    expect(result.population).toBe(population + increment);
    expect(result.secondaryFocus?.assignedPopulation).toBe(secondary);
    expect(result.secondaryFocus?.splitRemainder).toBe(remainder);
    expect(result.secondaryFocus?.activationPrimaryPopulation).toBe(population);
    expect(isOrdinarySettlementRecord(result)).toBe(true);
    expect(result.population - secondary).toBeGreaterThanOrEqual(population);
    expect(original.population).toBe(population);
  });

  it('fills target across calls then preserves fixed P while primary keeps growing', () => {
    const first = addResidents(secondaryHistory(5), 2);
    const filled = addResidents(first, 1);
    const result = addResidents(filled, 30);
    expect(result.secondaryFocus).toEqual({ focus: 'city', activationPrimaryPopulation: 5,
      assignedPopulation: 13, splitRemainder: 0 });
    expect(result.population).toBe(38);
    expect(result.population - 13).toBe(25);
  });

  it.each([0, 1, 5, 6, 101])('repeated residents and month groups equal lump for P=%s', population => {
    const initial = secondaryHistory(population);
    let singles = initial;
    let months = initial;
    for (let index = 0; index < 120; index += 1) singles = addResidents(singles, 1);
    for (let index = 0; index < 12; index += 1) months = addResidents(months, 10);
    expect(singles).toEqual(addResidents(initial, 120));
    expect(months).toEqual(singles);
  });

  it('documents funded zero increment as exact-reference no-op without freezing caller', () => {
    const settlement = secondaryHistory(5, 4);
    expect(addResidents(settlement, 0)).toBe(settlement);
    expect(Object.isFrozen(settlement)).toBe(false);
    expect(Object.isFrozen(settlement.secondaryFocus)).toBe(false);
  });

  it('assigns all increment to permanent primary when no secondary exists', () => {
    const settlement = { ...activatedSettlement(), secondaryFocus: null };
    const result = addResidents(settlement, 17);
    expect(result).toEqual({ ...settlement, population: settlement.population + 17 });
    expect(Object.isFrozen(result)).toBe(true);
    expect(result).not.toBe(settlement);
  });

  it('copies frozen input and freezes its fresh allocation without mutating unfrozen inputs', () => {
    const unfrozen = secondaryHistory(5, 4);
    const allocation = unfrozen.secondaryFocus;
    if (allocation === null) throw new Error('Expected secondary fixture');
    const frozen = Object.freeze({ ...unfrozen, secondaryFocus: Object.freeze({ ...allocation }) });
    const before = JSON.stringify(frozen);
    const result = addResidents(frozen, 12);
    expect(result).not.toBe(frozen);
    expect(result.secondaryFocus).not.toBe(frozen.secondaryFocus);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.secondaryFocus)).toBe(true);
    expect(JSON.stringify(frozen)).toBe(before);
    addResidents(unfrozen, 12);
    expect(Object.isFrozen(unfrozen)).toBe(false);
    expect(Object.isFrozen(unfrozen.secondaryFocus)).toBe(false);
  });

  it('funded natural proposal and equal incoming increment use identical accounting', () => {
    const settlement = activatedSettlement();
    const proposal = getNaturalGrowthIncrement({ ...growthFixture, population: settlement.population,
      primaryFocus: settlement.primaryFocus });
    if (proposal.status !== 'proposed') throw new Error('Expected prepared natural proposal');
    // Credit only completed residents. Unfinished fraction belongs to eventual runtime carry.
    const increment = Math.floor(proposal.increment);
    const natural = allocatePopulationIncrement({ settlement, increment, fundingConfirmed: true });
    const arrival = allocatePopulationIncrement({ settlement, increment, fundingConfirmed: true });
    expect(natural).toEqual(arrival);
    expect(natural.status).toBe('applied');
    expect(allocatePopulationIncrement({ settlement, increment, fundingConfirmed: false }))
      .toEqual({ status: 'rejected', reason: 'funding_required', settlement });
    // Simulated confirmation only: no paid runtime, save or economic replay coverage.
  });

  it('reads immutable current primary/secondary and fixed ceil target facts without output copy', () => {
    const result = getSecondaryFocusPopulationView(secondaryHistory(5, 2));
    expect(result).toEqual({ status: 'ready', view: { totalPopulation: 7, primaryPopulation: 5,
      primaryFocus: 'agriculture', secondaryFocus: 'city', secondaryPopulation: 2,
      activationPrimaryPopulation: 5, activationTarget: 3, fillRemaining: 1, splitRemainder: 0,
      rules: SECONDARY_FOCUS_POPULATION_RULES } });
    if (result.status !== 'ready') throw new Error('Expected allocation view');
    expect(Object.isFrozen(result.view)).toBe(true);
    expect(Object.isFrozen(result.view.rules)).toBe(true);
    const split = getSecondaryFocusPopulationView(secondaryHistory(5, 8));
    if (split.status !== 'ready') throw new Error('Expected split view');
    expect(split.view).toMatchObject({ activationTarget: 3, fillRemaining: 0, splitRemainder: 2,
      primaryPopulation: 9, secondaryPopulation: 4 });
  });

  it('reads primary-only facts and rejects cloud/special allocation views', () => {
    expect(getSecondaryFocusPopulationView({ ...activatedSettlement(), secondaryFocus: null }))
      .toMatchObject({ status: 'ready', view: { primaryPopulation: 900_000, secondaryPopulation: 0,
        secondaryFocus: null, activationTarget: null, activationPrimaryPopulation: null, fillRemaining: 0 } });
    expect(getSecondaryFocusPopulationView(secondaryCloudFixture))
      .toEqual({ status: 'rejected', reason: 'cloud_development' });
    expect(getSecondaryFocusPopulationView({ kind: 'terminator', population: 1 }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});