import { describe, expect, it } from 'vitest';
import { getSettlementProduction } from './colonization-production';
import { getRegionalRolePotential } from './colonization-regional-role-potential';
import { catalogSizeCase, sizeProductionQuery,
  sizeTierQuery } from './colonization-region-size-integration-test-fixtures';
import { activateSecondaryFocus, allocatePopulationIncrement, getSecondaryFocusEligibility,
  getSecondaryFocusPopulationView } from './colonization-secondary-focus';
import { getSettlementTier } from './colonization-tier';

describe('E2 catalog capacity and D3 fixed-history allocation', () => {
  it.each([0, 100_000, 8_000_000])('zero/nonbinding/binding assigned increment %s caps potential once', increment => {
    for (const index of [0, 1, 2]) {
      const source = catalogSizeCase(index);
      const activation = activateSecondaryFocus({ ...sizeTierQuery(source), focus: 'mining',
        mineralsStars: 3, fundingConfirmed: true });
      if (activation.status !== 'applied') throw new Error('Expected prepared activation');
      const allocated = allocatePopulationIncrement({ settlement: activation.settlement,
        increment, fundingConfirmed: true });
      if (allocated.status !== 'applied') throw new Error('Expected funded accounting proposal');
      const assigned = increment === 8_000_000 ? 4_000_000 : increment;
      expect(allocated.settlement.secondaryFocus).toEqual({ focus: 'mining',
        activationPrimaryPopulation: 4_000_000, assignedPopulation: assigned, splitRemainder: 0 });
      for (const [stars, starModifier] of [[0, 0], [1, 0.4], [3, 1], [5, 1.6]]) {
        const changed = { ...source, settlement: allocated.settlement,
          characteristics: { ...source.characteristics,
            authoredMineralsStars: stars, effectiveMineralsStars: stars } };
        const tier = getSettlementTier(sizeTierQuery(changed));
        if (tier.status !== 'ready') throw new Error('Expected shared capacity');
        expect(tier.tier).toBe('highly_developed');
        expect(tier.softCapacity).toBeCloseTo(source.expectedCapacity, 7);
        const potential = getRegionalRolePotential({ softCapacity: tier.softCapacity, focus: 'mining',
          matchingStars: stars, outputModifier: tier.outputModifier,
          economyTuning: sizeProductionQuery(source).economyTuning });
        const fullPotential = 3 * starModifier * 1.2 * source.expectedCapacity;
        if (potential.status !== 'ready') throw new Error('Expected dimensioned full potential');
        expect(potential.fullRoleProductionPerYear).toBeCloseTo(fullPotential, 6);
        const output = getSettlementProduction(sizeProductionQuery(changed));
        if (output.status !== 'ready') throw new Error('Expected assigned output');
        const expected = Math.min(3 * starModifier * 1.2 * assigned, fullPotential * 0.5);
        expect(output.secondaryAnnualProduction.minerals).toBeCloseTo(expected, 6);
        expect(output.annualProduction.minerals).toBeCloseTo(expected, 6);
        expect(output.primaryAnnualProduction.food)
          .toBeCloseTo((4_000_000 + increment - assigned) * 1.2 * 1.2, 6);
        expect(output.secondaryAnnualProduction.food).toBe(0);
        if (increment === 8_000_000 && stars > 0) {
          expect(output.secondaryAnnualProduction.minerals).toBeCloseTo(fullPotential / 2, 6);
          expect(output.secondaryAnnualProduction.minerals).not.toBeCloseTo(fullPotential / 4, 6);
        }
      }
    }
  });

  it('size/trait-driven tier changes preserve activation population, ceil target and split remainder', () => {
    const source = catalogSizeCase(1, 1_500_000);
    const activated = activateSecondaryFocus({ ...sizeTierQuery(source), focus: 'mining',
      mineralsStars: 3, fundingConfirmed: true });
    if (activated.status !== 'applied') throw new Error('Expected Developed activation');
    const allocated = allocatePopulationIncrement({ settlement: activated.settlement,
      increment: 750_005, fundingConfirmed: true });
    if (allocated.status !== 'applied') throw new Error('Expected exact thirds');
    const before = JSON.stringify(allocated.settlement);
    const expectedView = getSecondaryFocusPopulationView(allocated.settlement);
    expect(expectedView).toMatchObject({ status: 'ready', view: { totalPopulation: 2_250_005,
      activationPrimaryPopulation: 1_500_000, activationTarget: 750_000,
      secondaryPopulation: 750_001, primaryPopulation: 1_500_004, splitRemainder: 2, fillRemaining: 0 } });
    for (const index of [0, 1, 2]) {
      const changed = { ...catalogSizeCase(index), settlement: { ...allocated.settlement,
        regionId: `region-${index}` } };
      const tier = getSettlementTier(sizeTierQuery(changed));
      expect(tier).toMatchObject({ status: 'ready',
        tier: index === 2 ? 'developed' : 'highly_developed' });
      for (const habitabilityStars of [1, 5]) {
        expect(getSettlementProduction(sizeProductionQuery({ ...changed,
          characteristics: { ...changed.characteristics, habitabilityStars } })).status).toBe('ready');
        expect(getSecondaryFocusPopulationView(changed.settlement)).toEqual(expectedView);
      }
    }
    expect(JSON.stringify(allocated.settlement)).toBe(before);
  });

  it('composes Venus underwater catalog scale with single-focus primary output and activation gates', () => {
    for (const index of [3, 4, 5]) {
      const source = catalogSizeCase(index, 4_000_000, 'agriculture', 'venus');
      expect(source.regionSize.read).toMatchObject({ status: 'ready', groupId: 'venus-underwater' });
      const tier = getSettlementTier(sizeTierQuery(source));
      if (tier.status !== 'ready') throw new Error('Expected underwater capacity');
      expect(tier.softCapacity).toBeCloseTo(source.expectedCapacity, 7);
      expect(getSettlementProduction(sizeProductionQuery(source))).toMatchObject({ status: 'ready',
        annualProduction: { food: 5_760_000, minerals: 0, components: 0 } });
      const query = { ...sizeTierQuery(source), mineralsStars: 0, fundingConfirmed: true };
      expect(getSecondaryFocusEligibility({ ...query, focus: 'city' }))
        .toEqual({ status: 'rejected', reason: 'underwater_single_focus' });
      expect(activateSecondaryFocus({ ...query, focus: 'city' }))
        .toMatchObject({ status: 'rejected', reason: 'underwater_single_focus', settlement: source.settlement });
      expect(getSecondaryFocusEligibility({ ...query, focus: 'mining' }))
        .toEqual({ status: 'rejected', reason: 'mining_unavailable' });
      expect(source.settlement.secondaryFocus).toBeNull();
    }
  });
});