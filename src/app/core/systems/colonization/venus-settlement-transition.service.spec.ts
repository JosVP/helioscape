import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import terraformingJson from '../../../../../public/data/terraforming.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetData, PlanetTerraformingState,
  SettlementState, TerraformingData,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { advanceVenusTransitions } from '@app/core/services/game-state/venus-transition-state.reducer';
import { TerraformingLookupService } from '../terraforming/terraforming-lookup.service';
import { VenusSettlementTransitionService } from './venus-settlement-transition.service';
import { getMarineEnvironmentState, getTerminatorLongitude } from './venus-transition-visuals';

const venus = venusJson as unknown as ColonizationPlanetDefinition;
const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const terraforming = terraformingJson as unknown as TerraformingData;

describe('Venus settlement transitions', () => {
  let gameState: GameStateService;
  let service: VenusSettlementTransitionService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService, TerraformingLookupService,
      VenusSettlementTransitionService, { provide: DataService, useValue: dataFake() }] });
    gameState = TestBed.inject(GameStateService);
    service = TestBed.inject(VenusSettlementTransitionService);
    gameState.reset();
    gameState.updateMercuryResources({ commonOre: 20_000, rareMetals: 20_000,
      polarVolatiles: 20_000 });
    setWorld('wild', 'venus_phase_2_co2_removal', 0, 117);
    setCities([city('aphrodite', true, 300_000)]);
  });

  it('plans a surface region before viability, then descends atomically through shared surface state', () => {
    const early = service.evaluate('aphrodite', 'terrestrial', 'venus_ishtar_highlands');
    expect(early?.isPlannable).toBe(true);
    expect(early?.isExecutable).toBe(false);
    expect(service.plan('aphrodite', 'terrestrial', 'venus_ishtar_highlands')).toBe(true);
    expect(gameState.colonization().venus.settlements['aphrodite']?.plannedRegionId)
      .toBe('venus_ishtar_highlands');

    gameState.unlockTech('venus_cloud_settlement_descent');
    setWorld('wild', 'venus_phase_3_wild', 8, 117);
    const before = gameState.colonization().venus.settlements['aphrodite'];
    const resources = gameState.mercuryResources();
    expect(service.confirm('aphrodite')).toBe(true);
    expect(service.plan('aphrodite', 'remain_aloft', null)).toBe(false);
    gameState.setColonizationState(advanceVenusTransitions(gameState.colonization(), 2043));
    const after = gameState.colonization().venus.settlements['aphrodite'];
    expect(after).toMatchObject({ id: before?.id, name: before?.name,
      foundedYear: before?.foundedYear, population: before?.population,
      developmentStage: before?.developmentStage, isCapital: true,
      type: 'surface', regionId: 'venus_ishtar_highlands', plannedRegionId: null });
    expect(after?.transitionState?.status).toBe('completed');
    expect(gameState.mercuryResources().commonOre).toBe(resources.commonOre - 180);
  });

  it('keeps marine conversion valid on spun-up Europa Venus and derives managed protection', () => {
    setWorld('europa_impact', 'venus_phase_3_europa', 40, 15);
    gameState.unlockTech('venus_cloud_settlement_descent');
    expect(service.evaluate('aphrodite', 'marine', 'venus_aphrodite_basin')?.isExecutable)
      .toBe(false);
    gameState.unlockTech('venus_marine_habitats');
    expect(service.plan('aphrodite', 'marine', 'venus_aphrodite_basin')).toBe(true);
    expect(service.evaluate('aphrodite', 'marine', 'venus_aphrodite_basin')?.isExecutable).toBe(true);
    expect(service.confirm('aphrodite')).toBe(true);
    const committed = gameState.colonization().venus.settlements['aphrodite'];
    expect(committed?.type).toBe('cloud');
    expect(committed?.transitionState?.completionYear).toBe(2048);
    const inProgressSave = gameState.serialise();
    gameState.reset();
    gameState.hydrate(inProgressSave);
    expect(gameState.serialise().colonization).toEqual(inProgressSave.colonization);
    gameState.setColonizationState(advanceVenusTransitions(gameState.colonization(), 2048));
    const marine = gameState.colonization().venus.settlements['aphrodite'];
    expect(marine).toMatchObject({ type: 'marine', regionId: 'venus_aphrodite_basin',
      name: 'Aphrodite', population: 300_000, isCapital: true });
    if (!marine) throw new Error('Expected marine city');
    const environment = getMarineEnvironmentState(marine, 2050, 40);
    expect(environment.depthMetres).toBeGreaterThan(100);
    expect(environment.protectionPercent).toBeGreaterThan(65);
  });

  it('rejects terminator on invalid path/spin and permits only one Wild Venus rail city', () => {
    gameState.unlockTech('venus_cloud_settlement_descent');
    setWorld('europa_impact', 'venus_phase_3_europa', 40, 15);
    expect(service.evaluate('aphrodite', 'terminator', null)?.isExecutable).toBe(false);
    setWorld('wild', 'venus_phase_3_wild', 8, 117, ['venus_p3a_terminator_rail']);
    expect(service.plan('aphrodite', 'terminator', null)).toBe(true);
    expect(service.confirm('aphrodite')).toBe(true);
    gameState.setColonizationState(advanceVenusTransitions(gameState.colonization(), 2053));
    const rail = gameState.colonization().venus.settlements['aphrodite'];
    if (!rail) throw new Error('Expected rail city');
    expect(rail.type).toBe('terminator');
    expect(getTerminatorLongitude(rail, 2100, 117))
      .toBe(getTerminatorLongitude(rail, 2100, 117));

    setCities([rail, city('ishtar', false, 200_000)]);
    expect(service.evaluate('ishtar', 'terminator', null)?.isExecutable).toBe(false);
  });

  it('supports a hybrid civilization, preserves capital/largest logic, and exact save/load', () => {
    gameState.unlockTech('venus_cloud_settlement_descent');
    gameState.unlockTech('venus_marine_habitats');
    setWorld('europa_impact', 'venus_phase_3_europa', 40, 15);
    setCities([city('aphrodite', true, 300_000), city('ishtar', false, 500_000),
      city('sapas', false, 120_000)]);
    service.plan('aphrodite', 'terrestrial', 'venus_ishtar_highlands');
    service.confirm('aphrodite');
    service.plan('ishtar', 'marine', 'venus_aphrodite_basin');
    service.confirm('ishtar');
    service.plan('sapas', 'remain_aloft', null);
    service.confirm('sapas');
    gameState.setColonizationState(advanceVenusTransitions(gameState.colonization(), 2048));
    expect(new Set(service.settlements().map((item) => item.type)))
      .toEqual(new Set(['surface', 'marine', 'cloud']));
    expect(service.settlements().find((item) => item.isCapital)?.id).toBe('aphrodite');
    expect(service.largestCity()?.id).toBe('ishtar');
    const expected = gameState.serialise();
    gameState.reset();
    gameState.hydrate(expected);
    expect(gameState.serialise().colonization).toEqual(expected.colonization);
  });

  function setCities(cities: readonly SettlementState[]): void {
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, venus: { ...state.venus, isUnlocked: true,
      unlockedByPolicyId: 'test', unlockedSettlementTypes: ['cloud'],
      settlements: Object.fromEntries(cities.map((item) => [item.id, item])) } });
  }

  function setWorld(decision: 'wild' | 'europa_impact', phase: string, water: number,
    solarDay: number, choices: string[] = []): void {
    gameState.initPlanetTerraforming('venus', tf(decision, phase, choices));
    gameState.updatePlanetEnvironment('venus', { waterCoveragePercent: water,
      solarDayEarthDays: solarDay });
  }
});

function city(id: string, capital: boolean, population: number): SettlementState {
  return { id, name: id[0]?.toUpperCase() + id.slice(1), planetId: 'venus', regionId: null,
    plannedRegionId: null, type: 'cloud', foundedYear: 2020, population,
    growthAnchorPopulation: population, growthAnchorYear: 2020, developmentStage: 'established',
    completedDevelopmentInvestments: 1, investedMercuryResources: { commonOre: 600,
      rareMetals: 100, polarVolatiles: 40 },
    isCapital: capital, cloudSettlementState: 'descent_planned', transitionState: null };
}

function tf(decision: 'wild' | 'europa_impact', phase: string,
  choices: string[]): PlanetTerraformingState {
  return { planetId: 'venus', currentPhaseId: phase, phaseStartYear: 2033,
    effectivePhaseDuration: 100, activeChoiceIds: choices, activeBoostIds: [],
    activeAlwaysAvailableIds: [], venusOpeningDecision: decision, sliderValues: {},
    pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [], completedPhaseIds: [],
    stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [], actionDeliveries: [], waterLevelKm3: 0 };
}

function dataFake(): object {
  return { getAllPlanets: () => planetsJson as unknown as PlanetData[],
    getAllColonizationPlanets: () => definitions,
    getColonizationPlanet: (id: 'mars' | 'venus') => id === 'venus' ? venus : definitions[0],
    getColonizationRegion: (_planet: string, id: string) => venus.regions.find((item) => item.id === id),
    getColonizationShared: () => sharedJson as unknown as ColonizationSharedData,
    getTerraformingPlanet: (id: 'mars' | 'venus') => terraforming.planets[id] };
}
