import { describe, expect, it } from 'vitest';
import { isPopulationConsumptionResult, isOutpostConsumptionResult } from '../../models/colonization-consumption-result.validation';
import { isRoleProductionResult, isSecondaryPotentialCapResult } from '../../models/colonization-production-result.validation';
import { isResourceIntervalResult } from '../../models/colonization-reserves-result.validation';
import { getPopulationConsumption, getOutpostConsumption } from './colonization-consumption';
import { intervalQuery, planetOutpost } from './colonization-economy-test-fixtures';
import { economyTuning, roleQuery } from './colonization-production-consumption-test-fixtures';
import { getRoleProduction } from './colonization-role-production';
import { applySecondaryPotentialCap } from './colonization-secondary-production';
import { settleResourceInterval } from './colonization-reserves';

const precision = { status: 'rejected', reason: 'arithmetic_precision' };

describe('Plan04 positive quantities never silently vanish', () => {
  it('recovers subnormal role intermediate before large output modifier', () => {
    const result = getRoleProduction({ ...roleQuery, assignedPopulation: 1, matchingStars: 1,
      outputModifier: 1e308, economyTuning: { ...economyTuning,
        productionPerResidentYear: { food: Number.MIN_VALUE, minerals: 0, components: 0 },
        starModifiers: { ...economyTuning.starModifiers, 1: 0.4 } } });
    expect(isRoleProductionResult(result)).toBe(true);
    if (result.status !== 'ready') throw new Error(JSON.stringify(result));
    expect(result.annualProduction).toBeGreaterThan(0);
    expect(result.annualProduction / ((Number.MIN_VALUE * 1e308) * 0.4)).toBeCloseTo(1, 14);
  });

  it('recovers overflow intermediate before small modifier, but not genuine final overflow', () => {
    const tuning = { ...economyTuning,
      productionPerResidentYear: { food: Number.MAX_VALUE, minerals: 0, components: 0 } };
    const result = getRoleProduction({ ...roleQuery, assignedPopulation: 2, economyTuning: tuning,
      outputModifier: 0.25 });
    expect(result).toMatchObject({ status: 'ready', annualProduction: Number.MAX_VALUE * 0.5 });
    expect(getRoleProduction({ ...roleQuery, assignedPopulation: 2, economyTuning: tuning }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });

  it('genuine role and secondary cap underflow propagate precision', () => {
    const role = getRoleProduction({ ...roleQuery, assignedPopulation: 1, outputModifier: 0.5,
      economyTuning: { ...economyTuning,
        productionPerResidentYear: { food: Number.MIN_VALUE, minerals: 0, components: 0 } } });
    const cap = applySecondaryPotentialCap({ rawAssignedRoleOutput: 1, fullRegionalPotential: Number.MIN_VALUE });
    expect(role).toEqual(precision);
    expect(cap).toEqual(precision);
    expect(isRoleProductionResult(role)).toBe(true);
    expect(isSecondaryPotentialCapResult(cap)).toBe(true);
  });

  it('all positive consumption dimensions retain representable subnormal resident rates', () => {
    const rates = { food: Number.MIN_VALUE, minerals: Number.MIN_VALUE, components: Number.MIN_VALUE };
    const ordinary = getPopulationConsumption({ population: 1,
      economyTuning: { ...economyTuning, consumptionPerResidentYear: rates } });
    expect(ordinary).toEqual({ status: 'ready', annualConsumption: rates });
    expect(isPopulationConsumptionResult(ordinary)).toBe(true);
    const isolated = getOutpostConsumption({ ...planetOutpost,
      outpost: { ...planetOutpost.outpost, population: 1 }, importRates: rates });
    // Only exact Food/Components rate keys are permitted.
    expect(isolated).toEqual({ status: 'rejected', reason: 'invalid_input' });
    const valid = getOutpostConsumption({ ...planetOutpost,
      outpost: { ...planetOutpost.outpost, population: 1 },
      importRates: { food: Number.MIN_VALUE, components: Number.MIN_VALUE } });
    expect(valid).toEqual({ status: 'ready', annualImports: { ...rates, minerals: 0 } });
    expect(isOutpostConsumptionResult(valid)).toBe(true);
  });

  it.each([
    { annualProduction: 10, annualConsumption: 10, startingStock: 1, additionalCosts: 1e-20 },
    { annualProduction: 11, annualConsumption: 10, startingStock: 0, additionalCosts: 1e-20 },
    { annualProduction: 0, annualConsumption: 1e-20, startingStock: 1, additionalCosts: 0,
      reserveCapacityConsumptionRatio: 1e20 },
    { annualProduction: 1, annualConsumption: 1, startingStock: 1e20, additionalCosts: 1,
      reserveCapacityConsumptionRatio: 1e20 },
    { annualProduction: 0, annualConsumption: 1, startingStock: 1e-20, additionalCosts: 0 },
    { annualProduction: 1e-20, annualConsumption: 0, startingStock: 0, additionalCosts: 1 },
  ])('rejects absorbed obligation or running draw %j', changes => {
    const result = settleResourceInterval({ ...intervalQuery, ...changes });
    expect(result).toEqual(precision);
    expect(isResourceIntervalResult(result)).toBe(true);
    expect(Object.isFrozen(result)).toBe(true);
  });

  it('end-stock addition cannot discard newly stored tiny surplus', () => {
    // The input rates differ by a representable ulp; huge stock cannot absorb that surplus.
    expect(settleResourceInterval({ ...intervalQuery, annualProduction: 1 + Number.EPSILON,
      annualConsumption: 1, startingStock: 1, reserveCapacityConsumptionRatio: 2,
      elapsedYears: 0.125 })).toEqual(precision);
  });

  it.each([
    { annualProduction: 0, annualConsumption: Number.MIN_VALUE, elapsedYears: 0.5,
      reserveCapacityConsumptionRatio: 1 },
    { annualProduction: Number.MIN_VALUE, annualConsumption: 0, elapsedYears: 0.5 },
    { annualProduction: 0, annualConsumption: Number.MIN_VALUE, elapsedYears: 1,
      reserveCapacityConsumptionRatio: 0.5 },
  ])('rejects positive interval/capacity underflow %j', changes => {
    expect(settleResourceInterval({ ...intervalQuery, ...changes })).toEqual(precision);
  });

  it('intentional zero elapsed and exact positive cancellation remain valid', () => {
    expect(settleResourceInterval({ ...intervalQuery, annualProduction: Number.MIN_VALUE,
      annualConsumption: Number.MIN_VALUE, reserveCapacityConsumptionRatio: 1, elapsedYears: 0 }))
      .toMatchObject({ status: 'ready', intervalNet: 0, intervalProduction: 0, intervalConsumption: 0 });
    expect(settleResourceInterval({ ...intervalQuery, annualProduction: Number.MIN_VALUE,
      annualConsumption: Number.MIN_VALUE, reserveCapacityConsumptionRatio: 1 }))
      .toMatchObject({ status: 'ready', intervalNet: 0, annualNet: 0 });
  });
});