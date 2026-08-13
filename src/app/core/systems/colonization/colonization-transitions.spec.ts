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
    expect(direct.state.availableSettlers).toBe(150_000);
    expect(direct.events.filter((event) => event.kind === 'settlers_available')).toHaveLength(3);
    expect(groupedEvents).toHaveLength(3);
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
    unlockedSettlementTypes: ['surface'], availableSettlers: 0, settlements, commitments: [],
    lastSimulatedYear: 2033, lastSettlerGrantYear: 2033,
    lastProjectionPhaseId: 'mars_phase_1_warming', completedTransitionIds: [], cloudCityProjects: {},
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
    isCapital: true, cloudCityState: null, transitionState: null };
}
