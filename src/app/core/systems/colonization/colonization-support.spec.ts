import { describe, expect, it } from 'vitest';
import { getFirstYearSupportOffset } from './colonization-support';

describe('getFirstYearSupportOffset', () => {
  it.each(['founding', 'settler_arrival'] as const)(
    'covers a %s cohort in its first full active year only', source => {
      expect(getFirstYearSupportOffset({
        source, residentCount: 20_000, arrivalYear: 2040, annualSettlementYear: 2041,
      })).toEqual({ status: 'ready', supportedResidents: 20_000 });
      expect(getFirstYearSupportOffset({
        source, residentCount: 20_000, arrivalYear: 2040, annualSettlementYear: 2040,
      })).toEqual({ status: 'ready', supportedResidents: 0 });
      expect(getFirstYearSupportOffset({
        source, residentCount: 20_000, arrivalYear: 2040, annualSettlementYear: 2042,
      })).toEqual({ status: 'ready', supportedResidents: 0 });
    });

  it.each(['population_investment', 'natural_birth'] as const)(
    'does not offset %s residents', source => {
      expect(getFirstYearSupportOffset({
        source, residentCount: 20_000, arrivalYear: 2040, annualSettlementYear: 2041,
      })).toEqual({ status: 'ready', supportedResidents: 0 });
    });

  it.each([
    null,
    {},
    { source: 'founding', residentCount: 0, arrivalYear: 2040, annualSettlementYear: 2041 },
    { source: 'settler_arrival', residentCount: 1.5, arrivalYear: 2040, annualSettlementYear: 2041 },
    { source: 'population_investment', residentCount: 10, arrivalYear: -1, annualSettlementYear: 2041 },
    { source: 'unknown', residentCount: 10, arrivalYear: 2040, annualSettlementYear: 2041 },
  ])('rejects malformed or unsafe cohort inputs: %j', query => {
    expect(getFirstYearSupportOffset(query)).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('offsets a fractional arrival in the first full year after its closing boundary', () => {
    const cohort = { source: 'settler_arrival', residentCount: 10_000, arrivalYear: 2040.5 };
    expect(getFirstYearSupportOffset({ ...cohort, annualSettlementYear: 2041 }))
      .toEqual({ status: 'ready', supportedResidents: 0 });
    expect(getFirstYearSupportOffset({ ...cohort, annualSettlementYear: 2042 }))
      .toEqual({ status: 'ready', supportedResidents: 10_000 });
    expect(getFirstYearSupportOffset({ ...cohort, annualSettlementYear: 2043 }))
      .toEqual({ status: 'ready', supportedResidents: 0 });
  });

  it('rejects extra keys and unsafe year overflow', () => {
    expect(getFirstYearSupportOffset({
      source: 'founding', residentCount: 10, arrivalYear: 2040, annualSettlementYear: 2041,
      unpaid: true,
    })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(getFirstYearSupportOffset({
      source: 'founding', residentCount: 10, arrivalYear: Number.MAX_SAFE_INTEGER,
      annualSettlementYear: Number.MAX_SAFE_INTEGER,
    })).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});
