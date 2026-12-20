import { describe, expect, it } from 'vitest';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetColonizationState,
  RegionalOrCloudSettlementRecord, VenusSettlementTransitionState,
} from '@app/core/models';
import { buildColonizationTimeline } from './colonization-identity';
import {
  advanceColonizationHistory, createEmptyColonizationHistoricalFacts,
} from './colonization-history';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';

const tuning = sharedJson as unknown as ColonizationSharedData;
const mars = marsJson as unknown as ColonizationPlanetDefinition;
const venus = venusJson as unknown as ColonizationPlanetDefinition;

describe('colonization history milestones', () => {
  it('records first million and centennial once at the years observed after a skipped-year advance', () => {
    const before = state('mars', settlement('city', 'mars', 'surface', 900_000, 2033));
    const afterCity = { ...before.settlements['city'], population: 1_100_000 };
    const first = advanceColonizationHistory(before,
      { ...before, settlements: { city: afterCity } }, 2200, mars, tuning, 'mars_phase_bio');
    expect(first.state.historicalFacts.firstMillion).toEqual({ settlementId: 'city', year: 2200 });
    expect(first.state.historicalFacts.centennials).toEqual({ city: 2133 });
    expect(first.events.map((event) => event.historyKind)).toEqual(['centennial', 'first_million']);
    const repeated = advanceColonizationHistory(first.state, first.state, 2300,
      mars, tuning, 'mars_phase_bio');
    expect(repeated.events).toEqual([]);
    expect(repeated.state.historicalFacts).toEqual(first.state.historicalFacts);
  });

  it('records the first Venus surface descent at its completion year', () => {
    const committed = transition('committed', null);
    const completed = transition('completed', 2110);
    const beforeCity = settlement('cloud', 'venus', 'cloud', 300_000, 2033);
    const afterCity: RegionalOrCloudSettlementRecord = { kind: 'ordinary', id: 'cloud',
      name: beforeCity.name, planetId: 'venus', regionId: 'venus_ishtar_highlands',
      environment: 'surface', primaryFocus: 'agriculture', foundedYear: 2033,
      population: beforeCity.population, secondaryFocus: null, progress: beforeCity.progress };
    const before = { ...state('venus', beforeCity), venusTransitions: { cloud: committed } };
    const next = { ...before, settlements: { cloud: afterCity }, venusTransitions: { cloud: completed } };
    const first = advanceColonizationHistory(before, next, 2140, venus, tuning, 'venus_phase_bio');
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
    const challengerAfter = { ...challengerBefore, population: 2_000_000 };
    const before = { ...state('venus', capital), capitalSettlementId: 'capital', lastSimulatedYear: 2050,
      settlements: { capital, challenger: challengerBefore } };
    const after = { ...before, settlements: { capital, challenger: challengerAfter } };

    const result = advanceColonizationHistory(before, after, 2100, venus, tuning,
      'venus_phase_bio');

    expect(result.state.historicalFacts.capitalOvertaking).toEqual({
      capitalSettlementId: 'capital', overtakingSettlementId: 'challenger', year: 2100,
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

function state(planetId: 'mars' | 'venus', city: RegionalOrCloudSettlementRecord): PlanetColonizationState {
  return { ...createColonizationPlanetTestState(planetId), isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: [city.kind === 'cloud' ? 'cloud' : 'surface'],
    settlements: { [city.id]: city },
    commitments: [], lastSimulatedYear: 2033,
    lastProjectionPhaseId: null, completedTransitionIds: [], cloudSettlementProjects: {},
    historicalFacts: createEmptyColonizationHistoricalFacts() };
}

function settlement(id: string, planetId: 'mars' | 'venus', type: 'surface' | 'cloud' | 'marine',
  population: number, foundedYear: number): RegionalOrCloudSettlementRecord {
  const progress = { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } };
  return type === 'cloud'
    ? { kind: 'cloud', id, name: 'Aurora', planetId: 'venus', siteId: 'venus-cloud-site-north',
      primaryFocus: 'agriculture', foundedYear, population, progress }
    : { kind: 'ordinary', id, name: 'Aurora', planetId, regionId: 'mars_elysium',
      environment: type === 'marine' ? 'underwater' : 'surface', primaryFocus: 'agriculture',
      secondaryFocus: null, foundedYear, population, progress };
}

function transition(status: VenusSettlementTransitionState['status'],
  completedYear: number | null): VenusSettlementTransitionState {
  return { capabilityId: 'venus_cloud_to_surface', path: 'terrestrial', status,
    destinationRegionId: 'venus_ishtar_highlands', destinationEnvironment: 'surface', committedYear: 2100,
    completionYear: 2110, completedYear, cost: {
      commonOre: 0, rareMetals: 0, polarVolatiles: 0,
    } };
}
