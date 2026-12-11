import { describe, expect, it } from 'vitest';
import type { SettlementFocus } from '../../models/colonization-settlement.model';
import { isOrdinarySettlementRecord } from '../../models/colonization-settlement.validation';
import { activateSecondaryFocus, getSecondaryFocusEligibility } from './colonization-secondary-focus';
import { activatedSettlement, appliedSettlement, secondaryActivationFixture as activationFixture,
  secondaryCloudFixture } from './colonization-secondary-focus-test-fixtures';
import { populationRegionSize } from './colonization-population-test-fixtures';

const secondaryActivationFixture = { ...activationFixture,
  regionSize: populationRegionSize(1, 'mars', activationFixture.settlement.regionId) };

describe('prepared secondary activation', () => {
  it('preserves all identity/environment/primary facts and residents in copied frozen records', () => {
    const settlement = Object.freeze({ ...secondaryActivationFixture.settlement });
    const result = appliedSettlement(activateSecondaryFocus({ ...secondaryActivationFixture, settlement }));
    expect(result).not.toBe(settlement);
    expect(result).toEqual({ ...settlement, secondaryFocus: {
      focus: 'city', activationPrimaryPopulation: settlement.population, assignedPopulation: 0, splitRemainder: 0,
    } });
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.secondaryFocus)).toBe(true);
    expect(isOrdinarySettlementRecord(result)).toBe(true);
    expect(settlement.secondaryFocus).toBeNull();
  });

  const focuses: readonly SettlementFocus[] = ['agriculture', 'mining', 'city'];
  for (const primaryFocus of focuses) {
    for (const focus of focuses.filter(candidate => candidate !== primaryFocus)) {
      it(`permits ${primaryFocus} + ${focus} on ordinary mineral-bearing land`, () => {
        const query = { ...secondaryActivationFixture, focus,
          settlement: { ...secondaryActivationFixture.settlement, primaryFocus } };
        expect(getSecondaryFocusEligibility(query)).toEqual({ status: 'eligible' });
        expect(appliedSettlement(activateSecondaryFocus(query)).primaryFocus).toBe(primaryFocus);
      });
    }
  }

  it.each([899_999, 100_000, 337_500])('rejects population %s below derived Developed', population => {
    const settlement = { ...secondaryActivationFixture.settlement, population };
    expect(activateSecondaryFocus({ ...secondaryActivationFixture, settlement }))
      .toEqual({ status: 'rejected', reason: 'tier_required', settlement });
  });

  it.each([900_000, 1_687_500, 2_500_000])('permits derived Developed/Highly Developed at %s', population => {
    expect(activateSecondaryFocus({ ...secondaryActivationFixture,
      settlement: { ...secondaryActivationFixture.settlement, population } }).status).toBe('applied');
  });

  it('derives tier using supplied authored tuning, not default thresholds', () => {
    const populationTuning = { softCapacityPerHabitabilityStar: 100,
      regionSize: { relationship: 'square-root' as const, minimumMultiplier: 0.7, maximumMultiplier: 1.5 },
      tierThresholds: { established: 0.15, developed: 0.4, highly_developed: 0.75 } };
    expect(activateSecondaryFocus({ ...secondaryActivationFixture, populationTuning,
      settlement: { ...secondaryActivationFixture.settlement, population: 120 } }).status).toBe('applied');
  });

  it.each([
    ['same_focus', { focus: 'agriculture' }],
    ['secondary_exists', { settlement: activatedSettlement() }],
    ['funding_required', { fundingConfirmed: false }],
    ['zero_star_size_policy', { habitabilityStars: 0 }],
    ['population_tuning', { populationTuning: null }],
    ['economy_tuning', { economyTuning: null }],
    ['cloud_development', { settlement: secondaryCloudFixture, regionSize: populationRegionSize(1, 'venus') }],
    ['mining_unavailable', { focus: 'mining', mineralsStars: 0 }],
  ] as const)('rejects %s without changing caller reference', (reason, patch) => {
    const query = { ...secondaryActivationFixture, ...patch };
    const before = JSON.stringify(query);
    const wasFrozen = Object.isFrozen(query.settlement);
    expect(activateSecondaryFocus(query)).toEqual({ status: 'rejected', reason, settlement: query.settlement });
    expect(JSON.stringify(query)).toBe(before);
    expect(Object.isFrozen(query.settlement)).toBe(wasFrozen);
  });

  it.each(['fundingConfirmed', 'populationTuning', 'economyTuning'] as const)('gates missing %s', field => {
    const query = Object.fromEntries(Object.entries(secondaryActivationFixture).filter(([key]) => key !== field));
    expect(activateSecondaryFocus(query)).toEqual({ status: 'rejected',
      reason: field === 'fundingConfirmed' ? 'funding_required'
        : field === 'populationTuning' ? 'population_tuning' : 'economy_tuning', settlement: query['settlement'] });
  });

  it('never trusts a caller hand-set tier on query or record', () => {
    const settlement = { ...secondaryActivationFixture.settlement, population: 1 };
    expect(activateSecondaryFocus({ ...secondaryActivationFixture, settlement, tier: 'developed' }))
      .toEqual({ status: 'rejected', reason: 'invalid_input', settlement });
    const fake = { ...settlement, tier: 'highly_developed' };
    expect(activateSecondaryFocus({ ...secondaryActivationFixture, settlement: fake }))
      .toEqual({ status: 'rejected', reason: 'invalid_input', settlement: fake });
  });

  it('preserves underwater single focus and rejects Mining independently', () => {
    const settlement = { ...secondaryActivationFixture.settlement, planetId: 'venus',
      environment: 'underwater', primaryFocus: 'city' };
    const regionSize = populationRegionSize(1, 'venus', settlement.regionId);
    expect(activateSecondaryFocus({ ...secondaryActivationFixture, regionSize, settlement,
      focus: 'agriculture', mineralsStars: 0 }))
      .toEqual({ status: 'rejected', reason: 'underwater_single_focus', settlement });
    expect(activateSecondaryFocus({ ...secondaryActivationFixture, regionSize, settlement, focus: 'mining' }))
      .toEqual({ status: 'rejected', reason: 'mining_unavailable', settlement });
  });

  it('has no Fertility eligibility input: zero Fertility output remains a separate D10 rule', () => {
    const characteristics = { fertilityStars: 0, mineralsStars: 0, habitabilityStars: 3 };
    const settlement = { ...secondaryActivationFixture.settlement, primaryFocus: 'city' };
    expect(activateSecondaryFocus({ ...secondaryActivationFixture, settlement, focus: 'agriculture',
      mineralsStars: characteristics.mineralsStars, habitabilityStars: characteristics.habitabilityStars }).status)
      .toBe('applied');
  });

  it('secondary activation derives Developed at the exact shortest-decimal size threshold', () => {
    const populationTuning = { ...secondaryActivationFixture.populationTuning, softCapacityPerHabitabilityStar: 100,
      tierThresholds: { established: 0.07, developed: 0.14, highly_developed: 0.75 } };
    const query = { ...secondaryActivationFixture, habitabilityStars: 1, populationTuning,
      regionSize: populationRegionSize(0.5, 'mars', secondaryActivationFixture.settlement.regionId) };
    expect(activateSecondaryFocus({ ...query, settlement: { ...query.settlement, population: 7 } }))
      .toMatchObject({ status: 'applied', settlement: { population: 7,
        secondaryFocus: { assignedPopulation: 0, activationPrimaryPopulation: 7 } } });
    expect(activateSecondaryFocus({ ...query, settlement: { ...query.settlement, population: 6 } }))
      .toMatchObject({ status: 'rejected', reason: 'tier_required' });
  });
});