import { describe, expect, it } from 'vitest';
import { getDescentCandidateEligibility } from './colonization-prepared-descent-candidate';
import { descentCandidate, descentOrdinary, claimedDescent } from './colonization-prepared-descent-test-fixtures';

describe('prepared UNFUNDED ordinary Venus descent candidates', () => {
  it.each(['a', 'b', 'c', 'd', 'e'])('first descent can establish any eligible unoccupied region %s', regionId => {
    expect(getDescentCandidateEligibility(descentCandidate(false, regionId))).toEqual({ status: 'available',
      funding: 'unfunded', permissionAuthority: 'caller_hypothesis', hops: null });
  });

  it.each([['b', 1], ['c', 2]] as const)('actual Pioneer anchor reaches %s in %s hops', (regionId, hops) => {
    expect(getDescentCandidateEligibility(descentCandidate(true, regionId))).toMatchObject({ status: 'available', hops });
  });

  it.each(['d', 'e'])('later descent blocks third or fourth hop %s', regionId => {
    expect(getDescentCandidateEligibility(descentCandidate(true, regionId))).toEqual({ status: 'blocked', reason: 'unreachable' });
  });

  it('clouds alone do not add ordinary anchors; occupied remains the shared reason', () => {
    expect(getDescentCandidateEligibility(descentCandidate(true, 'a'))).toEqual({ status: 'blocked', reason: 'occupied' });
    expect(getDescentCandidateEligibility(descentCandidate(false, 'e'))).toMatchObject({ hops: null });
  });

  it.each(['surface', 'coastal', 'underwater'] as const)('requires explicit CURRENT permission for %s, not old two stars', environment => {
    const query = descentCandidate();
    const candidate = { ...query, destination: { ...query.destination, environment },
      ordinaryEnvironmentPermission: { planetId: 'venus', regionId: 'e', environment, eligibility: { eligible: true } } };
    expect(getDescentCandidateEligibility(candidate)).toMatchObject({ status: 'available' });
    expect(getDescentCandidateEligibility({ ...candidate, ordinaryEnvironmentPermission: null }))
      .toEqual({ status: 'approval_required', reason: 'environment_permission' });
  });

  it('reports supplied environmental reason without turning a hypothesis into runtime permission', () => {
    const query = descentCandidate();
    expect(getDescentCandidateEligibility({ ...query, ordinaryEnvironmentPermission: {
      ...query.destination, eligibility: { eligible: false, reason: 'd7_unapproved_underwater' } } }))
      .toEqual({ status: 'blocked', reason: 'environment_ineligible', environmentReason: 'd7_unapproved_underwater' });
    expect(getDescentCandidateEligibility({ ...query, ordinaryReach: null }))
      .toEqual({ status: 'approval_required', reason: 'reach_facts' });
  });

  it('returns shared unknown target, reservation and pending root reasons', () => {
    const query = descentCandidate(true, 'c');
    if (query.ordinaryReach === null) throw new Error('Missing reach');
    const reserved = { ...query, ordinaryReach: { ...query.ordinaryReach, state: { ...query.ordinaryReach.state,
      reservations: [{ kind: 'ordinary_founding', planetId: 'venus', regionId: 'c', id: 'founding' }] } } };
    expect(getDescentCandidateEligibility(reserved)).toEqual({ status: 'blocked', reason: 'reserved' });
    const first = descentCandidate();
    if (first.ordinaryReach === null) throw new Error('Missing reach');
    expect(getDescentCandidateEligibility({ ...first, ordinaryReach: { ...first.ordinaryReach,
      state: { ...first.ordinaryReach.state, reservations: [{ kind: 'ordinary_founding', planetId: 'venus',
        regionId: 'a', id: 'first' }] } } })).toEqual({ status: 'blocked', reason: 'pending_network_root' });
    expect(getDescentCandidateEligibility(descentCandidate(true, 'unknown')))
      .toEqual({ status: 'blocked', reason: 'unknown_target' });
  });

  it('only rechecks a proven own reservation and leaves competing reservations intact', () => {
    const query = claimedDescent(descentCandidate(true, 'c'));
    if (query.ordinaryReach === null) throw new Error('Missing reach');
    const pending = { ...query, ordinaryReach: { ...query.ordinaryReach, state: { ...query.ordinaryReach.state,
      reservations: [...query.ordinaryReach.state.reservations, { kind: 'ordinary_founding', planetId: 'venus',
        regionId: 'e', id: 'other' }] } } };
    expect(getDescentCandidateEligibility(pending)).toMatchObject({ status: 'available', hops: 2 });
    expect(pending.ordinaryReach.state.reservations).toHaveLength(2);
    expect(getDescentCandidateEligibility({ ...query, ownClaim: null })).toEqual({ status: 'blocked', reason: 'source_reserved' });
  });

  it('own reservation is no anchor: fresh unreachable candidate remains unreachable', () => {
    expect(getDescentCandidateEligibility(claimedDescent(descentCandidate(true, 'e'))))
      .toEqual({ status: 'blocked', reason: 'unreachable' });
  });

  it('second cloud pending first root cannot seed a later network', () => {
    const first = claimedDescent();
    if (first.ordinaryReach === null) throw new Error('Missing reach');
    const cloud = { ...first.currentCloudRecord, id: 'other-cloud', siteId: 'other-site', name: 'Other Cloud' };
    expect(getDescentCandidateEligibility({ ...first, currentCloudRecord: cloud, ownClaim: null,
      settlements: [...first.settlements, cloud], destination: { ...first.destination, regionId: 'b' },
      ordinaryEnvironmentPermission: { planetId: 'venus', regionId: 'b', environment: 'surface', eligibility: { eligible: true } },
      ordinaryReach: { ...first.ordinaryReach, state: { ...first.ordinaryReach.state, residents: [
        ...first.ordinaryReach.state.residents, { id: cloud.id, kind: 'cloud', planetId: 'venus' }] } } }))
      .toEqual({ status: 'blocked', reason: 'pending_network_root' });
  });

  it('validates unrelated current ordinary records rather than accepting fabricated anchors', () => {
    const query = descentCandidate();
    expect(getDescentCandidateEligibility({ ...query, settlements: [...query.settlements, descentOrdinary()] }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});