import { describe, expect, it } from 'vitest';
import type { HypotheticalSettlerFlight, SettlerAccountingQuery } from '../../models/colonization-settler.model';
import type { SettlerTargetAvailabilityQuery } from '../../models/colonization-settler-target-query.model';
import { isSettlerTargetAvailabilityQuery } from '../../models/colonization-settler-target-query.validation';
import { getSettlerAccounting } from './colonization-settler-accounting';
import { getSettlerTargetAvailability } from './colonization-settler-target-availability';
import { ordinarySettlerQuery, ordinarySettlerTarget, settlerDraft, settlerFlight }
  from './colonization-settler-test-fixtures';

function flight(id: string, settlers: number): HypotheticalSettlerFlight {
  return { ...settlerFlight(), id, allocationId: `source-${id}`, settlers };
}

/** Synthetic disconnected a | b-c-d-e; pending projects cannot bridge components. */
function pendingChain(): SettlerTargetAvailabilityQuery {
  const base = ordinarySettlerQuery();
  if (base.ordinaryReach === null) throw new Error('Expected reach fixture');
  const projects = ['b', 'c', 'd', 'e'].map(regionId => ({
    target: { ...ordinarySettlerTarget(), projectId: `project-${regionId}`,
      settlementId: `future-${regionId}`, settlementName: `Horizon ${regionId}`, regionId },
    reservationId: `claim-${regionId}`,
  }));
  const target = projects[3]?.target;
  if (!target) throw new Error('Expected chain endpoint');
  return { ...base, target, pendingOrdinaryProjects: projects,
    ordinaryEnvironmentPermission: { planetId: 'mars', regionId: 'e', environment: 'surface',
      eligibility: { eligible: true } }, ordinaryReach: {
      graph: { ...base.ordinaryReach.graph, regions: base.ordinaryReach.graph.regions.map(region => ({
        ...region, neighborRegionIds: region.id === 'a' ? [] : region.neighborRegionIds.filter(id => id !== 'a'),
      })) }, state: { ...base.ordinaryReach.state, reservations: projects.map(project => ({
        id: project.reservationId, kind: 'ordinary_founding', planetId: 'mars', regionId: project.target.regionId,
      })) },
    } };
}

describe('Plan06 pure disjoint partition and complete-world stress', () => {
  it('conserves MAX_SAFE across caller-built allocation/flight/resident partitions and permutations', () => {
    const draft = settlerDraft();
    const otherFlights = [flight('old-a', 3), flight('old-b', 5), flight('old-c', 13)];
    const unallocatedOnEarth = Number.MAX_SAFE_INTEGER - 47;
    // These are independent hypothetical snapshots, NOT dispatch/arrival commands.
    const snapshots: readonly SettlerAccountingQuery[] = [
      { unallocatedOnEarth, allocations: [draft], inFlight: otherFlights, residentPopulation: 19 },
      { unallocatedOnEarth, allocations: [], inFlight: [...otherFlights,
        { ...flight('new', 7), allocationId: draft.id }], residentPopulation: 19 },
      { unallocatedOnEarth, allocations: [], inFlight: otherFlights, residentPopulation: 26 },
    ];
    const before = structuredClone(snapshots);
    const expected = [[7, 21, 19], [0, 28, 19], [0, 21, 26]];
    snapshots.forEach((input, index) => {
      const buckets = expected[index];
      if (!buckets) throw new Error('Expected partition');
      const result = { status: 'ready', totals: { unallocated: unallocatedOnEarth,
        allocated: buckets[0], inFlight: buckets[1], resident: buckets[2], allPeople: Number.MAX_SAFE_INTEGER } };
      expect(getSettlerAccounting(input)).toEqual(result);
      expect(getSettlerAccounting({ ...input, inFlight: [...input.inFlight].reverse() })).toEqual(result);
    });
    expect(snapshots).toEqual(before);
  });

  it('rejects a multi-flight subtotal one person beyond MAX_SAFE regardless of ordering', () => {
    const flights = [flight('huge', Number.MAX_SAFE_INTEGER - 2), flight('small-a', 1), flight('small-b', 2)];
    for (const inFlight of [flights, [...flights].reverse()]) {
      expect(getSettlerAccounting({ unallocatedOnEarth: 0, allocations: [], inFlight, residentPopulation: 0 }))
        .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    }
  });

  it('multiple pending claims never create a bridge into a disconnected resident-free component', () => {
    const input = pendingChain();
    const before = structuredClone(input);
    expect(isSettlerTargetAvailabilityQuery(input)).toBe(true);
    expect(getSettlerTargetAvailability(input)).toEqual({ status: 'blocked', reason: 'unreachable' });
    expect(getSettlerTargetAvailability({ ...input, pendingOrdinaryProjects: [...input.pendingOrdinaryProjects].reverse() }))
      .toEqual({ status: 'blocked', reason: 'unreachable' });
    expect(input).toEqual(before);
  });

  it('zero anchors plus several pending roots reject the complete snapshot without excluding any claim', () => {
    const base = pendingChain();
    if (base.ordinaryReach === null) throw new Error('Expected reach');
    const input = { ...base, settlements: [], ordinaryReach: { ...base.ordinaryReach,
      state: { ...base.ordinaryReach.state, residents: [] } } };
    const reservations = input.ordinaryReach.state.reservations;
    reservations.forEach(Object.freeze);
    Object.freeze(reservations);
    expect(isSettlerTargetAvailabilityQuery(input)).toBe(false);
    expect(getSettlerTargetAvailability(input)).toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(input.ordinaryReach.state.reservations).toBe(reservations);
    expect(reservations.map(item => item.id)).toEqual(['claim-b', 'claim-c', 'claim-d', 'claim-e']);
  });

  it('unrelated outpost occupancy remains intact and cannot become an ordinary reach anchor', () => {
    const base = pendingChain();
    if (base.ordinaryReach === null) throw new Error('Expected reach');
    // A real occupied site cannot simultaneously carry a founding reservation.
    const input = { ...base, pendingOrdinaryProjects: base.pendingOrdinaryProjects.filter(claim => claim.target.regionId !== 'c'),
      ordinaryReach: { ...base.ordinaryReach, state: { ...base.ordinaryReach.state,
      reservations: base.ordinaryReach.state.reservations.filter(claim => claim.regionId !== 'c'),
      residents: [...base.ordinaryReach.state.residents,
        { id: 'remote-outpost', kind: 'outpost' as const, planetId: 'mars', regionId: 'c' }] } } };
    const before = structuredClone(input);
    expect(isSettlerTargetAvailabilityQuery(input)).toBe(true);
    expect(getSettlerTargetAvailability(input)).toEqual({ status: 'blocked', reason: 'unreachable' });
    expect(input).toEqual(before);
  });

  it('late incoherent unrelated claims reject ahead of every missing-dependency gate', () => {
    const base = pendingChain();
    const gates = ['focusDefinitions', 'investmentPresets', 'namePolicy', 'ordinaryReach',
      'ordinaryEnvironmentPermission', 'cloudSites'] as const;
    for (const gate of gates) {
      const input = { ...base, [gate]: null, pendingOrdinaryProjects: base.pendingOrdinaryProjects.map((claim, index) =>
        index === 2 ? { ...claim, target: { ...claim.target, settlementName: 'Home' } } : claim) };
      const before = structuredClone(input);
      expect(isSettlerTargetAvailabilityQuery(input), gate).toBe(false);
      expect(getSettlerTargetAvailability(input), gate).toEqual({ status: 'rejected', reason: 'invalid_input' });
      expect(input).toEqual(before);
    }
  });
});