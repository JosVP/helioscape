import { describe, expect, it } from 'vitest';
import { applySecondaryPotentialCap, getSecondaryRoleProduction } from './colonization-secondary-production';
import { getSettlementProduction } from './colonization-production';
import { activatedRecord, freezeData, productionQuery, roleQuery,
  secondaryRecord } from './colonization-production-consumption-test-fixtures';

describe('isolated secondary regional-potential cap', () => {
  it.each([[25, 100, 25], [50, 100, 50], [75, 100, 50], [100, 100, 50],
    [0, 100, 0], [100, 0, 0], [0.75, 1, 0.5]])('caps raw %s against full potential %s once', (raw, full, expected) => {
    expect(applySecondaryPotentialCap({ rawAssignedRoleOutput: raw, fullRegionalPotential: full }))
      .toEqual({ status: 'ready', annualProduction: expected });
  });

  it('below cap, doubling assigned role residents doubles output without a 0.5 role penalty', () => {
    for (const assignedPopulation of [10, 20]) {
      expect(getSecondaryRoleProduction({ ...roleQuery, assignedPopulation,
        secondaryRegionalPotential: { focus: 'agriculture', fullRoleProductionPerYear: 1_000 } }))
        .toEqual({ status: 'ready', resource: 'food', annualProduction: assignedPopulation * 1.2 });
    }
  });

  it('potential has tonnes/year dimensions, not resident-rate or capacity multiplication', () => {
    expect(getSecondaryRoleProduction({ ...roleQuery, assignedPopulation: 1_000_000,
      secondaryRegionalPotential: { focus: 'agriculture', fullRoleProductionPerYear: 123.5 } }))
      .toEqual({ status: 'ready', resource: 'food', annualProduction: 61.75 });
    expect(getSecondaryRoleProduction({ ...roleQuery, assignedPopulation: 2_000_000,
      secondaryRegionalPotential: { focus: 'agriculture', fullRoleProductionPerYear: 123.5 } }))
      .toEqual({ status: 'ready', resource: 'food', annualProduction: 61.75 });
  });

  it('uses primary assigned population, then caps only secondary once in final snapshot', () => {
    expect(getSettlementProduction({ ...productionQuery, settlement: secondaryRecord,
      secondaryRegionalPotential: { focus: 'mining', fullRoleProductionPerYear: 2_000_000 } }))
      .toEqual({ status: 'ready', tier: 'developed',
        primaryAnnualProduction: { food: 1_200_000, minerals: 0, components: 0 },
        secondaryAnnualProduction: { food: 0, minerals: 1_000_000, components: 0 },
        annualProduction: { food: 1_200_000, minerals: 1_000_000, components: 0 } });
  });

  it.each([activatedRecord, secondaryRecord])('D3 missing potential gates even activated S=0, no uncapped output leaks', settlement => {
    const result = getSettlementProduction({ ...productionQuery, settlement });
    expect(result).toEqual({ status: 'approval_required', reason: 'secondary_potential' });
    expect(result).not.toHaveProperty('annualProduction');
    expect(getSettlementProduction({ ...productionQuery, settlement, secondaryRegionalPotential: null })).toEqual(result);
  });

  it('explicit zero potential is valid query data, not a missing dependency', () => {
    expect(getSettlementProduction({ ...productionQuery, settlement: secondaryRecord,
      secondaryRegionalPotential: { focus: 'mining', fullRoleProductionPerYear: 0 } }))
      .toMatchObject({ status: 'ready', annualProduction: { food: 1_200_000, minerals: 0, components: 0 } });
  });

  it('standalone missing potential gates without inventing D3 soft-capacity formula', () => {
    expect(getSecondaryRoleProduction(roleQuery)).toEqual({ status: 'approval_required', reason: 'secondary_potential' });
    expect(getSecondaryRoleProduction({ ...roleQuery, secondaryRegionalPotential: null }))
      .toEqual({ status: 'approval_required', reason: 'secondary_potential' });
    expect(getSecondaryRoleProduction({ ...roleQuery, secondaryRegionalPotential: undefined }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it.each([{}, undefined, { focus: 'city', fullRoleProductionPerYear: 100 },
    { focus: 'mining', fullRoleProductionPerYear: -1 },
    { focus: 'mining', fullRoleProductionPerYear: Infinity }])('invalid supplied full-record potential rejects: %j', secondaryRegionalPotential => {
    expect(getSettlementProduction({ ...productionQuery, settlement: secondaryRecord, secondaryRegionalPotential }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('does not accept regional potential without an actual secondary role', () => {
    expect(getSettlementProduction({ ...productionQuery,
      secondaryRegionalPotential: { focus: 'mining', fullRoleProductionPerYear: 100 } }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('overflow in raw output rejects even if finite cap would conceal it', () => {
    expect(getSecondaryRoleProduction({ ...roleQuery, outputModifier: Number.MAX_VALUE,
      secondaryRegionalPotential: { focus: 'agriculture', fullRoleProductionPerYear: 1 } }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });

  it('reads frozen caller data without mutations or new population facts', () => {
    const input = freezeData(structuredClone({ ...productionQuery, settlement: secondaryRecord,
      secondaryRegionalPotential: { focus: 'mining', fullRoleProductionPerYear: 2_000_000 } }));
    const before = structuredClone(input);
    expect(getSettlementProduction(input).status).toBe('ready');
    expect(input).toEqual(before);
  });

  it.each([-1, Infinity, NaN, undefined])('cap rejects malformed tonne inputs %s', value => {
    expect(applySecondaryPotentialCap({ rawAssignedRoleOutput: value, fullRegionalPotential: 1 }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(applySecondaryPotentialCap({ rawAssignedRoleOutput: 1, fullRegionalPotential: value }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});