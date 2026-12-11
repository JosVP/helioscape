import { describe, expect, it } from 'vitest';
import { FOCUS_RESOURCE } from '../../models/colonization-production.model';
import type { RegionalRolePotentialQuery } from '../../models/colonization-regional-role-potential.model';
import { isRegionalRolePotentialResult } from '../../models/colonization-regional-role-potential.validation';
import { economyTuning, freezeData } from './colonization-production-consumption-test-fixtures';
import { getRegionalRolePotential } from './colonization-regional-role-potential';

const query: RegionalRolePotentialQuery = { softCapacity: 2_250_000, focus: 'agriculture',
  matchingStars: 3, outputModifier: 1, economyTuning };

describe('approved D3 regional role potential', () => {
  it.each(['agriculture', 'mining', 'city'] as const)('derives full %s potential from shared capacity', focus => {
    for (const matchingStars of [1, 2, 3, 4, 5] as const) {
      const result = getRegionalRolePotential({ ...query, focus, matchingStars, outputModifier: 1.2 });
      expect(result).toEqual({ status: 'ready', focus, fullRoleProductionPerYear:
        query.softCapacity * economyTuning.productionPerResidentYear[FOCUS_RESOURCE[focus]]
        * economyTuning.starModifiers[matchingStars] * 1.2 });
      expect(isRegionalRolePotentialResult(result)).toBe(true);
    }
  });

  it('accepts fractional capacity without converting it to existing residents or rounding', () => {
    expect(getRegionalRolePotential({ ...query, softCapacity: 1.25 }))
      .toEqual({ status: 'ready', focus: 'agriculture', fullRoleProductionPerYear: 1.5 });
  });

  it.each(['agriculture', 'mining', 'city'] as const)('D10 zero matching stars give zero %s potential', focus => {
    expect(getRegionalRolePotential({ ...query, focus, matchingStars: 0 }))
      .toEqual({ status: 'ready', focus, fullRoleProductionPerYear: 0 });
  });

  it.each(['economyTuning', 'outputModifier'] as const)('missing/null %s gates; undefined rejects', key => {
    const omitted = { ...query };
    delete omitted[key];
    const reason = key === 'economyTuning' ? 'economy_tuning' : 'output_modifier';
    expect(getRegionalRolePotential(omitted)).toEqual({ status: 'approval_required', reason });
    expect(getRegionalRolePotential({ ...query, [key]: null })).toEqual({ status: 'approval_required', reason });
    expect(getRegionalRolePotential({ ...query, [key]: undefined })).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('uses guarded arithmetic to recover an extreme intermediate without losing final output', () => {
    const result = getRegionalRolePotential({ ...query, softCapacity: 2, outputModifier: 0.25,
      economyTuning: { ...economyTuning, productionPerResidentYear: {
        food: Number.MAX_VALUE, minerals: 0, components: 0 } } });
    expect(result).toMatchObject({ status: 'ready', fullRoleProductionPerYear: Number.MAX_VALUE * 0.5 });
    expect(getRegionalRolePotential({ ...query, softCapacity: 2, economyTuning: { ...economyTuning,
      productionPerResidentYear: { food: Number.MAX_VALUE, minerals: 0, components: 0 } } }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });

  it('recovers a subnormal intermediate with a large modifier but rejects genuine final underflow', () => {
    const tuning = { ...economyTuning, productionPerResidentYear: { food: Number.MIN_VALUE, minerals: 0, components: 0 } };
    const recovered = getRegionalRolePotential({ ...query, softCapacity: 1, matchingStars: 1,
      outputModifier: 1e308, economyTuning: tuning });
    expect(recovered.status).toBe('ready');
    if (recovered.status !== 'ready') throw new Error('Expected recovered potential');
    expect(recovered.fullRoleProductionPerYear / ((Number.MIN_VALUE * 1e308) * 0.4)).toBeCloseTo(1, 14);
    const lost = getRegionalRolePotential({ ...query, softCapacity: 1, outputModifier: 0.5, economyTuning: tuning });
    expect(lost).toEqual({ status: 'rejected', reason: 'arithmetic_precision' });
    expect(isRegionalRolePotentialResult(lost)).toBe(true);
  });

  it('explicit zero factors stay zero, even with extreme positive factors', () => {
    expect(getRegionalRolePotential({ ...query, outputModifier: 0, economyTuning: { ...economyTuning,
      productionPerResidentYear: { food: Number.MAX_VALUE, minerals: 0, components: 0 } } }))
      .toEqual({ status: 'ready', focus: 'agriculture', fullRoleProductionPerYear: 0 });
  });

  it('returns frozen reads without freezing or mutating caller facts', () => {
    const input = structuredClone(query);
    const before = structuredClone(input);
    const result = getRegionalRolePotential(input);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(input.economyTuning)).toBe(false);
    expect(input).toEqual(before);
    expect(getRegionalRolePotential(freezeData(input))).toEqual(result);
    expect(Object.isFrozen(getRegionalRolePotential(null))).toBe(true);
    expect(Object.isFrozen(getRegionalRolePotential({ ...query, economyTuning: null }))).toBe(true);
  });
});