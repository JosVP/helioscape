import { describe, expect, it } from 'vitest';
import type { ResourceIntervalQuery } from '../../models/colonization-reserves.model';
import { isResourceIntervalResult } from '../../models/colonization-reserves-result.validation';
import { intervalQuery } from './colonization-economy-test-fixtures';
import { settleResourceInterval } from './colonization-reserves';

interface AccountingCase {
  readonly name: string;
  readonly production: number;
  readonly elapsed: number;
  readonly stock: number;
  readonly cost: number;
  readonly ending: number;
  readonly imports: number;
  readonly waste: number;
  readonly localCost: number;
}

// Independent hand balances, not a reimplementation of the settlement algorithm.
const cases: readonly AccountingCase[] = [
  { name: 'cost before one-tonne headroom', production: 15, elapsed: 2, stock: 11,
    cost: 3, ending: 12, imports: 0, waste: 6, localCost: 3 },
  { name: 'cost exhausts surplus then opens storage', production: 15, elapsed: 0.5, stock: 11,
    cost: 3, ending: 10.5, imports: 0, waste: 0, localCost: 3 },
  { name: 'full storage still funds cost before waste', production: 18, elapsed: 0.5, stock: 12,
    cost: 1.25, ending: 12, imports: 0, waste: 2.75, localCost: 1.25 },
  { name: 'empty deficit and fractional cost', production: 7, elapsed: 0.25, stock: 0,
    cost: 0.125, ending: 0, imports: 0.875, waste: 0, localCost: 0 },
  { name: 'partial deficit consumes stock before cost', production: 7, elapsed: 0.25, stock: 0.5,
    cost: 0.125, ending: 0, imports: 0.375, waste: 0, localCost: 0 },
  { name: 'exact stock funds running need only', production: 7, elapsed: 0.25, stock: 0.75,
    cost: 0.125, ending: 0, imports: 0.125, waste: 0, localCost: 0 },
  { name: 'reserve-first funds part of remaining cost', production: 7, elapsed: 0.25, stock: 1,
    cost: 0.5, ending: 0, imports: 0.25, waste: 0, localCost: 0.25 },
  { name: 'exact output still charges cost', production: 10, elapsed: 0.25, stock: 0.25,
    cost: 0.5, ending: 0, imports: 0.25, waste: 0, localCost: 0.25 },
  { name: 'retained excess wastes residual surplus', production: 15, elapsed: 1, stock: 20,
    cost: 3, ending: 20, imports: 0, waste: 2, localCost: 3 },
  { name: 'retained excess covers deficit and cost', production: 7, elapsed: 2, stock: 20,
    cost: 5, ending: 9, imports: 0, waste: 0, localCost: 5 },
  { name: 'exhausted excess imports remaining cost', production: 0, elapsed: 2, stock: 20,
    cost: 5, ending: 0, imports: 5, waste: 0, localCost: 0 },
];

function scaledEqual(actual: number, expected: number, operandScale = 0): void {
  // Cancellation error scales with operands, not a near-zero result. Never use a one-tonne floor.
  const tolerance = 16 * Number.EPSILON * Math.max(Math.abs(actual), Math.abs(expected), operandScale);
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
}

describe('Plan04 independent tonne conservation', () => {
  for (const scale of [1e-12, 1, 1e12]) {
    it.each(cases)(`$name at tonne scale ${scale}`, row => {
      const query: ResourceIntervalQuery = { ...intervalQuery, annualProduction: row.production * scale,
        annualConsumption: 10 * scale, elapsedYears: row.elapsed,
        // Exact full-capacity case uses the supplied demand/ratio representation.
        startingStock: row.stock === 12 ? (10 * scale) * intervalQuery.reserveCapacityConsumptionRatio : row.stock * scale,
        additionalCosts: row.cost * scale };
      const result = settleResourceInterval(query);
      if (result.status !== 'ready') throw new Error(JSON.stringify(result));
      expect(isResourceIntervalResult(result)).toBe(true);
      const operands = query.startingStock + query.annualProduction * query.elapsedYears
        + query.annualConsumption * query.elapsedYears + query.additionalCosts;
      scaledEqual(result.endingStock, row.ending * scale, operands);
      scaledEqual(result.uncoveredImports, row.imports * scale, operands);
      scaledEqual(result.wastedOutput, row.waste * scale, operands);
      scaledEqual(result.localSupplyConsumedByCosts, row.localCost * scale, operands);
      expect(result.localSupplyConsumedByCosts).toBeLessThanOrEqual(query.additionalCosts);
      scaledEqual(result.capacity, 12 * scale);
      scaledEqual(result.annualNet, (row.production - 10) * scale);
      scaledEqual(result.intervalNet, ((row.production - 10) * row.elapsed - row.cost) * scale, operands);
      scaledEqual(result.intervalProduction, query.annualProduction * query.elapsedYears);
      scaledEqual(result.intervalConsumption, query.annualConsumption * query.elapsedYears);
      // Reconcile ORIGINAL input rates/time/cost, not the kernel's own reported interval totals.
      const supplied = query.annualProduction * query.elapsedYears + query.startingStock + result.uncoveredImports;
      const used = query.annualConsumption * query.elapsedYears + query.additionalCosts
        + result.endingStock + result.wastedOutput;
      scaledEqual(supplied, used);
      expect(result.endingStock).toBeLessThanOrEqual(Math.max(result.capacity, query.startingStock));
      expect(Object.isFrozen(result)).toBe(true);
    });
  }

  it('many tiny fractional imports retain each cost without annual ceilings or free-cost tolerance', () => {
    const query = { ...intervalQuery, annualProduction: 0, annualConsumption: 2e-12,
      elapsedYears: 0.25, startingStock: 0.25e-12, additionalCosts: 0.125e-12 };
    let imported = 0;
    for (let index = 0; index < 64; index++) {
      const result = settleResourceInterval(query);
      if (result.status !== 'ready') throw new Error(JSON.stringify(result));
      expect(result.uncoveredImports).toBe(0.375e-12);
      expect(result.localSupplyConsumedByCosts).toBe(0);
      expect(result.intervalNet).toBe(-0.625e-12);
      imported += result.uncoveredImports;
    }
    scaledEqual(imported, 24e-12);
    expect(imported).toBeGreaterThan(16e-12); // Running deficit alone; every tiny cost remains charged.
    expect(query.startingStock).toBe(0.25e-12);
  });
});