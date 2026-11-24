import { describe, expect, it } from 'vitest';
import { hasSamePreparedTerminatorClaim, isPreparedTerminatorClaim,
  isPreparedTerminatorCommissionClaim, isPreparedTerminatorExpansionClaim } from './colonization-prepared-terminator-claim.validation';
import { syntheticCommission, syntheticExpansion } from '../systems/colonization/colonization-prepared-terminator-test-fixtures';

describe('prepared UNFUNDED Terminator claim guards', () => {
  it('keeps distinct complete commission and expansion shapes', () => {
    expect(isPreparedTerminatorCommissionClaim(syntheticCommission())).toBe(true);
    expect(isPreparedTerminatorExpansionClaim(syntheticExpansion())).toBe(true);
    expect(isPreparedTerminatorCommissionClaim(syntheticExpansion())).toBe(false);
    expect(isPreparedTerminatorExpansionClaim(syntheticCommission())).toBe(false);
  });

  it.each(['population', 'residents', 'settlers', 'paidReceipt', 'durationYears', 'completionYear',
    'regionId', 'tier', 'developmentStage', 'primaryFocus', 'secondaryFocus', 'growth'])('rejects extra %s escape', key => {
    expect(isPreparedTerminatorClaim({ ...syntheticCommission(), [key]: 0 })).toBe(false);
    expect(isPreparedTerminatorClaim({ ...syntheticExpansion(), [key]: 0 })).toBe(false);
  });

  it.each(['projectId', 'cityId', 'routeId', 'name'])('requires commission %s', key => {
    const claim: Record<string, unknown> = { ...syntheticCommission() };
    delete claim[key];
    expect(isPreparedTerminatorClaim(claim)).toBe(false);
    expect(isPreparedTerminatorClaim({ ...syntheticCommission(), [key]: ' ' })).toBe(false);
  });

  it('rejects bad ownership, funding, dates and renamed kinds', () => {
    for (const patch of [{ planetId: 'mars' }, { funding: 'paid' }, { kind: 'cloud_project' },
      { claimedYear: -1 }, { claimedYear: Infinity }, { claimedYear: NaN }]) {
      expect(isPreparedTerminatorClaim({ ...syntheticCommission(), ...patch })).toBe(false);
    }
    expect(isPreparedTerminatorClaim({ ...syntheticExpansion(), name: 'Name' })).toBe(false);
    expect(isPreparedTerminatorClaim({ ...syntheticCommission(), claimedYear: 0 })).toBe(true);
  });

  it('rejects accessor, hidden, symbolic and inherited facts without invoking getters', () => {
    let read = false;
    const accessor = Object.defineProperty({ ...syntheticCommission() }, 'name', {
      enumerable: true, get: () => { read = true; return 'Name'; },
    });
    expect(isPreparedTerminatorClaim(accessor)).toBe(false);
    expect(read).toBe(false);
    expect(isPreparedTerminatorClaim(Object.defineProperty({ ...syntheticExpansion() }, 'hidden', { value: 1 }))).toBe(false);
    expect(isPreparedTerminatorClaim({ ...syntheticCommission(), [Symbol('escape')]: true })).toBe(false);
    expect(isPreparedTerminatorClaim(Object.create(syntheticCommission()))).toBe(false);
  });

  it('exact equality ignores key order but never substitutes ownership/name/date', () => {
    const claim = syntheticCommission();
    const { name, ...rest } = claim;
    expect(hasSamePreparedTerminatorClaim(claim, { name, ...rest })).toBe(true);
    for (const patch of [{ name: 'Other' }, { cityId: 'other' }, { routeId: 'other' }, { claimedYear: 11 }]) {
      expect(hasSamePreparedTerminatorClaim(claim, { ...claim, ...patch })).toBe(false);
    }
  });
});