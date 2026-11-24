import { describe, expect, it } from 'vitest';
import { getSettlerAnnualAvailability } from './colonization-settler-annual-availability';
import sharedData from '../../../../../public/data/colonization/shared.json';

describe('pure compressed annual settler availability', () => {
  it('requires explicit tuning; missing/null gate, supplied undefined rejects', () => {
    for (const input of [{ afterYear: 0, throughYear: 30 }, { afterYear: 0, throughYear: 30, policy: null }]) {
      expect(getSettlerAnnualAvailability(input)).toEqual({ status: 'approval_required', reason: 'annual_availability_tuning' });
    }
    expect(getSettlerAnnualAvailability({ afterYear: 0, throughYear: 30, policy: undefined }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('counts (after, through], synthetic 2k/year never changes live tuning', () => {
    const before = structuredClone(sharedData);
    expect(getSettlerAnnualAvailability({ afterYear: 2100, throughYear: 2130,
      policy: { settlersPerYear: 2000 } })).toEqual({ status: 'ready', proposal: {
      firstGrantYear: 2101, lastGrantYear: 2130, grantCount: 30, totalSettlers: 60000, settlersPerYear: 2000 } });
    expect(sharedData).toEqual(before);
  });

  it('empty interval has no grant, zero policy has zero people at annual opportunities', () => {
    expect(getSettlerAnnualAvailability({ afterYear: 7, throughYear: 7, policy: { settlersPerYear: 42 } }))
      .toEqual({ status: 'ready', proposal: { firstGrantYear: null, lastGrantYear: null,
        grantCount: 0, totalSettlers: 0, settlersPerYear: 42 } });
    expect(getSettlerAnnualAvailability({ afterYear: 0, throughYear: 2, policy: { settlersPerYear: 0 } }))
      .toEqual({ status: 'ready', proposal: { firstGrantYear: 1, lastGrantYear: 2,
        grantCount: 2, totalSettlers: 0, settlersPerYear: 0 } });
  });

  it('bounded cost over maximum interval; BigInt rejects even one-person overflow', () => {
    const huge = getSettlerAnnualAvailability({ afterYear: 0, throughYear: Number.MAX_SAFE_INTEGER,
      policy: { settlersPerYear: 1 } });
    expect(huge.status).toBe('ready');
    if (huge.status === 'ready') expect(huge.proposal.grantCount).toBe(Number.MAX_SAFE_INTEGER);
    expect(getSettlerAnnualAvailability({ afterYear: 0, throughYear: 2,
      policy: { settlersPerYear: Number.MAX_SAFE_INTEGER } })).toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });

  it('freezes output and never retains policy', () => {
    const policy = { settlersPerYear: 2 };
    const result = getSettlerAnnualAvailability({ afterYear: 0, throughYear: 1, policy });
    policy.settlersPerYear = 9;
    expect(Object.isFrozen(result)).toBe(true);
    if (result.status !== 'ready') throw new Error('Expected proposal');
    expect(Object.isFrozen(result.proposal)).toBe(true);
    expect(result.proposal.totalSettlers).toBe(2);
  });

  it.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '2', undefined])('rejects invalid year/rate %s', value => {
    expect(getSettlerAnnualAvailability({ afterYear: value, throughYear: 2, policy: { settlersPerYear: 1 } }).status).toBe('rejected');
    expect(getSettlerAnnualAvailability({ afterYear: 0, throughYear: value, policy: { settlersPerYear: 1 } }).status).toBe('rejected');
    expect(getSettlerAnnualAvailability({ afterYear: 0, throughYear: 2, policy: { settlersPerYear: value } }).status).toBe('rejected');
  });

  it('rejects malformed keys/prototypes/getters without executing accessors', () => {
    const valid = { afterYear: 0, throughYear: 1, policy: { settlersPerYear: 1 } };
    let reads = 0;
    for (const value of [[], Object.create(valid), { ...valid, approved: true },
      { ...valid, policy: { settlersPerYear: 1, paid: true } }, { ...valid, throughYear: -1 },
      Object.defineProperty({ ...valid }, 'afterYear', { enumerable: true, get: () => { reads++; return 0; } }),
      { ...valid, policy: Object.defineProperty({}, 'settlersPerYear', { enumerable: true, get: () => { reads++; return 1; } }) }]) {
      expect(getSettlerAnnualAvailability(value).status).toBe('rejected');
    }
    expect(reads).toBe(0);
  });
});