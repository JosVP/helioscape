import { describe, expect, it } from 'vitest';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetColonizationState,
  SettlementState, VenusSettlementTransitionState,
} from '@app/core/models';
import { buildColonizationTimeline } from './colonization-identity';
import {
  advanceColonizationHistory, createEmptyColonizationHistoricalFacts,
} from './colonization-history';

const tuning = sharedJson as unknown as ColonizationSharedData;
const mars = marsJson as unknown as ColonizationPlanetDefinition;
const venus = venusJson as unknown as ColonizationPlanetDefinition;

describe('colonization history milestones', () => {
  it('records first million and centennial once across skipped years', () => {
    const before = state('mars', settlement('city', 'mars', 'surface', 900_000, 2033));
    const afterCity = { ...before.settlements['city'], population: 1_100_000,
      growthAnchorPopulation: 1_100_000, growthAnchorYear: 2050 };
    const first = advanceColonizationHistory(before,
      { ...before, settlements: { city: afterCity } }, 2200, mars, tuning, 'mars_phase_bio');
    expect(first.state.historicalFacts.firstMillion).toEqual({ settlementId: 'city', year: 2050 });
    expect(first.state.historicalFacts.centennials).toEqual({ city: 2133 });
    expect(first.events.map((event) => event.historyKind)).toEqual(['first_million', 'centennial']);
    const repeated = advanceColonizationHistory(first.state, first.state, 2300,
      mars, tuning, 'mars_phase_bio');
    expect(repeated.events).toEqual([]);
    expect(repeated.state.historicalFacts).toEqual(first.state.historicalFacts);
  });

  it('records the first Venus surface descent at its completion year', () => {
    const committed = transition('committed', null);
    const completed = transition('completed', 2110);
    const beforeCity = { ...settlement('cloud', 'venus', 'cloud', 300_000, 2033),
      transitionState: committed };
    const afterCity = { ...beforeCity, type: 'surface' as const,
      regionId: 'venus_ishtar_highlands', transitionState: completed };
    const before = state('venus', beforeCity);
    const first = advanceColonizationHistory(before, { ...before, settlements: { cloud: afterCity } },
      2140, venus, tuning, 'venus_phase_bio');
    expect(first.state.historicalFacts.firstSurfaceDescent)
      .toEqual({ settlementId: 'cloud', year: 2110 });
    expect(first.events.filter((event) => event.historyKind === 'first_surface_descent'))
      .toHaveLength(1);
  });

  it('records the first overtaking year across a skipped-year advance', () => {
    const capital = { ...settlement('capital', 'venus', 'cloud', 500_000, 2033),
      isCapital: true };
    const challengerBefore = { ...settlement('challenger', 'venus', 'marine', 400_000, 2040),
      isCapital: false };
    const challengerAfter = { ...challengerBefore, population: 2_000_000,
      growthAnchorPopulation: 2_000_000, growthAnchorYear: 2060 };
    const before = { ...state('venus', capital), lastSimulatedYear: 2050,
      settlements: { capital, challenger: challengerBefore } };
    const after = { ...before, settlements: { capital, challenger: challengerAfter } };

    const result = advanceColonizationHistory(before, after, 2100, venus, tuning,
      'venus_phase_bio');

    expect(result.state.historicalFacts.capitalOvertaking).toEqual({
      capitalSettlementId: 'capital', overtakingSettlementId: 'challenger', year: 2060,
    });
  });

  it('sorts derived and persisted timeline entries newest-first with stable IDs', () => {
    const city = settlement('city', 'mars', 'surface', 1_100_000, 2033);
    const planet = { ...state('mars', city), historicalFacts: {
      ...createEmptyColonizationHistoricalFacts(),
      firstMillion: { settlementId: 'city', year: 2050 }, centennials: { city: 2133 },
    } };
    const timeline = buildColonizationTimeline(planet, mars);
    expect(timeline.map((entry) => entry.id)).toEqual([
      'centennial:city', 'first-million', 'founded:city',
    ]);
    expect(timeline.every((entry) => entry.templateId.startsWith('mars_'))).toBe(true);
    expect(timeline.every((entry) => entry.planetId === 'mars' &&
      entry.settlementId === 'city' && Number.isInteger(entry.year))).toBe(true);
  });
});

function state(planetId: 'mars' | 'venus', city: SettlementState): PlanetColonizationState {
  return { planetId, isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: [city.type], availableSettlers: 0,
    earthSettlerReserve: 0, earthSettlerQueue: 0, earthSettlerTransits: [], settlements: { [city.id]: city },
    commitments: [], lastSimulatedYear: 2033, lastSettlerGrantYear: 2033,
    lastProjectionPhaseId: null, completedTransitionIds: [], cloudSettlementProjects: {},
    historicalFacts: createEmptyColonizationHistoricalFacts() };
}

function settlement(id: string, planetId: 'mars' | 'venus', type: SettlementState['type'],
  population: number, foundedYear: number): SettlementState {
  return { id, name: 'Aurora', planetId, regionId: planetId === 'mars' ? 'mars_elysium' : null,
    plannedRegionId: null, type, foundedYear, population, growthAnchorPopulation: population,
    growthAnchorYear: foundedYear, developmentStage: 'developed',
    completedDevelopmentInvestments: 2,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    isCapital: true, cloudSettlementState: type === 'cloud' ? 'descent_planned' : null,
    transitionState: null };
}

function transition(status: VenusSettlementTransitionState['status'],
  completedYear: number | null): VenusSettlementTransitionState {
  return { capabilityId: 'venus_cloud_to_surface', path: 'terrestrial', status,
    destinationRegionId: 'venus_ishtar_highlands', committedYear: 2100,
    completionYear: 2110, completedYear, cost: {
      commonOre: 0, rareMetals: 0, polarVolatiles: 0,
    } };
}
