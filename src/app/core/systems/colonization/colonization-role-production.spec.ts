import { describe, expect, it } from 'vitest';
import { getRoleProduction } from './colonization-role-production';
import { economyTuning, roleQuery } from './colonization-production-consumption-test-fixtures';

describe('explicit assigned-role production arithmetic', () => {
  it.each(['agriculture', 'mining', 'city'] as const)('doubling assigned %s residents doubles output', focus => {
    const first = getRoleProduction({ ...roleQuery, focus });
    const doubled = getRoleProduction({ ...roleQuery, focus, assignedPopulation: roleQuery.assignedPopulation * 2 });
    expect(first.status).toBe('ready');
    expect(doubled.status).toBe('ready');
    if (first.status === 'ready' && doubled.status === 'ready') {
      expect(doubled.annualProduction).toBe(first.annualProduction * 2);
    }
  });

  it.each([1, 2, 3, 4, 5] as const)('uses exact authored %s-star modifier', matchingStars => {
    expect(getRoleProduction({ ...roleQuery, matchingStars })).toEqual({ status: 'ready', resource: 'food',
      annualProduction: 1_200_000 * economyTuning.starModifiers[matchingStars] });
  });

  it('outputModifier is explicit, independently testable and never inferred from City', () => {
    expect(getRoleProduction({ ...roleQuery, focus: 'city', assignedPopulation: 10, outputModifier: 0.25 }))
      .toEqual({ status: 'ready', resource: 'components', annualProduction: 0.75 });
  });

  it('permits fractional tonne rates/output and safe-integer resident counts', () => {
    expect(getRoleProduction({ ...roleQuery, assignedPopulation: 1 }))
      .toEqual({ status: 'ready', resource: 'food', annualProduction: 1.2 });
    expect(getRoleProduction({ ...roleQuery, assignedPopulation: 0.5 }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(getRoleProduction({ ...roleQuery, assignedPopulation: Number.MAX_SAFE_INTEGER + 1 }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('zero assigned positive-star residents and zero explicit modifier return ready zero', () => {
    expect(getRoleProduction({ ...roleQuery, assignedPopulation: 0 }))
      .toEqual({ status: 'ready', resource: 'food', annualProduction: 0 });
    expect(getRoleProduction({ ...roleQuery, outputModifier: 0 }))
      .toEqual({ status: 'ready', resource: 'food', annualProduction: 0 });
  });

  it.each(['economyTuning', 'outputModifier'] as const)('missing/null %s gates without a default', key => {
    const omitted = { ...roleQuery };
    delete omitted[key];
    const reason = key === 'economyTuning' ? 'economy_tuning' : 'output_modifier';
    expect(getRoleProduction(omitted)).toEqual({ status: 'approval_required', reason });
    expect(getRoleProduction({ ...roleQuery, [key]: null })).toEqual({ status: 'approval_required', reason });
    expect(getRoleProduction({ ...roleQuery, [key]: undefined })).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it.each(['agriculture', 'city', 'mining'] as const)('zero matching stars have explicit %s semantics', focus => {
    const result = getRoleProduction({ ...roleQuery, focus, matchingStars: 0 });
    expect(result).toEqual(focus === 'mining' ? { status: 'ready', resource: 'minerals', annualProduction: 0 }
      : { status: 'approval_required', reason: focus === 'agriculture' ? 'zero_fertility' : 'zero_habitability' });
  });

  it('explicit zero factors stay zero; genuinely overflowing final products reject', () => {
    expect(getRoleProduction({ ...roleQuery, outputModifier: 0, economyTuning: { ...economyTuning,
      productionPerResidentYear: { ...economyTuning.productionPerResidentYear, food: Number.MAX_VALUE } } }))
      .toEqual({ status: 'ready', resource: 'food', annualProduction: 0 });
    expect(getRoleProduction({ ...roleQuery, assignedPopulation: 1, matchingStars: 5,
      economyTuning: { ...economyTuning, productionPerResidentYear: { food: Number.MAX_VALUE, minerals: 0, components: 0 } } }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    expect(getRoleProduction({ ...roleQuery, outputModifier: Number.MAX_VALUE }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });

  it('rejects invalid supplied tuning even when zero Minerals could short-circuit', () => {
    expect(getRoleProduction({ ...roleQuery, focus: 'mining', matchingStars: 0, economyTuning: {} }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});