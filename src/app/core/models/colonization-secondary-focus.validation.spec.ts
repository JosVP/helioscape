import { describe, expect, it } from 'vitest';
import { isPopulationIncrementQuery, isSecondaryFocusActivationQuery } from './colonization-secondary-focus.validation';
import { activateSecondaryFocus, allocatePopulationIncrement, getSecondaryFocusEligibility } from '../systems/colonization/colonization-secondary-focus';
import { secondaryActivationFixture, secondaryCloudFixture, secondaryHistory } from '../systems/colonization/colonization-secondary-focus-test-fixtures';
import { populationRegionSize, withHostileProperty } from '../systems/colonization/colonization-population-test-fixtures';

describe('secondary focus unknown-input guards and unchanged rejection', () => {
  it('accepts exact ordinary/cloud shapes and absent confirmation, but does not authorize either', () => {
    expect(isSecondaryFocusActivationQuery(secondaryActivationFixture)).toBe(true);
    expect(isSecondaryFocusActivationQuery({ ...secondaryActivationFixture, settlement: secondaryCloudFixture,
      regionSize: populationRegionSize(1, 'venus', 'unused-cloud-region') })).toBe(true);
    const query = { settlement: secondaryHistory(0), increment: 0 };
    expect(isPopulationIncrementQuery(query)).toBe(true);
    expect(allocatePopulationIncrement(query)).toEqual({ status: 'rejected', reason: 'funding_required', settlement: query.settlement });
    expect(allocatePopulationIncrement({ ...query, settlement: secondaryCloudFixture, fundingConfirmed: true }))
      .toEqual({ status: 'rejected', reason: 'cloud_development', settlement: secondaryCloudFixture });
  });

  it.each([undefined, null, [], 1, 'ordinary'])('rejects invalid top-level input %s', value => {
    expect(isSecondaryFocusActivationQuery(value)).toBe(false);
    expect(isPopulationIncrementQuery(value)).toBe(false);
    expect(activateSecondaryFocus(value)).toEqual({ status: 'rejected', reason: 'invalid_input', settlement: undefined });
  });

  it.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1', null, undefined, true])
    ('rejects invalid increment %s unchanged', increment => {
      const settlement = secondaryHistory(5);
      const query = { settlement, increment, fundingConfirmed: true };
      expect(isPopulationIncrementQuery(query)).toBe(false);
      expect(allocatePopulationIncrement(query)).toEqual({ status: 'rejected', reason: 'invalid_input', settlement });
      expect(Object.isFrozen(settlement)).toBe(false);
    });

  it.each(['tourism', '', 0, null, undefined, {}, ['city']])('rejects invalid requested focus %s', focus => {
    const query = { ...secondaryActivationFixture, focus };
    expect(isSecondaryFocusActivationQuery(query)).toBe(false);
    expect(activateSecondaryFocus(query)).toEqual({ status: 'rejected', reason: 'invalid_input', settlement: query.settlement });
  });

  it.each([undefined, null, 1, 'true', {}])('rejects malformed supplied funding confirmation %s', fundingConfirmed => {
    const query = { ...secondaryActivationFixture, fundingConfirmed };
    expect(isSecondaryFocusActivationQuery(query)).toBe(false);
    expect(isPopulationIncrementQuery({ settlement: query.settlement, increment: 1, fundingConfirmed })).toBe(false);
  });

  it.each([
    { habitabilityStars: 6 }, { mineralsStars: -1 }, { mineralsStars: '3' },
    { populationTuning: undefined }, { economyTuning: undefined }, { populationTuning: {} },
    { economyTuning: {} }, { tier: 'developed' }, { secondaryFocus: 'mining' },
  ])('rejects invalid supplied activation fields %j', patch => {
    const query = { ...secondaryActivationFixture, ...patch };
    expect(isSecondaryFocusActivationQuery(query)).toBe(false);
    expect(getSecondaryFocusEligibility(query)).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it.each([
    { kind: 'terminator', population: 10 }, { kind: 'outpost', population: 10 },
    { ...secondaryActivationFixture.settlement, population: -1 },
    { ...secondaryActivationFixture.settlement, primaryFocus: 'tourism' },
    { ...secondaryActivationFixture.settlement, environment: 'underwater' },
    { ...secondaryHistory(5, 4), secondaryFocus: { focus: 'city', activationPrimaryPopulation: 5,
      assignedPopulation: 4, splitRemainder: 0 } },
    { ...secondaryHistory(5, 4), secondaryFocus: { focus: 'city', activationPrimaryPopulation: 5,
      assignedPopulation: 3, splitRemainder: 2 } },
    { ...secondaryHistory(5), secondaryFocus: { focus: 'city', activationPrimaryPopulation: 6,
      assignedPopulation: 0, splitRemainder: 0 } },
  ])('rejects malformed/special records without tier/focus reinterpretation', settlement => {
    expect(activateSecondaryFocus({ ...secondaryActivationFixture, settlement }))
      .toEqual({ status: 'rejected', reason: 'invalid_input', settlement });
    expect(allocatePopulationIncrement({ settlement, increment: 1, fundingConfirmed: true }))
      .toEqual({ status: 'rejected', reason: 'invalid_input', settlement });
  });

  it.each([true, false])('rejects accessor/hidden fields without reading getters (%s)', accessor => {
    const query = withHostileProperty(secondaryActivationFixture, 'focus', accessor);
    expect(isSecondaryFocusActivationQuery(query)).toBe(false);
    expect(activateSecondaryFocus(query).status).toBe('rejected');
    const hostileRecord = withHostileProperty(secondaryActivationFixture.settlement, 'population', accessor);
    expect(allocatePopulationIncrement({ settlement: hostileRecord, increment: 1, fundingConfirmed: true }))
      .toEqual({ status: 'rejected', reason: 'invalid_input', settlement: hostileRecord });
    const hostileSettlement = withHostileProperty(secondaryActivationFixture, 'settlement', accessor);
    expect(() => activateSecondaryFocus(hostileSettlement)).not.toThrow();
  });

  it('rejects symbol, inherited and extra fields, never invoking inherited getters', () => {
    expect(isSecondaryFocusActivationQuery({ ...secondaryActivationFixture, [Symbol('extra')]: true })).toBe(false);
    expect(isSecondaryFocusActivationQuery(Object.create(secondaryActivationFixture))).toBe(false);
    const query = { settlement: secondaryHistory(0), increment: 1, fundingConfirmed: true, tier: 'developed' };
    expect(isPopulationIncrementQuery(query)).toBe(false);
    expect(allocatePopulationIncrement(query)).toEqual({ status: 'rejected', reason: 'invalid_input', settlement: query.settlement });
  });
});