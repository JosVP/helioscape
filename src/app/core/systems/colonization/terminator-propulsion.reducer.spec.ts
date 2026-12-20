import { describe, expect, it } from 'vitest';
import { createTerminatorCityTestRecord } from '../../testing/colonization-state-test-fixtures';
import {
  applyTerminatorPropulsionFunding, completePropulsionOrder, createTerminatorPropulsionOrder,
  createTerminatorPropulsionState, failDueTerminatorUnit, markPropulsionOrderStage,
  sampleFailureInterval,
} from './terminator-propulsion.reducer';

const zero = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

describe('Terminator propulsion chronology and funding', () => {
  it('samples inclusive 100–200 year intervals and commissions three healthy units', () => {
    expect(sampleFailureInterval(() => 0)).toBe(100);
    expect(sampleFailureInterval(() => 0.99999)).toBe(200);
    expect(createTerminatorPropulsionState(2040, () => 0.5)).toEqual({
      unitCount: 3, failedUnit: null, failureCount: 0, firstFailureYear: null,
      nextFailureYear: 2190, robustResearchAvailableYear: null,
      robustResearchCompletedYear: null, upgraded: false, orders: [],
    });
  });

  it('records only one due failure and opens robust research after its first failure', () => {
    const city = createTerminatorCityTestRecord({
      propulsion: { ...createTerminatorPropulsionState(10), nextFailureYear: 110 },
    });
    const result = failDueTerminatorUnit(city, 109);
    expect(result.occurrenceId).toBeNull();
    const failed = failDueTerminatorUnit(city, 110);
    expect(failed.occurrenceId).toBe(`terminator-propulsion:${city.id}:1`);
    expect(failed.city.propulsion).toMatchObject({
      failedUnit: 0, failureCount: 1, firstFailureYear: 110, nextFailureYear: null,
      robustResearchAvailableYear: 110,
    });
    expect(failDueTerminatorUnit(failed.city, 500).city).toBe(failed.city);
  });

  it('debits available whole resources, tracks the balance as debt, then funds exactly once', () => {
    const city = createTerminatorCityTestRecord({
      propulsion: { ...createTerminatorPropulsionState(10), failedUnit: 0 },
    });
    const order = createTerminatorPropulsionOrder(city, 'repair-one', 'repair',
      { commonOre: 100, rareMetals: 40, polarVolatiles: 10 },
      { commonOre: 20, rareMetals: 0, polarVolatiles: 10 }, 120);
    expect(order.debit).toEqual({ commonOre: 20, rareMetals: 0, polarVolatiles: 10 });
    expect(order.order).toMatchObject({
      stage: 'funding', paid: { commonOre: 20, rareMetals: 0, polarVolatiles: 10 },
      debt: { commonOre: 80, rareMetals: 40, polarVolatiles: 0 },
    });
    const funded = applyTerminatorPropulsionFunding(order.city,
      { commonOre: 100, rareMetals: 10, polarVolatiles: 1 });
    expect(funded.debtPayment).toEqual({ commonOre: 80, rareMetals: 10, polarVolatiles: 0 });
    expect(funded.city.propulsion.orders[0]).toMatchObject({
      id: 'repair-one', stage: 'funding',
      debt: { commonOre: 0, rareMetals: 30, polarVolatiles: 0 },
    });
    const completedFunding = applyTerminatorPropulsionFunding(funded.city,
      { commonOre: 0, rareMetals: 30, polarVolatiles: 0 });
    expect(completedFunding.newlyFundedOrderIds).toEqual(['repair-one']);
    expect(applyTerminatorPropulsionFunding(completedFunding.city, zero).newlyFundedOrderIds).toEqual([]);
  });

  it('schedules next failure from completed repair and permanently ends failures on upgrade delivery', () => {
    const failed = createTerminatorCityTestRecord({
      propulsion: { ...createTerminatorPropulsionState(0), failedUnit: 2, failureCount: 1 },
    });
    const pending = createTerminatorPropulsionOrder(failed, 'repair', 'repair',
      { commonOre: 100, rareMetals: 40, polarVolatiles: 10 },
      { commonOre: 100, rareMetals: 40, polarVolatiles: 10 }, 200);
    const fabricating = markPropulsionOrderStage(pending.city, 'repair', 'fabricating');
    const transit = markPropulsionOrderStage(fabricating, 'repair', 'in_transit');
    const repaired = completePropulsionOrder(transit, 'repair', 204, () => 0.5);
    expect(repaired.propulsion).toMatchObject({ failedUnit: null, nextFailureYear: 354 });
    const upgrade = createTerminatorPropulsionOrder(repaired, 'upgrade', 'upgrade',
      { commonOre: 300, rareMetals: 120, polarVolatiles: 30 }, { commonOre: 300, rareMetals: 120,
        polarVolatiles: 30 }, 210);
    const upgradeTransit = markPropulsionOrderStage(markPropulsionOrderStage(upgrade.city,
      'upgrade', 'fabricating'), 'upgrade', 'in_transit');
    const upgraded = completePropulsionOrder(upgradeTransit, 'upgrade', 216);
    expect(upgraded.propulsion).toMatchObject({ failedUnit: null, upgraded: true, nextFailureYear: null });
    expect(failDueTerminatorUnit(upgraded, 900).occurrenceId).toBeNull();
  });
});
