import { describe, expect, it } from 'vitest';
import { applySecondaryPotentialCap, getSecondaryRoleProduction } from './colonization-secondary-production';
import { getSettlementProduction } from './colonization-production';
import { activatedRecord, freezeData, productionQuery, productionRegionSize, roleQuery,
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
    expect(getSettlementProduction({ ...productionQuery, settlement: secondaryRecord }))
      .toEqual({ status: 'ready', tier: 'developed',
        primaryAnnualProduction: { food: 1_200_000, minerals: 0, components: 0 },
        secondaryAnnualProduction: { food: 0, minerals: 1_500_000, components: 0 },
        annualProduction: { food: 1_200_000, minerals: 1_500_000, components: 0 } });
  });

  it.each([activatedRecord, secondaryRecord])('D3 derives potential even activated S=0', settlement => {
    const result = getSettlementProduction({ ...productionQuery, settlement });
    expect(result).toMatchObject({ status: 'ready', secondaryAnnualProduction: {
      food: 0, minerals: settlement === activatedRecord ? 0 : 1_500_000, components: 0 } });
  });

  it('zero matching stars derive zero potential and ready zero secondary output', () => {
    expect(getSettlementProduction({ ...productionQuery, settlement: secondaryRecord,
      characteristics: { ...productionQuery.characteristics, authoredMineralsStars: 0, effectiveMineralsStars: 0 } }))
      .toMatchObject({ status: 'ready', annualProduction: { food: 1_200_000, minerals: 0, components: 0 } });
  });

  it('Agriculture potential uses Habitability capacity and matching Fertility, not Fertility capacity', () => {
    const settlement = { ...secondaryRecord, primaryFocus: 'city',
      secondaryFocus: { ...secondaryRecord.secondaryFocus, focus: 'agriculture' } };
    const characteristics = { ...productionQuery.characteristics, habitabilityStars: 1, fertilityStars: 5 };
    expect(getSettlementProduction({ ...productionQuery, settlement, characteristics }))
      .toMatchObject({ status: 'ready', tier: 'highly_developed',
        primaryAnnualProduction: { components: 144_000 }, secondaryAnnualProduction: { food: 864_000 } });
    expect(getSettlementProduction({ ...productionQuery, settlement,
      characteristics: { ...characteristics, fertilityStars: 0 } }))
      .toMatchObject({ status: 'ready', secondaryAnnualProduction: { food: 0 } });
  });

  it('City secondary uses matching Habitability and the same tier without a City capacity bonus', () => {
    expect(getSettlementProduction({ ...productionQuery, settlement: { ...secondaryRecord,
      secondaryFocus: { ...secondaryRecord.secondaryFocus, focus: 'city' } } }))
      .toMatchObject({ status: 'ready', tier: 'developed', secondaryAnnualProduction: { components: 150_000 } });
  });

  it('standalone missing dimensioned potential still gates the low-level seam', () => {
    expect(getSecondaryRoleProduction(roleQuery)).toEqual({ status: 'approval_required', reason: 'secondary_potential' });
    expect(getSecondaryRoleProduction({ ...roleQuery, secondaryRegionalPotential: null }))
      .toEqual({ status: 'approval_required', reason: 'secondary_potential' });
    expect(getSecondaryRoleProduction({ ...roleQuery, secondaryRegionalPotential: undefined }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it.each([null, {}, undefined, { focus: 'city', fullRoleProductionPerYear: 100 },
    { focus: 'mining', fullRoleProductionPerYear: -1 },
    { focus: 'mining', fullRoleProductionPerYear: Infinity }])('removed full-record potential rejects: %j', secondaryRegionalPotential => {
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
    const input = freezeData(structuredClone({ ...productionQuery, settlement: secondaryRecord }));
    const before = structuredClone(input);
    expect(getSettlementProduction(input).status).toBe('ready');
    expect(input).toEqual(before);
  });

  it('binding D3 cap scales by area once without changing assigned workers or primary output', () => {
    const settlement = { ...secondaryRecord, population: 6_000_000, secondaryFocus: {
      focus: 'mining', activationPrimaryPopulation: 4_000_000, assignedPopulation: 2_000_000, splitRemainder: 0 } };
    const before = structuredClone(settlement);
    for (const multiplier of [0.7, 1, 1.5]) {
      const result = getSettlementProduction({ ...productionQuery, settlement, regionSize: productionRegionSize(multiplier) });
      expect(result).toMatchObject({ status: 'ready', tier: 'highly_developed',
        primaryAnnualProduction: { food: 5_760_000, minerals: 0, components: 0 } });
      if (result.status !== 'ready') throw new Error('Expected production');
      expect(result.secondaryAnnualProduction.minerals).toBeCloseTo(2_250_000 * multiplier * 3 * 1.2 * 0.5);
    }
    expect(settlement).toEqual(before);
  });

  it('equal to the full-potential half-cap is not halved again', () => {
    expect(getSettlementProduction({ ...productionQuery, settlement: { ...secondaryRecord,
      population: 3_375_000, secondaryFocus: { focus: 'mining', activationPrimaryPopulation: 2_250_000,
        assignedPopulation: 1_125_000, splitRemainder: 0 } } }))
      .toMatchObject({ status: 'ready', secondaryAnnualProduction: { minerals: 4_050_000 } });
  });

  it.each([-1, Infinity, NaN, undefined])('cap rejects malformed tonne inputs %s', value => {
    expect(applySecondaryPotentialCap({ rawAssignedRoleOutput: value, fullRegionalPotential: 1 }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(applySecondaryPotentialCap({ rawAssignedRoleOutput: 1, fullRegionalPotential: value }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});