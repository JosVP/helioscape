import { describe, expect, it } from 'vitest';
import { isProductionPreparationFailure, isRoleProductionResult, isSecondaryPotentialCapResult,
  isSettlementProductionResult } from './colonization-production-result.validation';
import { isConsumptionPreparationFailure, isOutpostConsumptionResult,
  isPopulationConsumptionResult } from './colonization-consumption-result.validation';
import { getRoleProduction, getSettlementProduction, applySecondaryPotentialCap,
  getSecondaryRoleProduction } from '../systems/colonization/colonization-production';
import { getOutpostConsumption, getPopulationConsumption, getSettlementConsumption } from
  '../systems/colonization/colonization-consumption';
import { economyTuning, hostileData, outpostRecord, productionQuery, roleQuery, secondaryRecord } from
  '../systems/colonization/colonization-production-consumption-test-fixtures';

describe('strict production/consumption read results', () => {
  it('accepts actual finite results including isolated zero-Minerals imports', () => {
    expect(isRoleProductionResult(getRoleProduction(roleQuery))).toBe(true);
    expect(isSecondaryPotentialCapResult(applySecondaryPotentialCap({ rawAssignedRoleOutput: 1,
      fullRegionalPotential: 0.5 }))).toBe(true);
    expect(isSettlementProductionResult(getSettlementProduction(productionQuery))).toBe(true);
    expect(isPopulationConsumptionResult(getPopulationConsumption({ population: 1, economyTuning }))).toBe(true);
    expect(isOutpostConsumptionResult(getOutpostConsumption({ outpost: outpostRecord,
      importRates: { food: 0.1, components: 0.2 } }))).toBe(true);
  });

  it('ready production sums must be finite and exactly consistent', () => {
    const ready = getSettlementProduction(productionQuery);
    if (ready.status !== 'ready') throw new Error('Expected production');
    expect(isSettlementProductionResult({ ...ready, annualProduction: { ...ready.annualProduction, food: 1 } })).toBe(false);
    expect(isSettlementProductionResult({ ...ready, primaryAnnualProduction: {
      food: Number.MAX_VALUE, minerals: 0, components: 0 }, secondaryAnnualProduction: {
      food: Number.MAX_VALUE, minerals: 0, components: 0 } })).toBe(false);
    expect(isSettlementProductionResult({ ...ready, tier: 'unknown' })).toBe(false);
  });

  it('rejects invented reasons, fields, getters, quantities and nonzero outpost minerals', () => {
    const role = { status: 'ready', resource: 'food', annualProduction: 0.5 };
    for (const value of [hostileData(role, 'annualProduction'), hostileData(role, 'resource', false),
      { ...role, annualProduction: Infinity }, { ...role, resource: 'commonOre' },
      { ...role, extra: 1 }, Object.create(role)]) expect(isRoleProductionResult(value)).toBe(false);
    expect(isSecondaryPotentialCapResult({ status: 'ready', annualProduction: -1 })).toBe(false);
    expect(isPopulationConsumptionResult({ status: 'ready', annualConsumption: { food: 0, minerals: 0 } })).toBe(false);
    expect(isOutpostConsumptionResult({ status: 'ready', annualImports: { food: 1, minerals: 1, components: 1 } })).toBe(false);
    for (const guard of [isProductionPreparationFailure, isConsumptionPreparationFailure]) {
      expect(guard({ status: 'rejected', reason: 'invalid_input' })).toBe(true);
      expect(guard({ status: 'rejected', reason: { toString: (): never => { throw new Error('No coercion'); } } })).toBe(false);
      expect(guard({ status: 'approval_required', reason: 'invented' })).toBe(false);
      expect(guard(hostileData({ status: 'rejected', reason: 'invalid_input' }, 'reason'))).toBe(false);
    }
  });

  it('every new API returns frozen ready, rejected and approval results', () => {
    for (const result of [getRoleProduction(roleQuery), getRoleProduction(null), getRoleProduction({
      assignedPopulation: 1, focus: 'city', matchingStars: 3 }), getSettlementProduction(productionQuery),
      getSettlementProduction(null), getSettlementProduction({ ...productionQuery, settlement: secondaryRecord }),
      getSecondaryRoleProduction(roleQuery), getSecondaryRoleProduction(null), getSecondaryRoleProduction({
        ...roleQuery, secondaryRegionalPotential: { focus: 'agriculture', fullRoleProductionPerYear: 1 } }),
      applySecondaryPotentialCap({ rawAssignedRoleOutput: 1, fullRegionalPotential: 1 }),
      applySecondaryPotentialCap(null), getPopulationConsumption({ population: 1, economyTuning }),
      getPopulationConsumption(null), getPopulationConsumption({ population: 1 }),
      getSettlementConsumption(null), getOutpostConsumption({ outpost: outpostRecord }),
      getOutpostConsumption(null), getOutpostConsumption({ outpost: outpostRecord,
        importRates: { food: 1, components: 1 } })]) {
      expect(Object.isFrozen(result)).toBe(true);
      for (const nested of Object.values(result)) {
        if (typeof nested === 'object' && nested !== null) expect(Object.isFrozen(nested)).toBe(true);
      }
    }
  });

  it('never freezes caller settlement, traits, secondary allocation, size or tuning', () => {
    const input = structuredClone({ ...productionQuery, settlement: secondaryRecord });
    const before = structuredClone(input);
    expect(getSettlementProduction(input).status).toBe('ready');
    expect(input).toEqual(before);
    for (const value of [input, input.settlement, input.settlement.secondaryFocus,
      input.regionSize, input.regionSize.read, input.characteristics, input.economyTuning, input.populationTuning]) {
      expect(Object.isFrozen(value)).toBe(false);
    }
  });

  it.each(['region_size', 'zero_star_size_policy', 'economy_tuning', 'population_tuning',
    'output_modifier', 'cloud_development', 'secondary_potential'])('accepts production gate %s', reason => {
    const result = { status: 'approval_required', reason };
    expect(isProductionPreparationFailure(result)).toBe(true);
    expect(isSettlementProductionResult(result)).toBe(true);
  });

  it.each(['invalid_input', 'arithmetic_overflow', 'arithmetic_precision'])('accepts production rejection %s', reason => {
    expect(isProductionPreparationFailure({ status: 'rejected', reason })).toBe(true);
  });

  it('does not accept obsolete zero-Fertility approval policy', () => {
    expect(isProductionPreparationFailure({ status: 'approval_required', reason: 'zero_fertility' })).toBe(false);
  });
});