import { describe, expect, it } from 'vitest';
import { getDescentCandidateEligibility, getPreparedDescentReachQuery } from './colonization-prepared-descent-candidate';
import { prepareDescentCarry } from './colonization-prepared-descent-carry';
import { reservePreparedDescent } from './colonization-prepared-descent-reservation';
import { getRegionFoundingEligibility } from './colonization-reach';
import { claimedDescent, descentCandidate, descentCarryQuery,
  descentClaim } from './colonization-prepared-descent-test-fixtures';

describe('prepared descent compound ownership and civic boundaries', () => {
  it.each(['agriculture', 'city'] as const)(
    'carries %s at exact safe aggregate maximum without changing any nested civic fact', primaryFocus => {
      const base = descentCandidate(true, 'c');
      const source = { ...base.currentCloudRecord, primaryFocus, population: Number.MAX_SAFE_INTEGER - 1 };
      const candidate = { ...base, currentCloudRecord: source,
        settlements: base.settlements.map(record => record.kind === 'cloud' ? source : record) };
      const query = { ...descentCarryQuery(candidate), historicalFacts: {
        firstMillion: { settlementId: source.id, year: 2250 }, centennials: { [source.id]: 2207, pioneer: 2200 },
        firstSurfaceDescent: { settlementId: 'pioneer', year: 2150 }, formerCapitalSettlementIds: ['pioneer'],
        capitalOvertaking: { capitalSettlementId: 'pioneer', overtakingSettlementId: source.id, year: 2251 } } };
      const before = structuredClone(query);
      const result = prepareDescentCarry(JSON.parse(JSON.stringify(query)));
      if (result.status !== 'proposed') throw new Error('Expected exact maximum carry');
      expect(result.proposal.preservedCivic).toEqual({ id: source.id, name: source.name, planetId: 'venus',
        population: Number.MAX_SAFE_INTEGER - 1, foundedYear: source.foundedYear, primaryFocus,
        originSiteId: source.siteId, historicalCapitalSettlementId: source.id, historicalFacts: query.historicalFacts });
      expect(result.proposal).toMatchObject({ descendedYear: 2301, landingPolicy: 'approval_required', funding: 'unfunded' });
      for (const fact of [result.proposal.preservedCivic.historicalFacts.centennials,
        result.proposal.preservedCivic.historicalFacts.capitalOvertaking,
        result.proposal.preservedCivic.historicalFacts.formerCapitalSettlementIds]) expect(Object.isFrozen(fact)).toBe(true);
      expect(query).toEqual(before);
      query.historicalFacts.centennials.pioneer = 2201;
      query.historicalFacts.formerCapitalSettlementIds.splice(0);
      expect(result.proposal.preservedCivic.historicalFacts).toEqual(before.historicalFacts);
      const overflow = { ...source, population: Number.MAX_SAFE_INTEGER };
      expect(prepareDescentCarry({ ...query, candidateQuery: { ...candidate, currentCloudRecord: overflow,
        settlements: candidate.settlements.map(record => record.kind === 'cloud' ? overflow : record),
        ordinaryReach: null, ordinaryEnvironmentPermission: null } }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    });

  it('excludes only exact own claim amid reordered valid claims; pending sites never extend reach', () => {
    const base = claimedDescent(descentCandidate(true, 'c'));
    if (!base.ordinaryReach || !base.ownClaim) throw new Error('Missing own claim');
    const other = { ...base.currentCloudRecord, id: 'other-cloud', siteId: 'other-site', name: 'Other Cloud' };
    const claim = { ...descentClaim(base, 'other-claim'), source: other,
      destination: { ...base.destination, regionId: 'b' } };
    const query = { ...base, settlements: [other, ...base.settlements].reverse(),
      pendingDescentClaims: [claim, base.ownClaim], ownClaim: structuredClone(base.ownClaim),
      ordinaryReach: { ...base.ordinaryReach, state: {
        residents: [...base.ordinaryReach.state.residents, { id: other.id, kind: 'cloud' as const, planetId: 'venus' as const }].reverse(),
        reservations: [{ id: 'founding-d', kind: 'ordinary_founding' as const, planetId: 'venus' as const, regionId: 'd' },
          { id: claim.reservationId, kind: 'ordinary_descent' as const, planetId: 'venus' as const, regionId: 'b' },
          ...base.ordinaryReach.state.reservations] } } };
    const before = structuredClone(query);
    const adapter = getPreparedDescentReachQuery(query);
    if (!adapter) throw new Error('Expected proven adapter');
    expect(adapter.state.reservations.map(item => item.id)).toEqual(['founding-d', 'other-claim']);
    expect(getDescentCandidateEligibility(query)).toMatchObject({ status: 'available', hops: 2 });
    for (const regionId of ['b', 'd', 'e']) {
      const result = getRegionFoundingEligibility({ ...adapter, request: { ...adapter.request, regionId } });
      expect(result).toMatchObject({ eligible: false, reason: regionId === 'e' ? 'unreachable' : 'reserved' });
    }
    expect(query).toEqual(before);
    expect(getPreparedDescentReachQuery({ ...query, ownClaim: { ...query.ownClaim, reservationId: 'founding-d' } })).toBeNull();
  });

  it('rejects impossible double first roots before own exclusion or a missing permission gate', () => {
    const base = claimedDescent();
    if (!base.ordinaryReach) throw new Error('Missing reach');
    expect(getPreparedDescentReachQuery(base)?.state.reservations).toEqual([]);
    const query = { ...base, ordinaryReach: { ...base.ordinaryReach, state: { ...base.ordinaryReach.state,
      reservations: [...base.ordinaryReach.state.reservations,
        { id: 'independent-root', kind: 'ordinary_founding' as const, planetId: 'venus' as const, regionId: 'a' }] } } };
    expect(getPreparedDescentReachQuery(query)).toBeNull();
    expect(prepareDescentCarry(descentCarryQuery({ ...query, ordinaryEnvironmentPermission: null })))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(query.ordinaryReach.state.reservations).toHaveLength(2);
  });

  it('JSON checkpoint carry at exact landing year does not consume ownership or allow a second reservation', () => {
    const base = claimedDescent(descentCandidate(true, 'c'));
    const query = { ...base, queryYear: base.requestedLandingYear };
    const before = structuredClone(query);
    const carry = prepareDescentCarry(JSON.parse(JSON.stringify(descentCarryQuery(query))));
    expect(carry).toMatchObject({ status: 'proposed', proposal: { descendedYear: 2301, landingPolicy: 'approval_required' } });
    expect(reservePreparedDescent({ candidateQuery: query, reservationId: 'second-reservation' }))
      .toEqual({ status: 'rejected', reason: 'existing_claim' });
    expect(prepareDescentCarry(descentCarryQuery(query))).toEqual(carry);
    expect(query).toEqual(before);
    expect(getDescentCandidateEligibility({ ...query, queryYear: query.queryYear + 1 }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('rejects unrelated impossible pending source/history facts before both missing dependencies', () => {
    const base = descentCandidate(true, 'c');
    const other = { ...base.currentCloudRecord, id: 'future-cloud', siteId: 'future-site', name: 'Future Cloud' };
    const claim = { ...descentClaim(base, 'unrelated-descent'), source: other,
      destination: { ...base.destination, regionId: 'e' } };
    const candidate = { ...base, settlements: [...base.settlements, other], pendingDescentClaims: [claim],
      ordinaryReach: null, ordinaryEnvironmentPermission: null };
    const query = descentCarryQuery(candidate);
    expect(prepareDescentCarry(query)).toEqual({ status: 'approval_required', reason: 'reach_facts' });
    for (const patch of [{ queriedYear: 2301 }, { requestedLandingYear: 2299 },
      { source: { ...other, foundedYear: 2301 } }, { source: { ...other, population: other.population + 1 } }]) {
      expect(prepareDescentCarry({ ...query, candidateQuery: { ...candidate,
        pendingDescentClaims: [{ ...claim, ...patch }] } })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    expect(prepareDescentCarry({ ...query, historicalFacts: { ...query.historicalFacts,
      firstSurfaceDescent: { settlementId: other.id, year: 2300 } } }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});