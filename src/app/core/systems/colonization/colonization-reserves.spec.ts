import { describe, expect, it } from 'vitest';
import { isResourceIntervalResult } from '../../models/colonization-reserves-result.validation';
import { settleResourceInterval } from './colonization-reserves';
import { intervalQuery } from './colonization-economy-test-fixtures';
import { freezeData } from './colonization-production-consumption-test-fixtures';

describe('pure resource interval accounting', () => {
  it.each([[0, 0, 10], [4, 0, 6], [10, 0, 0], [12, 2, 0]])
  ('running deficit draws stock %s first, leaving %s stock and %s imports', (startingStock, endingStock, uncoveredImports) => {
    expect(settleResourceInterval({ ...intervalQuery, annualProduction: 0, startingStock }))
      .toMatchObject({ status: 'ready', endingStock, uncoveredImports, capacity: 12, annualNet: -10,
        intervalNet: -10, intervalConsumption: 10, intervalProduction: 0, wastedOutput: 0 });
  });

  it('exact production preserves supplied stock without creating goods', () => {
    expect(settleResourceInterval({ ...intervalQuery, startingStock: 7 }))
      .toMatchObject({ status: 'ready', endingStock: 7, annualNet: 0, intervalNet: 0, uncoveredImports: 0 });
  });

  it.each([[0, 12, 0], [5, 12, 5], [12, 12, 12]])
  ('surplus fills space from %s, ends %s and wastes %s', (startingStock, endingStock, wastedOutput) => {
    expect(settleResourceInterval({ ...intervalQuery, startingStock, annualProduction: 22 }))
      .toMatchObject({ status: 'ready', endingStock, wastedOutput, annualNet: 12, uncoveredImports: 0 });
  });

  it('elapsed zero is valid; explicit end obligations still draw stock or import', () => {
    expect(settleResourceInterval({ ...intervalQuery, elapsedYears: 0, startingStock: 5 }))
      .toMatchObject({ status: 'ready', endingStock: 5, intervalNet: 0, intervalProduction: 0, intervalConsumption: 0 });
    expect(settleResourceInterval({ ...intervalQuery, elapsedYears: 0, startingStock: 5, additionalCosts: 7 }))
      .toMatchObject({ status: 'ready', endingStock: 0, uncoveredImports: 2,
        localSupplyConsumedByCosts: 5, intervalNet: -7 });
  });

  it('zero demand has zero capacity, no coverage field, and costs precede wasted output', () => {
    expect(settleResourceInterval({ ...intervalQuery, annualConsumption: 0, additionalCosts: 3 }))
      .toEqual({ status: 'ready', endingStock: 0, capacity: 0, annualNet: 10, intervalNet: 7,
        intervalProduction: 10, intervalConsumption: 0, uncoveredImports: 0, wastedOutput: 7,
        localSupplyConsumedByCosts: 3 });
  });

  it('fractional elapsed years and quantities preserve total cost rather than treating it as a rate', () => {
    expect(settleResourceInterval({ ...intervalQuery, annualProduction: 1.5, annualConsumption: 0.5,
      elapsedYears: 0.25, additionalCosts: 0.125 }))
      .toMatchObject({ status: 'ready', intervalProduction: 0.375, intervalConsumption: 0.125,
        intervalNet: 0.125, endingStock: 0.125, localSupplyConsumedByCosts: 0.125 });
  });

  it('tiny costs are neither ceiling-rounded nor waived', () => {
    const additionalCosts = 1e-12;
    expect(settleResourceInterval({ ...intervalQuery, additionalCosts }))
      .toMatchObject({ status: 'ready', uncoveredImports: additionalCosts, intervalNet: -additionalCosts });
    const funded = settleResourceInterval({ ...intervalQuery, annualProduction: 11, additionalCosts });
    expect(funded).toMatchObject({ status: 'ready', localSupplyConsumedByCosts: additionalCosts, uncoveredImports: 0 });
    if (funded.status !== 'ready') throw new Error('Expected ready');
    expect(funded.endingStock).toBe(1 - additionalCosts);
  });

  it.each([[3, 7, 3, 0], [12, 0, 10, 2]])
  ('cost %s uses surplus first then stock, leaving stock %s, local cost %s, imports %s',
    (additionalCosts, endingStock, localSupplyConsumedByCosts, uncoveredImports) => {
      expect(settleResourceInterval({ ...intervalQuery, startingStock: 5, annualProduction: 15, additionalCosts }))
        .toMatchObject({ status: 'ready', endingStock, localSupplyConsumedByCosts, uncoveredImports });
    });

  it('one surplus cannot fill reserve AND pay expansion costs', () => {
    expect(settleResourceInterval({ ...intervalQuery, annualProduction: 20, additionalCosts: 8 }))
      .toMatchObject({ status: 'ready', endingStock: 2, localSupplyConsumedByCosts: 8, wastedOutput: 0,
        intervalNet: 2, uncoveredImports: 0 });
  });

  it('ordinary demand has priority over costs, importing each uncovered obligation once', () => {
    expect(settleResourceInterval({ ...intervalQuery, annualProduction: 0, startingStock: 6, additionalCosts: 3 }))
      .toMatchObject({ status: 'ready', endingStock: 0, uncoveredImports: 7, localSupplyConsumedByCosts: 0 });
  });

  it('D4 gates stock above capacity even if the interval would consume it', () => {
    for (const elapsedYears of [0, 1, 10]) {
      expect(settleResourceInterval({ ...intervalQuery, startingStock: 13, annualProduction: 0, elapsedYears }))
        .toEqual({ status: 'approval_required', reason: 'reserve_capacity_shrink' });
    }
    expect(settleResourceInterval({ ...intervalQuery, annualConsumption: 0, startingStock: 0.1 }))
      .toEqual({ status: 'approval_required', reason: 'reserve_capacity_shrink' });
  });

  it('avoids overflowing stock plus surplus when capacity arithmetic itself is finite', () => {
    const result = settleResourceInterval({ ...intervalQuery, startingStock: 1e308,
      annualConsumption: 1e308, annualProduction: 1.7e308, elapsedYears: 2, reserveCapacityConsumptionRatio: 1 });
    expect(result).toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    expect(settleResourceInterval({ ...intervalQuery, startingStock: 1e308,
      annualConsumption: 1e308, annualProduction: 1.7e308, elapsedYears: 1, reserveCapacityConsumptionRatio: 1 }))
      .toMatchObject({ status: 'ready', endingStock: 1e308 });
  });

  it('all returned results freeze; inputs remain untouched/unfrozen', () => {
    const input = { ...intervalQuery, startingStock: 2 };
    const before = { ...input };
    const result = settleResourceInterval(input);
    expect(result).toEqual(settleResourceInterval(freezeData({ ...input })));
    expect(isResourceIntervalResult(result)).toBe(true);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(input)).toBe(false);
    expect(input).toEqual(before);
    expect(Object.isFrozen(settleResourceInterval(null))).toBe(true);
  });
});