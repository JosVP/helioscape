import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, ColonizationState,
  OrdinarySettlementRecord, PlanetColonizationState, RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import { advancePlanetColonization } from './colonization-simulation';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';

const definition = marsJson as unknown as ColonizationPlanetDefinition;
const tuning = sharedJson as unknown as ColonizationSharedData;

describe('colonization deterministic transitions', () => {
  it('does not dispatch funded allocations outside the annual coordinator', () => {
    const queued = makeState({});
    const pool = poolWithMarsAllocation(60_000);
    const departed = advancePlanetColonization(queued, 2200, definition, tuning,
      'mars_phase_1_warming', undefined, undefined, false, pool);
    expect(departed.earthSettlerPool.allocations).toHaveLength(1);
    expect(departed.state.earthSettlerTransits).toEqual([]);
  });

  it('matches yearly chemical departures and arrivals after a skipped-year jump', () => {
    const start = makeState({});
    const startPool = poolWithMarsAllocation(60_000);
    const direct = advancePlanetColonization(start, 2088, definition, tuning,
      'mars_phase_1_warming', undefined, undefined, false, startPool);
    let yearly = start;
    let yearlyPool = startPool;
    for (let year = 2034; year <= 2088; year += 1) {
      const result = advancePlanetColonization(yearly, year, definition, tuning,
        'mars_phase_1_warming', undefined, undefined, false, yearlyPool);
      yearly = result.state;
      yearlyPool = result.earthSettlerPool;
    }
    expect(direct.state).toEqual(yearly);
    expect(direct.earthSettlerPool).toEqual(yearlyPool);
    expect(direct.state.earthSettlerTransits).toEqual([]);
  });

  it('does not dispatch an unfunded numeric allocation on fusion unlock', () => {
    const queued = makeState({});
    const departed = advancePlanetColonization(queued, 2033, definition, tuning,
      'mars_phase_1_warming', undefined, undefined, true, poolWithMarsAllocation(60_000));
    expect(departed.earthSettlerPool.allocations).toHaveLength(1);
    expect(departed.state.earthSettlerTransits).toEqual([]);
  });

  it('does not dispatch from an unallocated shared pool after fusion unlock', () => {
    const result = advancePlanetColonization(makeState({}), 2065, definition, tuning,
      'mars_phase_1_warming', undefined, undefined, true,
      { ...poolWithMarsAllocation(0), availableSettlers: 60_000 });

    expect(result.earthSettlerPool.availableSettlers).toBe(60_000);
    expect(result.state.earthSettlerTransits).toEqual([]);
  });

  it('reconciles an already persisted transit once at its actual fractional arrival', () => {
    const city = makeSettlement('mars_elysium', 100_000, 'city');
    const start = { ...makeState({ city }), earthSettlerTransits: [{
      id: 'existing', allocationId: 'allocation-existing',
      target: { kind: 'existing_settlement' as const, planetId: 'mars' as const,
        settlementId: 'city' },
      settlers: 10_000, paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      launchedYear: 2034.25, arrivalYear: 2038.25, propulsionMode: 'chemical' as const,
    }] };
    const before = advancePlanetColonization(start, 2038, definition, tuning, 'mars_phase_1_warming');
    expect(before.state.earthSettlerTransits).toHaveLength(1);
    const arrived = advancePlanetColonization(before.state, 2045, definition, tuning, 'mars_phase_1_warming');
    expect(arrived.state.settlements['city'].population).toBe(110_000);
    expect(arrived.state.earthSettlerTransits).toEqual([]);
    expect(arrived.state.fundedSupportCohorts).toContainEqual(expect.objectContaining({
      source: 'settler_arrival', arrivalYear: 2038.25, residentCount: 10_000,
    }));
    expect(arrived.events).toContainEqual(expect.objectContaining({
      kind: 'settlers_arrived', transitionId: 'settlers-arrival:existing',
      arrivalYear: 2038.25, settlementName: 'Settlement',
    }));
    const repeated = advancePlanetColonization(arrived.state, 2045, definition, tuning, 'mars_phase_1_warming');
    expect(repeated.state.settlements['city'].population).toBe(110_000);
    expect(repeated.events).toEqual([]);
  });

  it('emits material projection changes idempotently without legacy score milestones', () => {
    const arcadia = makeSettlement('mars_arcadia', 2_000_000);
    const start = { ...makeState({ arcadia }),
      lastProjectionPhaseId: 'mars_phase_1_warming' };
    const first = advancePlanetColonization(start, 2033, definition, tuning,
      'mars_phase_bio');
    expect(first.events.some((event) => event.kind === 'regional_projection')).toBe(true);
    const repeated = advancePlanetColonization(first.state, 2033, definition, tuning,
      'mars_phase_bio');
    expect(repeated.events).toEqual([]);
  });
});

function makeState(settlements: Record<string, RegionalOrCloudSettlementRecord>): PlanetColonizationState {
  return { ...createColonizationPlanetTestState('mars'), isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'],
    earthSettlerTransits: [], settlements, commitments: [],
    lastSimulatedYear: 2033,
    lastProjectionPhaseId: 'mars_phase_1_warming', completedTransitionIds: [],
    cloudSettlementProjects: {},
    historicalFacts: emptyHistory() };
}

function poolWithMarsAllocation(amount: number): ColonizationState['earthSettlerPool'] {
  return { availableSettlers: 0, allocations: [{ id: 'allocation',
    target: { kind: 'ordinary_founding', planetId: 'mars', projectId: 'project',
      settlementId: 'city', settlementName: 'City', regionId: 'mars_elysium',
      environment: 'surface', primaryFocus: 'agriculture', investmentPresetId: 'basic' },
    settlers: amount, reservedCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    createdYear: 2033 }],
    firstUnlockYear: 2033, lastGrantYear: 2033 };
}

function emptyHistory() {
  return { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null };
}

function makeSettlement(regionId: string, population: number, id?: string): OrdinarySettlementRecord {
  return { kind: 'ordinary', id: id ?? (regionId === 'mars_elysium' ? 'elysium' : 'arcadia'),
    name: 'Settlement', planetId: 'mars', regionId, environment: 'surface',
    primaryFocus: 'agriculture', foundedYear: 2033, population, secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}
