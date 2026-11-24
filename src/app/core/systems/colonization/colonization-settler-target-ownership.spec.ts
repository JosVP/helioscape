import { describe, expect, it } from 'vitest';
import { getSettlerTargetAvailability } from './colonization-settler-target-availability';
import { cloudSettlerQuery, ordinarySettlerQuery, ordinarySettlerTarget } from './colonization-settler-test-fixtures';

describe('strict complete prepared pending claims and ownership', () => {
  it('requires current complete pending payload, not a bare project ID or assumed reservation', () => {
    const base = ordinarySettlerQuery();
    expect(getSettlerTargetAvailability({ ...base, pendingOrdinaryProjects: [{ reservationId: 'claim-b',
      target: { projectId: 'project-b' } }] })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(getSettlerTargetAvailability({ ...base, pendingOrdinaryProjects: [], ordinaryReach: null }))
      .toEqual({ status: 'blocked', reason: 'pending_claim_missing' });
    expect(getSettlerTargetAvailability({ ...base, pendingOrdinaryProjects: [], ordinaryReach: base.ordinaryReach }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('every identity metadata mismatch blocks before hypothetical exclusion', () => {
    const base = ordinarySettlerQuery();
    const target = ordinarySettlerTarget();
    for (const changed of [{ settlementId: 'changed' }, { settlementName: 'Changed Home' },
      { regionId: 'c' }, { primaryFocus: 'city' }, { investmentPresetId: 'basic' }]) {
      expect(getSettlerTargetAvailability({ ...base, target: { ...target, ...changed } }))
        .toEqual({ status: 'blocked', reason: 'pending_claim_mismatch' });
    }
    const cloud = cloudSettlerQuery();
    for (const changed of [{ name: 'Changed Cloud' }, { settlementId: 'changed' }, { siteId: 'sky-a' },
      { primaryFocus: 'agriculture' }, { investmentPresetId: 'basic' }]) {
      expect(getSettlerTargetAvailability({ ...cloud, target: { ...cloud.target, ...changed } }))
        .toEqual({ status: 'blocked', reason: 'pending_claim_mismatch' });
    }
  });

  it('requires actual reservation ID, region, kind and world; never strips an arbitrary other claim', () => {
    const base = ordinarySettlerQuery();
    if (base.ordinaryReach === null) throw new Error('Expected reach');
    for (const changed of [{ id: 'wrong' }, { regionId: 'c' }, { kind: 'ordinary_descent' }, { planetId: 'venus' }]) {
      expect(getSettlerTargetAvailability({ ...base, ordinaryReach: { ...base.ordinaryReach,
        state: { ...base.ordinaryReach.state, reservations: [{ id: 'claim-b', kind: 'ordinary_founding',
          planetId: 'mars', regionId: 'b', ...changed }] } } }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    expect(getSettlerTargetAvailability({ ...base, pendingOrdinaryProjects: base.pendingOrdinaryProjects.map(claim =>
      ({ ...claim, reservationId: 'wrong' })) })).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('rejects malformed/unknown site/name/focus/speed in complete supplied project facts behind missing dependencies', () => {
    const cloud = cloudSettlerQuery();
    for (const changed of [{ siteId: 'not-authored' }, { name: '<img>' }, { primaryFocus: 'mining' },
      { investmentPresetId: 'instant' }, { planetId: 'mars' }]) {
      const target = { ...cloud.target, ...changed };
      expect(getSettlerTargetAvailability({ ...cloud, target, ordinaryReach: null,
        pendingCloudProjects: [{ target }] })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    const base = ordinarySettlerQuery();
    const target = { ...ordinarySettlerTarget(), settlementName: 'x' };
    expect(getSettlerTargetAvailability({ ...base, target, ordinaryReach: null,
      pendingOrdinaryProjects: [{ target, reservationId: 'claim-b' }] }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('duplicate projects, settlement IDs, names, locations and reservation ownership reject', () => {
    const base = ordinarySettlerQuery();
    const claim = base.pendingOrdinaryProjects[0];
    if (!claim) throw new Error('Expected claim');
    for (const changed of [{}, { projectId: 'other' }, { settlementId: 'other' }, { regionId: 'c' }]) {
      expect(getSettlerTargetAvailability({ ...base, ordinaryReach: null, pendingOrdinaryProjects: [claim,
        { target: { ...claim.target, ...changed }, reservationId: 'other' }] }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    expect(getSettlerTargetAvailability({ ...base, ordinaryReach: null, pendingOrdinaryProjects: [claim,
      { target: { ...claim.target, projectId: 'other', settlementId: 'other', settlementName: 'Other', regionId: 'c' },
        reservationId: claim.reservationId }] })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(getSettlerTargetAvailability({ ...base, pendingOrdinaryProjects: [{ ...claim,
      target: { ...claim.target, settlementName: ' home ' } }] }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('crossworld and fake project anchors reject complete facts instead of extending reach', () => {
    const base = ordinarySettlerQuery();
    if (base.ordinaryReach === null) throw new Error('Expected reach');
    expect(getSettlerTargetAvailability({ ...base, settlements: base.settlements.map(record => ({ ...record, planetId: 'venus' })) }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(getSettlerTargetAvailability({ ...base, ordinaryReach: { ...base.ordinaryReach,
      state: { ...base.ordinaryReach.state, residents: [...base.ordinaryReach.state.residents,
        { id: 'project-b', kind: 'ordinary', planetId: 'mars', regionId: 'c' }] } } }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(getSettlerTargetAvailability({ ...base, settlements: [], ordinaryReach: base.ordinaryReach }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});