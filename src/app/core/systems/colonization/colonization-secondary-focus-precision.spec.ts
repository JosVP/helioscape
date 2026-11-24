import { describe, expect, it } from 'vitest';
import { isOrdinarySettlementRecord } from '../../models/colonization-settlement.validation';
import { activateSecondaryFocus, allocatePopulationIncrement } from './colonization-secondary-focus';
import { addResidents, appliedSettlement, secondaryActivationFixture, secondaryHistory } from './colonization-secondary-focus-test-fixtures';

describe('safe integer secondary conservation and prepared JSON continuation', () => {
  it.each([0, 1, 2])('continues JSON-round-tripped remainder %s identically', remainder => {
    const initial = secondaryHistory(5, 3 + remainder);
    const restored: unknown = JSON.parse(JSON.stringify(initial));
    expect(isOrdinarySettlementRecord(restored)).toBe(true);
    const resumed = allocatePopulationIncrement({ settlement: restored, increment: 13, fundingConfirmed: true });
    expect(resumed).toEqual(allocatePopulationIncrement({ settlement: initial, increment: 13, fundingConfirmed: true }));
    const result = appliedSettlement(resumed);
    expect(result).toEqual(addResidents(secondaryHistory(5), 16 + remainder));
    expect(isOrdinarySettlementRecord(result)).toBe(true);
  });

  it.each([0, 1, 2])('allocates near MAX_SAFE_INTEGER with prior carry %s exactly', remainder => {
    const initial = secondaryHistory(0, remainder);
    const increment = Number.MAX_SAFE_INTEGER - remainder;
    const result = addResidents(initial, increment);
    const total = BigInt(Number.MAX_SAFE_INTEGER);
    expect(result.population).toBe(Number.MAX_SAFE_INTEGER);
    expect(result.secondaryFocus?.assignedPopulation).toBe(Number(total / 3n));
    expect(result.secondaryFocus?.splitRemainder).toBe(Number(total % 3n));
    expect(isOrdinarySettlementRecord(result)).toBe(true);
    expect(result.population - (result.secondaryFocus?.assignedPopulation ?? 0))
      .toBe(Number(total - total / 3n));
    expect(allocatePopulationIncrement({ settlement: result, increment: 1, fundingConfirmed: true }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow', settlement: result });
  });

  it('activates odd MAX_SAFE_INTEGER without adding or reassigning residents', () => {
    const settlement = { ...secondaryActivationFixture.settlement, population: Number.MAX_SAFE_INTEGER };
    const result = appliedSettlement(activateSecondaryFocus({ ...secondaryActivationFixture, settlement }));
    expect(result.secondaryFocus).toEqual({ focus: 'city', activationPrimaryPopulation: Number.MAX_SAFE_INTEGER,
      assignedPopulation: 0, splitRemainder: 0 });
    expect(isOrdinarySettlementRecord(result)).toBe(true);
    expect(addResidents(result, 0)).toBe(result);
  });

  it.each([1, 5, 2_000_001, 4_000_000_000_001])('crosses huge fixed target for odd P=%s exactly', population => {
    const target = (BigInt(population) + 1n) / 2n;
    const increment = Number.MAX_SAFE_INTEGER - population;
    const result = addResidents(secondaryHistory(population), increment);
    const afterFill = BigInt(increment) - target;
    expect(result.population).toBe(Number.MAX_SAFE_INTEGER);
    expect(result.secondaryFocus?.assignedPopulation).toBe(Number(target + afterFill / 3n));
    expect(result.secondaryFocus?.splitRemainder).toBe(Number(afterFill % 3n));
    expect(result.secondaryFocus?.activationPrimaryPopulation).toBe(population);
    expect(isOrdinarySettlementRecord(result)).toBe(true);
  });

  it('accepts exact maximum total, rejects overflow unchanged, including no-secondary records', () => {
    const settlement = { ...secondaryActivationFixture.settlement,
      population: Number.MAX_SAFE_INTEGER - 2, secondaryFocus: null };
    expect(addResidents(settlement, 2).population).toBe(Number.MAX_SAFE_INTEGER);
    expect(allocatePopulationIncrement({ settlement, increment: 3, fundingConfirmed: true }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow', settlement });
  });

  it('keeps cumulative exact-third deviation below one resident without loss or creation', () => {
    let settlement = secondaryHistory(5);
    for (let added = 1; added <= 1_000; added += 1) {
      settlement = addResidents(settlement, 1);
      const allocation = settlement.secondaryFocus;
      if (allocation === null) throw new Error('Expected secondary');
      const fill = Math.min(added, 3);
      const afterFill = added - fill;
      const exactThirds = afterFill / 3;
      const assignedThirds = allocation.assignedPopulation - fill;
      expect(exactThirds - assignedThirds).toBeGreaterThanOrEqual(0);
      expect(exactThirds - assignedThirds).toBeLessThan(1);
      expect(allocation.splitRemainder).toBe(afterFill % 3);
      expect(settlement.population).toBe(5 + added);
      expect(allocation.assignedPopulation).toBeLessThanOrEqual(settlement.population);
      expect(isOrdinarySettlementRecord(settlement)).toBe(true);
    }
  });
});