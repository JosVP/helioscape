import { describe, expect, it } from 'vitest';
import { getRegionFoundingEligibility } from './colonization-reach';
import { getSettlerTargetAvailability } from './colonization-settler-target-availability';
import { ordinarySettlerQuery, ordinarySettlerTarget } from './colonization-settler-test-fixtures';

describe('owned claim exclusion boundary', () => {
  it('recognizes own claim while actual unrelated founding/descent claims remain blockers', () => {
    const base = ordinarySettlerQuery();
    if (base.ordinaryReach === null) throw new Error('Expected reach');
    const other = { ...ordinarySettlerTarget(), projectId: 'project-c', settlementId: 'future-c',
      settlementName: 'Other Home', regionId: 'c' };
    const reservations = [...base.ordinaryReach.state.reservations,
      { id: 'claim-c', kind: 'ordinary_founding' as const, planetId: 'mars' as const, regionId: 'c' },
      { id: 'descent-d', kind: 'ordinary_descent' as const, planetId: 'mars' as const, regionId: 'd' }];
    const input = { ...base,
      pendingOrdinaryProjects: [...base.pendingOrdinaryProjects, { target: other, reservationId: 'claim-c' }],
      ordinaryReach: { ...base.ordinaryReach, state: { ...base.ordinaryReach.state, reservations } } };
    const before = structuredClone(input);
    Object.freeze(reservations);
    reservations.forEach(Object.freeze);
    expect(getSettlerTargetAvailability(input)).toEqual({ status: 'available' });
    expect(input).toEqual(before);
    expect(input.ordinaryReach.state.reservations).toBe(reservations);
    expect(reservations.map(item => item.id)).toEqual(['claim-b', 'claim-c', 'descent-d']);
    // Read-only readiness is not real claim release: all three remain blockers.
    for (const regionId of ['b', 'c', 'd']) {
      expect(getRegionFoundingEligibility({ ...input.ordinaryReach,
        request: { kind: 'ordinary_founding', planetId: 'mars', regionId },
        environmentEligibility: () => ({ eligible: true }) }))
        .toEqual({ eligible: false, reason: 'reserved' });
    }
  });

  it('invalid full payload/current ownership or missing permission never releases a claim', () => {
    const base = ordinarySettlerQuery();
    const before = structuredClone(base);
    expect(getSettlerTargetAvailability({ ...base, target: { ...ordinarySettlerTarget(), settlementName: 'Changed' } }))
      .toEqual({ status: 'blocked', reason: 'pending_claim_mismatch' });
    expect(getSettlerTargetAvailability({ ...base, pendingOrdinaryProjects: base.pendingOrdinaryProjects.map(claim => ({
      ...claim, reservationId: 'foreign',
    })) })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(getSettlerTargetAvailability({ ...base, ordinaryEnvironmentPermission: null }))
      .toEqual({ status: 'approval_required', reason: 'environment_permission' });
    expect(base).toEqual(before);
  });
});