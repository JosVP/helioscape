import { describe, expect, it, vi } from 'vitest';
import { isPreparedDescentCandidateQuery, isPreparedDescentClaim,
  isPreparedDescentDestination } from './colonization-prepared-descent.validation';
import { getDescentCandidateEligibility, getPreparedDescentReachQuery } from '../systems/colonization/colonization-prepared-descent-candidate';
import { claimedDescent, descentCandidate, descentClaim,
  descentOrdinary } from '../systems/colonization/colonization-prepared-descent-test-fixtures';

describe('exact descent unknown-input guards and full source/claim proof', () => {
  it.each(['terminator', 'remain_aloft', 'cloud', 'marine'])('no new ordinary descent target for %s', environment => {
    const query = descentCandidate();
    expect(isPreparedDescentDestination({ ...query.destination, environment })).toBe(false);
    expect(isPreparedDescentCandidateQuery({ ...query, destination: { ...query.destination, environment } })).toBe(false);
    expect(isPreparedDescentClaim({ ...descentClaim(query), destination: { ...query.destination, environment } })).toBe(false);
  });

  it.each([0.1, -1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects invalid source population %s before missing gates', population => {
    const query = descentCandidate();
    const cloud = { ...query.currentCloudRecord, population };
    expect(getDescentCandidateEligibility({ ...query, currentCloudRecord: cloud, settlements: [cloud],
      ordinaryReach: null, ordinaryEnvironmentPermission: null })).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('rejects wrong world, duplicate IDs/sites/regions and aggregate unsafe residents', () => {
    const query = descentCandidate();
    const cloud = query.currentCloudRecord;
    const bad: readonly unknown[] = [
      { ...query, settlements: [{ ...cloud, planetId: 'mars' }] },
      { ...query, settlements: [cloud, cloud] },
      { ...query, settlements: [cloud, { ...cloud, id: 'other' }] },
      { ...query, settlements: [cloud, descentOrdinary(), descentOrdinary('a', 'second')] },
      { ...query, currentCloudRecord: { ...cloud, population: Number.MAX_SAFE_INTEGER },
        settlements: [{ ...cloud, population: Number.MAX_SAFE_INTEGER }, descentOrdinary()] },
    ];
    for (const input of bad) expect(isPreparedDescentCandidateQuery(input)).toBe(false);
  });

  it.each(['id', 'name', 'siteId', 'primaryFocus', 'population', 'foundedYear'] as const)
  ('latest cloud snapshot must match source %s exactly', key => {
    const query = descentCandidate();
    const changed = { id: 'wrong', name: 'Renamed', siteId: 'another', primaryFocus: 'agriculture', population: 18, foundedYear: 2108 };
    expect(isPreparedDescentCandidateQuery({ ...query, currentCloudRecord: { ...query.currentCloudRecord, [key]: changed[key] } })).toBe(false);
  });

  it.each(['queryYear', 'requestedLandingYear'] as const)('rejects invalid date %s', key => {
    const query = descentCandidate();
    for (const date of [-1, NaN, Infinity, 2000, undefined]) {
      expect(isPreparedDescentCandidateQuery({ ...query, [key]: date })).toBe(false);
    }
    expect(isPreparedDescentCandidateQuery({ ...query, requestedLandingYear: query.queryYear })).toBe(true);
    expect(isPreparedDescentCandidateQuery({ ...query, settlements: [{ ...query.currentCloudRecord, foundedYear: 2400 }] })).toBe(false);
  });

  it('future/stale claims and duplicate source/destination identities reject', () => {
    const query = claimedDescent(descentCandidate(true, 'c'));
    const claim = query.ownClaim;
    if (claim === null) throw new Error('Missing claim');
    for (const changed of [
      { queriedYear: 2301 }, { queriedYear: 2000 }, { requestedLandingYear: 2299 },
      { source: { ...claim.source, population: 18 } },
    ]) expect(isPreparedDescentCandidateQuery({ ...query, pendingDescentClaims: [{ ...claim, ...changed }] })).toBe(false);
    expect(isPreparedDescentCandidateQuery({ ...query, pendingDescentClaims: [claim, claim] })).toBe(false);
    expect(isPreparedDescentCandidateQuery({ ...query, pendingDescentClaims: [claim, { ...claim,
      reservationId: 'other', destination: { ...claim.destination, regionId: 'd' } }] })).toBe(false);
    const other = { ...claim.source, id: 'other-source', siteId: 'other-site' };
    expect(isPreparedDescentCandidateQuery({ ...query, ordinaryReach: null, settlements: [...query.settlements, other],
      pendingDescentClaims: [claim, { ...claim, source: other, reservationId: 'other' }] })).toBe(false);
  });

  it('own full payload/date/source identity proved before excluding exactly its reservation', () => {
    const query = claimedDescent();
    const claim = query.ownClaim;
    if (claim === null) throw new Error('Missing claim');
    for (const ownClaim of [
      { ...claim, reservationId: 'arbitrary' }, { ...claim, queriedYear: 2299 },
      { ...claim, requestedLandingYear: 2302 }, { ...claim, source: { ...claim.source, name: 'Stale' } },
      { ...claim, destination: { ...claim.destination, environment: 'coastal' } },
    ]) {
      expect(isPreparedDescentCandidateQuery({ ...query, ownClaim })).toBe(false);
      expect(getPreparedDescentReachQuery({ ...query, ownClaim })).toBeNull();
    }
    expect(isPreparedDescentCandidateQuery({ ...query, requestedLandingYear: 2302 })).toBe(false);
    expect(isPreparedDescentCandidateQuery({ ...query, pendingDescentClaims: [] })).toBe(false);
  });

  it('proves exact Venus/descent/region/reservation ownership; unmatched descent claim rejects', () => {
    const query = claimedDescent(descentCandidate(true, 'c'));
    if (query.ordinaryReach === null) throw new Error('Missing reach');
    const reservation = query.ordinaryReach.state.reservations[0];
    for (const changed of [{ kind: 'ordinary_founding' }, { planetId: 'mars' }, { regionId: 'd' }, { id: 'other' }]) {
      expect(isPreparedDescentCandidateQuery({ ...query, ordinaryReach: { ...query.ordinaryReach,
        state: { ...query.ordinaryReach.state, reservations: [{ ...reservation, ...changed }] } } })).toBe(false);
    }
    expect(isPreparedDescentCandidateQuery({ ...query, ownClaim: null, pendingDescentClaims: [] })).toBe(false);
  });

  it('rejects fabricated/omitted ordinary anchors, regional cloud anchors and permission identity mismatch', () => {
    const query = descentCandidate(true, 'c');
    if (query.ordinaryReach === null) throw new Error('Missing reach');
    const cloud = query.ordinaryReach.state.residents.find(item => item.kind === 'cloud');
    const modifications = [[cloud], [...query.ordinaryReach.state.residents,
      { id: 'fabricated', kind: 'ordinary', planetId: 'venus', regionId: 'e' }],
    query.ordinaryReach.state.residents.map(item => item.kind === 'cloud' ? { ...item, regionId: 'e' } : item)];
    for (const residents of modifications) expect(isPreparedDescentCandidateQuery({ ...query, ordinaryReach: {
      ...query.ordinaryReach, state: { ...query.ordinaryReach.state, residents } } })).toBe(false);
    for (const changed of [{ planetId: 'mars' }, { regionId: 'e' }, { environment: 'coastal' }]) {
      expect(isPreparedDescentCandidateQuery({ ...query,
        ordinaryEnvironmentPermission: { ...query.ordinaryEnvironmentPermission, ...changed } })).toBe(false);
    }
  });

  it('rejects sparse/accessor/hidden/symbol/prototype inputs without evaluating getters', () => {
    const query = descentCandidate();
    const getter = vi.fn(() => query.currentCloudRecord.name);
    const accessor = Object.defineProperty({ ...query.currentCloudRecord }, 'name', { enumerable: true, get: getter });
    const sparse: unknown[] = Array(1);
    const bad: readonly unknown[] = [null, {}, { ...query, currentCloudRecord: accessor },
      { ...query, settlements: sparse }, { ...query, pendingDescentClaims: sparse },
      { ...query, currentCloudRecord: { ...query.currentCloudRecord, secondaryFocus: null } },
      { ...query, [Symbol('hidden')]: 1 }, Object.create(query),
      Object.defineProperty({ ...query }, 'queryYear', { enumerable: false, value: 2300 }),
      { ...query, settlements: [{ ...descentOrdinary(), population: 1.5 }], ordinaryEnvironmentPermission: null },
    ];
    for (const value of bad) expect(isPreparedDescentCandidateQuery(value)).toBe(false);
    expect(getter).not.toHaveBeenCalled();
  });

  it.each([0, Number.MAX_SAFE_INTEGER])('accepts exact safe source count %s without coercion', population => {
    const query = descentCandidate();
    const cloud = { ...query.currentCloudRecord, population };
    expect(isPreparedDescentCandidateQuery({ ...query, currentCloudRecord: cloud, settlements: [cloud] })).toBe(true);
  });

  it('validates unrelated full ordinary dates and descriptor-safe reach arrays', () => {
    const query = descentCandidate(true, 'c');
    const future = query.settlements.map(record => record.kind === 'ordinary' ? { ...record, foundedYear: 2400 } : record);
    expect(isPreparedDescentCandidateQuery({ ...query, settlements: future, ordinaryEnvironmentPermission: null })).toBe(false);
    if (query.ordinaryReach === null) throw new Error('Missing reach');
    const getter = vi.fn(() => []);
    const state = Object.defineProperty({ ...query.ordinaryReach.state }, 'reservations', { enumerable: true, get: getter });
    expect(isPreparedDescentCandidateQuery({ ...query, ordinaryReach: { ...query.ordinaryReach, state } })).toBe(false);
    expect(isPreparedDescentCandidateQuery({ ...query, ordinaryReach: { ...query.ordinaryReach,
      state: { ...query.ordinaryReach.state, residents: Array(2) } } })).toBe(false);
    expect(getter).not.toHaveBeenCalled();
  });
});