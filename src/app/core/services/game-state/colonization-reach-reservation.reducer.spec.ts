import { describe, expect, it } from 'vitest';
import type { PreparedRegionReachState,
  RegionReachGraph } from '../../models/colonization-reach.model';
import { getRegionFoundingEligibility } from '../../systems/colonization/colonization-reach';
import { emptyReachState, ordinaryResident, reachGraph, reachQuery,
  reachState } from '../../systems/colonization/colonization-reach-test-fixtures';
import { reserveOrdinaryRegion } from './colonization-reach-reservation.reducer';

describe('preparation-only atomic ordinary reach reservation', () => {
  it('commits one first root, then rejects stale competing founding/descent previews', () => {
    const firstPreview = reachQuery('a');
    const competingPreview = reachQuery('island', emptyReachState, 'ordinary_descent');
    expect(getRegionFoundingEligibility(firstPreview).eligible).toBe(true);
    expect(getRegionFoundingEligibility(competingPreview).eligible).toBe(true);
    const first = reserveOrdinaryRegion(firstPreview, 'first');
    if (!first.accepted) throw new Error('Expected root acceptance');
    for (const regionId of ['a', 'b', 'island']) {
      const rejected = reserveOrdinaryRegion({ ...competingPreview, state: first.state,
        request: { ...competingPreview.request, regionId } }, `competing_${regionId}`);
      expect(rejected).toEqual({ accepted: false, state: first.state,
        reason: 'pending_network_root' });
      expect(rejected.state).toBe(first.state);
    }
    expect(first.state.residents).toEqual([]);
    expect(first.state.reservations).toEqual([
      { id: 'first', kind: 'ordinary_founding', planetId: 'venus', regionId: 'a' },
    ]);
  });

  it('a first descent reserves the identical singleton root contract', () => {
    const first = reserveOrdinaryRegion(reachQuery('island', emptyReachState,
      'ordinary_descent'), 'descent');
    if (!first.accepted) throw new Error('Expected descent acceptance');
    expect(first.state.reservations[0].kind).toBe('ordinary_descent');
    const rejected = reserveOrdinaryRegion(reachQuery('a', first.state), 'founding');
    expect(rejected.accepted).toBe(false);
    expect(rejected).toMatchObject({ reason: 'pending_network_root' });
  });

  it('serializes prepared reservation facts through JSON, without live save wiring', () => {
    const first = reserveOrdinaryRegion(reachQuery('d'), 'root');
    if (!first.accepted) throw new Error('Expected root acceptance');
    const roundTrip = JSON.parse(JSON.stringify(first.state)) as PreparedRegionReachState;
    expect(roundTrip).toEqual(first.state);
    expect(reserveOrdinaryRegion(reachQuery('a', roundTrip, 'ordinary_descent'), 'other'))
      .toEqual({ accepted: false, state: roundTrip, reason: 'pending_network_root' });
    expect(roundTrip).not.toHaveProperty('pendingNetworkRoot');
  });

  it('rechecks target/ID conflicts against latest state and returns identical rejected state', () => {
    const initial = reachState([ordinaryResident]);
    const preview = reachQuery('c', initial);
    const first = reserveOrdinaryRegion(preview, 'pending');
    if (!first.accepted) throw new Error('Expected bounded acceptance');
    expect(reserveOrdinaryRegion({ ...preview, state: first.state }, 'stale'))
      .toEqual({ accepted: false, state: first.state, reason: 'reserved' });
    expect(reserveOrdinaryRegion(reachQuery('b', first.state), 'pending'))
      .toEqual({ accepted: false, state: first.state, reason: 'duplicate_reservation_id' });
    expect(initial.reservations).toEqual([]);
  });

  it('rechecks latest authored graph rather than caching a successful preview', () => {
    const state = reachState([ordinaryResident]);
    expect(getRegionFoundingEligibility(reachQuery('c', state)).eligible).toBe(true);
    const latestGraph: RegionReachGraph = { ...reachGraph, regions: reachGraph.regions.map(
      (region) => region.id === 'a' ? { ...region, neighborRegionIds: [] }
        : region.id === 'b' ? { ...region, neighborRegionIds: ['c'] } : region) };
    expect(reserveOrdinaryRegion({ ...reachQuery('c', state), graph: latestGraph }, 'stale'))
      .toEqual({ accepted: false, state, reason: 'unreachable' });
  });

  it('rechecks caller current environment at commit, including descent', () => {
    const preview = reachQuery('a', emptyReachState, 'ordinary_descent');
    expect(getRegionFoundingEligibility(preview).eligible).toBe(true);
    const rejected = reserveOrdinaryRegion({ ...preview,
      environmentEligibility: () => ({ eligible: false, reason: 'current_gate_closed' }) }, 'id');
    expect(rejected).toEqual({ accepted: false, state: emptyReachState,
      reason: 'environment_ineligible', environmentReason: 'current_gate_closed' });
  });

  it('does not mutate frozen requests/state and freezes accepted facts', () => {
    const state = reachState([ordinaryResident]);
    const query = reachQuery('b', state);
    const before = JSON.stringify(query);
    const result = reserveOrdinaryRegion(query, 'id');
    if (!result.accepted) throw new Error('Expected acceptance');
    expect(JSON.stringify(query)).toBe(before);
    expect(Object.isFrozen(result.state)).toBe(true);
    expect(Object.isFrozen(result.state.reservations)).toBe(true);
    expect(Object.isFrozen(result.state.reservations[0])).toBe(true);
    expect(result.state.residents[0]).not.toBe(ordinaryResident);
    expect(result.state.reservations[0]).not.toBe(query.request);
  });

  it('unknown targets reject unchanged and malformed state throws before commit', () => {
    expect(reserveOrdinaryRegion(reachQuery('missing'), 'id'))
      .toEqual({ accepted: false, state: emptyReachState, reason: 'unknown_target' });
    expect(() => reserveOrdinaryRegion(reachQuery('a'), '')).toThrow('requires an ID');
    const pending = { id: 'one', kind: 'ordinary_founding' as const,
      planetId: 'venus' as const, regionId: 'b' };
    expect(() => reserveOrdinaryRegion(reachQuery('d', { residents: [], reservations: [
      pending, { ...pending, id: 'two', regionId: 'c' },
    ] }), 'third')).toThrow('More than one pending ordinary network root');
  });

  it.each(['', ' ', '\t\n'])('rejects blank identity %j without normalizing it', id => {
    expect(() => reserveOrdinaryRegion(reachQuery('a'), id)).toThrow('requires an ID');
    expect(() => reserveOrdinaryRegion(reachQuery('b', reachState([
      { ...ordinaryResident, id },
    ])), 'valid')).toThrow('reach resident');
    const state: PreparedRegionReachState = { residents: [ordinaryResident], reservations: [
      { id, kind: 'ordinary_founding', planetId: 'venus', regionId: 'c' },
    ] };
    expect(() => reserveOrdinaryRegion(reachQuery('b', state), 'valid')).toThrow('reach reservation');
  });
});