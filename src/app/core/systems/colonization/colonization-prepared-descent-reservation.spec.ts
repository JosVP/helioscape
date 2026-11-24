import { describe, expect, it } from 'vitest';
import { reservePreparedDescent } from './colonization-prepared-descent-reservation';
import { getDescentCandidateEligibility } from './colonization-prepared-descent-candidate';
import { claimedDescent, descentCandidate } from './colonization-prepared-descent-test-fixtures';

describe('unfunded prepared descent reservation proposal', () => {
  it('copies/freezes proposal, not input; full new claim rechecks as own candidate', () => {
    const candidateQuery = descentCandidate();
    const before = structuredClone(candidateQuery);
    const result = reservePreparedDescent({ candidateQuery, reservationId: 'descent-new' });
    if (result.status !== 'proposed' || candidateQuery.ordinaryReach === null) throw new Error('Expected proposal');
    expect(result.funding).toBe('unfunded');
    expect(result.claim.source).toEqual(candidateQuery.currentCloudRecord);
    expect(result.claim.source).not.toBe(candidateQuery.currentCloudRecord);
    expect(result.claim.destination).not.toBe(candidateQuery.destination);
    expect(Object.isFrozen(result.claim.source)).toBe(true);
    expect(Object.isFrozen(result.reachStateProposal.residents[0])).toBe(true);
    expect(Object.isFrozen(candidateQuery.currentCloudRecord)).toBe(false);
    expect(Object.isFrozen(candidateQuery.destination)).toBe(false);
    expect(candidateQuery).toEqual(before);
    const fresh = { ...candidateQuery, ordinaryReach: { ...candidateQuery.ordinaryReach, state: result.reachStateProposal },
      pendingDescentClaims: [result.claim], ownClaim: result.claim };
    expect(getDescentCandidateEligibility(fresh)).toMatchObject({ status: 'available' });
    expect(reservePreparedDescent({ candidateQuery: fresh, reservationId: 'second' }))
      .toEqual({ status: 'rejected', reason: 'existing_claim' });
    expect(reservePreparedDescent({ candidateQuery: { ...fresh, ownClaim: null }, reservationId: 'descent-new' }))
      .toEqual({ status: 'blocked', reason: 'source_reserved' });
  });

  it('does not claim repeated same-year stale proposals are atomic commits', () => {
    const candidateQuery = descentCandidate();
    const query = { candidateQuery, reservationId: 'same-year' };
    expect(reservePreparedDescent(query)).toEqual(reservePreparedDescent(query));
    expect(candidateQuery.pendingDescentClaims).toEqual([]);
    expect(candidateQuery.ordinaryReach?.state.reservations).toEqual([]);
  });

  it('duplicate reservation ID is rejected without cancelling other founding work', () => {
    const candidate = descentCandidate(true, 'c');
    if (candidate.ordinaryReach === null) throw new Error('Missing fixture reach');
    const candidateQuery = { ...candidate, ordinaryReach: { ...candidate.ordinaryReach,
      state: { ...candidate.ordinaryReach.state, reservations: [{ id: 'already-used', kind: 'ordinary_founding',
        planetId: 'venus', regionId: 'e' }] } } };
    expect(reservePreparedDescent({ candidateQuery, reservationId: 'already-used' }))
      .toEqual({ status: 'rejected', reason: 'duplicate_reservation_id' });
    const result = reservePreparedDescent({ candidateQuery, reservationId: 'new' });
    if (result.status !== 'proposed') throw new Error('Expected proposal');
    expect(result.reachStateProposal.reservations[0]).toEqual(candidateQuery.ordinaryReach.state.reservations[0]);
    expect(candidateQuery.ordinaryReach.state.reservations).toHaveLength(1);
  });

  it('does not reserve blocked, unapproved, malformed or existing-own candidates', () => {
    expect(reservePreparedDescent({ candidateQuery: descentCandidate(true), reservationId: 'x' }))
      .toEqual({ status: 'blocked', reason: 'unreachable' });
    expect(reservePreparedDescent({ candidateQuery: { ...descentCandidate(), ordinaryEnvironmentPermission: null }, reservationId: 'x' }))
      .toEqual({ status: 'approval_required', reason: 'environment_permission' });
    expect(reservePreparedDescent({ candidateQuery: claimedDescent(), reservationId: 'x' }))
      .toEqual({ status: 'rejected', reason: 'existing_claim' });
    expect(reservePreparedDescent({ candidateQuery: descentCandidate(), reservationId: '' }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('round-trips prepared metadata only, not the active save schema', () => {
    const query = { candidateQuery: descentCandidate(), reservationId: 'json-claim' };
    expect(JSON.parse(JSON.stringify(reservePreparedDescent(query)))).toEqual(reservePreparedDescent(JSON.parse(JSON.stringify(query))));
  });
});