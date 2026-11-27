import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, DevelopmentCommitment,
  PlanetColonizationState, SettlementState,
} from '@app/core/models';
import { advancePlanetColonization } from './colonization-simulation';

const definition = marsJson as unknown as ColonizationPlanetDefinition;
const tuning = sharedJson as unknown as ColonizationSharedData;

describe('colonization deterministic transitions', () => {
  it('generates settlers on authored cadence across skipped years', () => {
    const start = makeState({});
    const direct = advancePlanetColonization(start, 2108, definition, tuning,
      'mars_phase_1_warming');
    let grouped = start;
    const groupedEvents = [];
    for (const year of [2040, 2058, 2090, 2108]) {
      const result = advancePlanetColonization(grouped, year, definition, tuning,
        'mars_phase_1_warming');
      grouped = result.state;
      groupedEvents.push(...result.events.filter((event) => event.kind === 'settlers_available'));
    }
    expect(direct.state).toEqual(grouped);
    expect(direct.state.availableSettlers).toBe(60_000);
    expect(direct.state.earthSettlerReserve).toBe(0);
    expect(direct.state.earthSettlerQueue).toBe(60_000);
    expect(direct.events.filter((event) => event.kind === 'settlers_available')).toHaveLength(1);
    expect(groupedEvents).toHaveLength(1);
  });

  it('moves an editable Earth queue through its authored chemical departure and arrival', () => {
    const queued = { ...makeState({}), lastSimulatedYear: 2082, lastSettlerGrantYear: 2082,
      earthSettlerReserve: 60_000 };
    const departed = advancePlanetColonization(queued, 2083, definition, tuning,
      'mars_phase_1_warming');
    expect(departed.state.earthSettlerQueue).toBe(0);
    expect(departed.state.earthSettlerTransits).toEqual([expect.objectContaining({
      launchedYear: 2083, arrivalYear: 2087, settlers: 60_000, propulsionMode: 'chemical',
    })]);

    const arrived = advancePlanetColonization(departed.state, 2087, definition, tuning,
      'mars_phase_1_warming');
    expect(arrived.state.earthSettlerTransits).toEqual([]);
    expect(arrived.state.availableSettlers).toBe(60_000);
  });

  it('matches yearly chemical departures and arrivals after a skipped-year jump', () => {
    const start = { ...makeState({}), earthSettlerQueue: 60_000 };
    const direct = advancePlanetColonization(start, 2088, definition, tuning, 'mars_phase_1_warming');
    let yearly = start;
    for (let year = 2034; year <= 2088; year += 1) {
      yearly = advancePlanetColonization(yearly, year, definition, tuning,
        'mars_phase_1_warming').state;
    }
    expect(direct.state).toEqual(yearly);
    expect(direct.state.availableSettlers).toBe(120_000);
    expect(direct.state.earthSettlerTransits).toEqual([]);
  });

  it('automatically departs held and queued settlers with fusion transit timing', () => {
    const queued = { ...makeState({}), earthSettlerReserve: 20_000, earthSettlerQueue: 40_000 };
    const departed = advancePlanetColonization(queued, 2033, definition, tuning,
      'mars_phase_1_warming', undefined, undefined, true);
    expect(departed.state.earthSettlerReserve).toBe(0);
    expect(departed.state.earthSettlerQueue).toBe(0);
    expect(departed.state.earthSettlerTransits).toEqual([expect.objectContaining({
      settlers: 60_000, launchedYear: 2033, arrivalYear: 2034, propulsionMode: 'fusion',
    })]);
  });

  it('launches fusion cadence grants in their grant years after a skipped-year jump', () => {
    const start = makeState({});
    const direct = advancePlanetColonization(start, 2065, definition, tuning,
      'mars_phase_1_warming', undefined, undefined, true).state;
    let yearly = start;
    for (let year = 2034; year <= 2065; year += 1) {
      yearly = advancePlanetColonization(yearly, year, definition, tuning,
        'mars_phase_1_warming', undefined, undefined, true).state;
    }
    expect(direct).toEqual(yearly);
    expect(direct.availableSettlers).toBe(60_000);
    expect(direct.earthSettlerTransits).toEqual([]);
  });

  it('emits stage and newly adjacent regions once from persisted facts', () => {
    const commitment: DevelopmentCommitment = {
      id: 'development:elysium:established:2033', kind: 'development', planetId: 'mars',
      settlementId: 'elysium', targetStage: 'established', settlersCommitted: 10_000,
      investmentPresetId: 'standard', mercuryCost: { commonOre: 600, rareMetals: 100,
        polarVolatiles: 40 }, startedYear: 2033, completionYear: 2033,
    };
    const start = { ...makeState({ elysium: makeSettlement('mars_elysium', 90_000) }),
      commitments: [commitment] };
    const first = advancePlanetColonization(start, 2033, definition, tuning,
      'mars_phase_1_warming');
    expect(first.state.settlements['elysium'].developmentStage).toBe('established');
    expect(first.events.filter((event) => event.kind === 'development_threshold')).toHaveLength(1);
    expect(first.events.filter((event) => event.kind === 'adjacent_region')
      .map((event) => event.kind === 'adjacent_region' ? event.regionId : '')).toEqual([
        'mars_arcadia', 'mars_utopia', 'mars_isidis', 'mars_cimmeria',
      ]);
    const repeated = advancePlanetColonization(first.state, 2033, definition, tuning,
      'mars_phase_1_warming');
    expect(repeated.events).toEqual([]);
  });

  it('emits material projection and Self-Sufficiency milestones idempotently', () => {
    const arcadia = { ...makeSettlement('mars_arcadia', 2_000_000),
      developmentStage: 'highly_developed' as const, completedDevelopmentInvestments: 3 };
    const start = { ...makeState({ arcadia }),
      lastProjectionPhaseId: 'mars_phase_1_warming' };
    const first = advancePlanetColonization(start, 2033, definition, tuning,
      'mars_phase_bio');
    expect(first.events.some((event) => event.kind === 'regional_projection')).toBe(true);
    expect(first.events).toContainEqual(expect.objectContaining({
      kind: 'self_sufficiency', threshold: 25,
    }));
    const repeated = advancePlanetColonization(first.state, 2033, definition, tuning,
      'mars_phase_bio');
    expect(repeated.events).toEqual([]);
  });
});

function makeState(settlements: Record<string, SettlementState>): PlanetColonizationState {
  return { planetId: 'mars', isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'], availableSettlers: 0,
    earthSettlerReserve: 0, earthSettlerQueue: 0, earthSettlerTransits: [], settlements, commitments: [],
    lastSimulatedYear: 2033, lastSettlerGrantYear: 2033,
    lastProjectionPhaseId: 'mars_phase_1_warming', completedTransitionIds: [], cloudSettlementProjects: {},
    historicalFacts: emptyHistory() };
}

function emptyHistory() {
  return { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null };
}

function makeSettlement(regionId: string, population: number): SettlementState {
  return { id: regionId === 'mars_elysium' ? 'elysium' : 'arcadia', name: 'Settlement',
    planetId: 'mars', regionId, plannedRegionId: null, type: 'surface', foundedYear: 2033,
    population, growthAnchorPopulation: population, growthAnchorYear: 2033,
    developmentStage: 'pioneer', completedDevelopmentInvestments: 0,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    isCapital: true, cloudSettlementState: null, transitionState: null };
}
