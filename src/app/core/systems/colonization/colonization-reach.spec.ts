import { describe, expect, it } from 'vitest';
import type { OrdinaryReachRequestKind, PreparedRegionReachState,
  ReachResident } from '../../models/colonization-reach.model';
import { getRegionFoundingEligibility } from './colonization-reach';
import { emptyReachState, ordinaryResident, reachGraph,
  reachQuery, reachState } from './colonization-reach-test-fixtures';
import { validatePreparedRegionReachState } from './colonization-reach-state';

describe('prepared ordinary founding and descent eligibility', () => {
  const kinds: readonly OrdinaryReachRequestKind[] = ['ordinary_founding', 'ordinary_descent'];
  it.each(kinds)('%s can establish the first network in any unoccupied eligible region', (kind) => {
    for (const region of reachGraph.regions) {
      expect(getRegionFoundingEligibility(reachQuery(region.id, emptyReachState, kind)))
        .toEqual({ eligible: true, hops: null });
    }
  });

  it.each(kinds)('%s uses Pioneer anchors, empty intermediates and a strict two-hop limit', (kind) => {
    const state = reachState([ordinaryResident]);
    expect(getRegionFoundingEligibility(reachQuery('a', state, kind)))
      .toEqual({ eligible: false, reason: 'occupied' });
    expect(getRegionFoundingEligibility(reachQuery('b', state, kind)))
      .toEqual({ eligible: true, hops: 1 });
    expect(getRegionFoundingEligibility(reachQuery('c', state, kind)))
      .toEqual({ eligible: true, hops: 2 });
    for (const regionId of ['d', 'island']) {
      expect(getRegionFoundingEligibility(reachQuery(regionId, state, kind)))
        .toEqual({ eligible: false, reason: 'unreachable' });
    }
  });

  it.each(['cloud', 'terminator', 'outpost'] as const)('%s never anchors', (kind) => {
    const special: ReachResident = { kind, id: kind, planetId: 'venus' };
    expect(getRegionFoundingEligibility(reachQuery('island', reachState([special]))))
      .toEqual({ eligible: true, hops: null });
    const state = reachState([ordinaryResident, { ...special, regionId: 'c' }]);
    expect(getRegionFoundingEligibility(reachQuery('d', state)))
      .toEqual({ eligible: false, reason: 'unreachable' });
    expect(getRegionFoundingEligibility(reachQuery('c', state)))
      .toEqual({ eligible: false, reason: 'occupied' });
  });

  it('pending targets reserve but do not extend an existing network', () => {
    const state: PreparedRegionReachState = { residents: [ordinaryResident], reservations: [
      { id: 'pending', kind: 'ordinary_descent', planetId: 'venus', regionId: 'c' },
    ] };
    expect(getRegionFoundingEligibility(reachQuery('c', state)))
      .toEqual({ eligible: false, reason: 'reserved' });
    expect(getRegionFoundingEligibility(reachQuery('d', state)))
      .toEqual({ eligible: false, reason: 'unreachable' });
  });

  it('special residents cannot free an inferred pending network root', () => {
    const state: PreparedRegionReachState = { residents: [
      { kind: 'cloud', id: 'cloud', planetId: 'venus' },
      { kind: 'outpost', id: 'outpost', planetId: 'venus', regionId: 'c' },
      { kind: 'terminator', id: 'terminator', planetId: 'venus' },
    ], reservations: [{ id: 'pending', kind: 'ordinary_descent', planetId: 'venus', regionId: 'a' }] };
    expect(getRegionFoundingEligibility(reachQuery('island', state)))
      .toEqual({ eligible: false, reason: 'pending_network_root' });
  });

  it.each(kinds)('pending %s root blocks every competing founding/descent', (kind) => {
    const state: PreparedRegionReachState = { residents: [], reservations: [
      { id: 'first', kind, planetId: 'venus', regionId: 'a' },
    ] };
    for (const competing of kinds) {
      for (const region of reachGraph.regions) {
        expect(getRegionFoundingEligibility(reachQuery(region.id, state, competing)))
          .toEqual({ eligible: false, reason: 'pending_network_root' });
      }
    }
  });

  it('returns a typed unknown-target result, including the wrong planet', () => {
    expect(getRegionFoundingEligibility(reachQuery('missing')))
      .toEqual({ eligible: false, reason: 'unknown_target' });
    const query = reachQuery('a');
    expect(getRegionFoundingEligibility({ ...query,
      request: { ...query.request, planetId: 'mars' } }))
      .toEqual({ eligible: false, reason: 'unknown_target' });
  });

  it('requires explicit caller environmental permission even for a first descent', () => {
    const query = { ...reachQuery('island', emptyReachState, 'ordinary_descent'),
      environmentEligibility: () => ({ eligible: false as const, reason: 'approval_required' }) };
    expect(getRegionFoundingEligibility(query)).toEqual({ eligible: false,
      reason: 'environment_ineligible', environmentReason: 'approval_required' });
  });

  it('does not mutate frozen inputs or invent topology through disconnected regions', () => {
    const query = reachQuery('island', reachState([ordinaryResident]));
    const before = JSON.stringify(query);
    expect(getRegionFoundingEligibility(query)).toEqual({ eligible: false, reason: 'unreachable' });
    expect(JSON.stringify(query)).toBe(before);
  });

  it('validates duplicate reservation IDs/targets and multiple pending roots at boundary', () => {
    const first = { id: 'one', kind: 'ordinary_founding' as const,
      planetId: 'venus' as const, regionId: 'b' };
    for (const second of [{ ...first, regionId: 'c' }, { ...first, id: 'two' }]) {
      expect(() => validatePreparedRegionReachState(reachGraph, {
        residents: [ordinaryResident], reservations: [first, second],
      })).toThrow('duplicate');
    }
    expect(() => validatePreparedRegionReachState(reachGraph, { residents: [],
      reservations: [first, { ...first, id: 'two', regionId: 'c' }] }))
      .toThrow('More than one pending ordinary network root');
  });

  it('rejects malformed occupied/unknown facts, never tolerating invalid anchors', () => {
    expect(() => getRegionFoundingEligibility(reachQuery('b', reachState([
      { ...ordinaryResident, regionId: 'missing' },
    ])))).toThrow('Unknown');
    expect(() => getRegionFoundingEligibility(reachQuery('b', reachState([
      ordinaryResident, { ...ordinaryResident, id: 'another' },
    ])))).toThrow('occupied');
  });
});