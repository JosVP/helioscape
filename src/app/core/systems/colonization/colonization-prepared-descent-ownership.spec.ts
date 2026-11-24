import { describe, expect, it } from 'vitest';
import { getDescentCandidateEligibility, getPreparedDescentReachQuery } from './colonization-prepared-descent-candidate';
import { reservePreparedDescent } from './colonization-prepared-descent-reservation';
import { claimedDescent, descentCandidate, descentClaim } from './colonization-prepared-descent-test-fixtures';

describe('prepared descent fresh ownership and independent reservations', () => {
  it('retains other full descent claim and founding reservation when proposing new claim', () => {
    const base = descentCandidate(true, 'c');
    if (base.ordinaryReach === null) throw new Error('Missing reach');
    const other = { ...base.currentCloudRecord, id: 'cloud-other', siteId: 'site-other', name: 'Other Cloud' };
    const claim = { ...descentClaim(base, 'other-descent'), source: other,
      destination: { ...base.destination, regionId: 'e' } };
    const candidateQuery = { ...base, settlements: [...base.settlements, other], pendingDescentClaims: [claim],
      ordinaryReach: { ...base.ordinaryReach, state: { residents: [...base.ordinaryReach.state.residents,
        { kind: 'cloud', planetId: 'venus', id: other.id }], reservations: [
        { kind: 'ordinary_descent', planetId: 'venus', regionId: 'e', id: claim.reservationId },
        { kind: 'ordinary_founding', planetId: 'venus', regionId: 'd', id: 'other-founding' }] } } };
    const before = structuredClone(candidateQuery);
    const result = reservePreparedDescent({ candidateQuery, reservationId: 'new-descent' });
    if (result.status !== 'proposed') throw new Error('Expected new proposal');
    expect(result.reachStateProposal.reservations.slice(0, 2)).toEqual(candidateQuery.ordinaryReach.state.reservations);
    expect(candidateQuery).toEqual(before);
    expect(candidateQuery.pendingDescentClaims[0]).toEqual(claim);
    expect(Object.isFrozen(claim.source)).toBe(false);
    expect(getDescentCandidateEligibility({ ...candidateQuery, destination: { ...base.destination, regionId: 'e' },
      ordinaryEnvironmentPermission: { ...base.destination, regionId: 'e', eligibility: { eligible: true } } }))
      .toEqual({ status: 'blocked', reason: 'reserved' });
  });

  it('unknown own reference cannot steal another cloud claim or alter claimed landing date', () => {
    const base = claimedDescent(descentCandidate(true, 'c'));
    if (base.ordinaryReach === null || base.ownClaim === null) throw new Error('Missing claim');
    const cloud = { ...base.currentCloudRecord, id: 'cloud-other', siteId: 'site-other', name: 'Other Cloud' };
    expect(getDescentCandidateEligibility({ ...base, currentCloudRecord: cloud, settlements: [...base.settlements, cloud],
      ordinaryReach: { ...base.ordinaryReach, state: { ...base.ordinaryReach.state,
        residents: [...base.ordinaryReach.state.residents, { id: cloud.id, planetId: 'venus', kind: 'cloud' }] } } }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
    const claim = { ...base.ownClaim, requestedLandingYear: 2302 };
    expect(getDescentCandidateEligibility({ ...base, pendingDescentClaims: [claim] }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('fresh query can advance to landing date, never beyond stale landing date', () => {
    const query = claimedDescent();
    expect(getDescentCandidateEligibility({ ...query, queryYear: 2301 })).toMatchObject({ status: 'available' });
    expect(getDescentCandidateEligibility({ ...query, queryYear: 2302 }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('latest same-year growth invalidates claimed full source snapshot, no stale carry', () => {
    const query = claimedDescent();
    const latest = { ...query.currentCloudRecord, population: query.currentCloudRecord.population + 1 };
    expect(getDescentCandidateEligibility({ ...query, currentCloudRecord: latest, settlements: [latest] }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('the internal fresh adapter copies and freezes only outputs, including permission closure', () => {
    const query = claimedDescent();
    const adapter = getPreparedDescentReachQuery(query);
    if (adapter === null || query.ordinaryReach === null) throw new Error('Expected adapter');
    expect(adapter.state.reservations).toEqual([]);
    expect(query.ordinaryReach.state.reservations).toHaveLength(1);
    expect(adapter.graph).not.toBe(query.ordinaryReach.graph);
    expect(adapter.state.residents).not.toBe(query.ordinaryReach.state.residents);
    expect(Object.isFrozen(adapter.graph.regions[0]?.neighborRegionIds)).toBe(true);
    expect(Object.isFrozen(query.ordinaryReach.graph.regions)).toBe(false);
    const region = adapter.graph.regions[0];
    if (!region) throw new Error('Missing region');
    const permission = adapter.environmentEligibility(region, adapter.request);
    expect(Object.isFrozen(permission)).toBe(true);
    expect(permission).not.toBe(query.ordinaryEnvironmentPermission?.eligibility);
  });

  it('unrelated malformed claimed occupancy rejects even when shared reach dependency is missing', () => {
    const query = claimedDescent(descentCandidate(true, 'a'));
    expect(getDescentCandidateEligibility({ ...query, ordinaryReach: null, ordinaryEnvironmentPermission: null }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});