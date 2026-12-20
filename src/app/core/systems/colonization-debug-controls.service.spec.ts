import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../public/data/planets.json';
import sharedJson from '../../../../public/data/colonization/shared.json';
import marsGeography from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import venusGeography from '../../../../public/data/ai/colonization/poc-geography/venus.json';
import { marsColonization as marsJson, preparedColonizationContracts,
  venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import terraformingJson from '../../../../public/data/terraforming.json';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetData, PlanetTerraformingState,
  TerraformingData,
} from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from './colonization.service';
import { ColonizationDebugService } from './colonization-debug.service';
import { ColonizationDebugControlsService } from './colonization-debug-controls.service';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER } from './simulation-test-providers';
import { getCurrentSettlementTier } from './colonization/colonization-current-tier';
import { getNextSettlementTier, getSettlementTierThreshold } from './colonization/colonization-tier';
import { allocatePopulationIncrement } from './colonization/colonization-secondary-focus';
import { getCurrentAnnualGrowthPercent } from './colonization/colonization-current-growth';
import { populationRegionSize } from './colonization/colonization-population-test-fixtures';
import type { CloudSettlementRecord, OrdinarySettlementRecord } from '@app/core/models/colonization-settlement.model';
import { blocked } from './colonization/colonization-action-evaluation';
import { SettlementIdentityService } from './settlement-identity.service';

const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const terraforming = terraformingJson as unknown as TerraformingData;

describe('ColonizationDebugControlsService', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('gates every scenario mutation when development debug mode is off', () => {
    const { controls, gameState } = setup(false);
    const year = gameState.gameYear();
    expect(controls.forceYear(year + 100)).toBe(false);
    expect(controls.grantSettlers('venus', 100_000)).toBe(false);
    expect(controls.grantResources(5000)).toBe(false);
    expect(gameState.gameYear()).toBe(year);
    expect(gameState.colonization().earthSettlerPool.availableSettlers).toBe(0);
  });

  it('prepares years, phases, resources, projections, thresholds, types, and Venus paths', () => {
    const { controls, gameState, uiState } = setup(true);
    expect(controls.forceYear(2100)).toBe(true);
    expect(gameState.gameYear()).toBe(2100);
    expect(controls.grantSettlers('venus', 100_000)).toBe(true);
    expect(controls.grantResources(5000)).toBe(true);
    expect(gameState.colonization().earthSettlerPool.availableSettlers).toBe(100_000);
    expect(gameState.mercuryResources()).toEqual({ commonOre: 5000, rareMetals: 5000,
      polarVolatiles: 5000 });
    expect(controls.forcePhase('venus', 'venus_phase_3_wild')).toBe(true);
    expect(gameState.terraforming()['venus']?.currentPhaseId).toBe('venus_phase_3_wild');
    expect(controls.selectProjection('venus_phase_4_water')).toBe(true);
    expect(uiState.selectedProjectionPhaseId()).toBe('venus_phase_4_water');
    expect(controls.setSettlement('venus', 'aphrodite', 125_000)).toBe(true);
    expect(gameState.colonization().venus.settlements['aphrodite'])
      .toMatchObject({ kind: 'cloud', population: 125_000 });
    expect(controls.setSettlement('venus', 'aphrodite', 973_751)).toBe(false);
    expect(gameState.colonization().venus.settlements['aphrodite']?.population).toBe(125_000);
    expect(controls.crossNextThreshold('venus', 'aphrodite')).toBe(false);
    expect(gameState.colonization().venus.settlements['aphrodite']?.population).toBe(125_000);
    expect(controls.prepareVenusPath('europa_impact', 'aphrodite')).toBe(true);
    expect(gameState.terraforming()['venus']?.venusOpeningDecision).toBe('europa_impact');
    expect(gameState.terraforming()['venus']?.currentPhaseId).toBe('venus_phase_3_europa');
    expect(gameState.completedTechs()).toContain('venus_cloud_settlement_descent');
    expect(gameState.planets()['venus'].solarDayEarthDays).toBe(2);
  });

  it('crosses exactly the next ordinary v6 tier threshold and keeps clouds gated', () => {
    const { controls, gameState } = setup(true);
    const settlement: OrdinarySettlementRecord = { ...marsCity(), population: 5,
      secondaryFocus: { focus: 'city', activationPrimaryPopulation: 5,
        assignedPopulation: 0, splitRemainder: 0 } };
    gameState.setColonizationState({ ...gameState.colonization(), mars: {
      ...gameState.colonization().mars, settlements: { [settlement.id]: settlement },
    } });
    const data = TestBed.inject(DataService);
    const current = getCurrentSettlementTier(settlement, definitions[0],
      gameState.terraforming()['mars'], data);
    expect(current?.status).toBe('ready');
    if (current?.status !== 'ready') throw new Error('Expected prepared ordinary tier');
    const next = getNextSettlementTier(current.tier);
    expect(next).not.toBeNull();
    if (!next) throw new Error('Expected a next ordinary tier');
    const threshold = getSettlementTierThreshold(current.capacityFactors,
      preparedColonizationContracts.population, next);
    if (threshold === null) throw new Error('Expected the next tier threshold');

    expect(controls.crossNextThreshold('mars', settlement.id)).toBe(true);
    const updated = gameState.colonization().mars.settlements[settlement.id];
    expect(updated?.population).toBe(threshold);
    if (!updated) throw new Error('Expected the ordinary settlement to remain available');
    const expected = allocatePopulationIncrement({ settlement, increment: threshold - settlement.population,
      fundingConfirmed: true });
    expect(expected.status).toBe('applied');
    if (expected.status !== 'applied') throw new Error('Expected debug threshold allocation');
    expect(updated).toEqual(expected.settlement);
    expect(gameState.planets()['mars'].population).toBe(threshold);
    expect(getCurrentSettlementTier(updated, definitions[0],
      gameState.terraforming()['mars'], data)?.status).toBe('ready');
  });

  it('reports the current ordinary v6 tier and next threshold in debug inspection', () => {
    const { gameState } = setup(true);
    const settlement = { ...marsCity(), population: 100_000 };
    gameState.setColonizationState({ ...gameState.colonization(), mars: {
      ...gameState.colonization().mars, settlements: { [settlement.id]: settlement },
    } });
    const current = getCurrentSettlementTier(settlement, definitions[0],
      gameState.terraforming()['mars'], TestBed.inject(DataService));
    expect(current?.status).toBe('ready');
    if (current?.status !== 'ready') throw new Error('Expected prepared ordinary tier');
    const next = getNextSettlementTier(current.tier);
    expect(next).not.toBeNull();
    if (!next) throw new Error('Expected a next ordinary tier');
    const threshold = getSettlementTierThreshold(current.capacityFactors,
      preparedColonizationContracts.population, next);
    const inspection = TestBed.inject(ColonizationDebugService).inspect('mars');
    const region = inspection?.regions.find((item) => item.regionId === settlement.regionId);
    expect(region).toMatchObject({ stage: current.tier, nextPopulationThreshold: threshold });
    expect(region?.annualGrowthRate).toBeGreaterThan(0);
    expect(region?.annualGrowthRate ?? 0).toBeCloseTo((getCurrentAnnualGrowthPercent(settlement,
      gameState.colonization(), definitions[0], gameState.terraforming()['mars'],
      TestBed.inject(DataService)) ?? 0) / 100);
    expect(TestBed.inject(ColonizationDebugService)
      .setSettlementPopulation('mars', settlement.id, 100_001)).toBe(true);
  });
});

function setup(enabled: boolean): { controls: ColonizationDebugControlsService;
  gameState: GameStateService; uiState: ColonizationUiStateService } {
  const enabledSignal = signal(enabled);
  TestBed.configureTestingModule({ providers: [GameStateService, ColonizationUiStateService,
    ColonizationDebugControlsService, ColonizationDebugService, { provide: DebugService,
      useValue: { debugEnabled: enabledSignal.asReadonly() } },
    { provide: ColonizationService, useValue: { getUnlockEvaluation: () =>
      ({ isUnlocked: true, policy: null }), evaluateFounding: () => blocked('colonization_locked') } },
    { provide: SettlementIdentityService, useValue: { tags: () => [], timeline: () => [] } },
    { provide: DataService, useValue: dataFake() }, NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER] });
  const gameState = TestBed.inject(GameStateService);
  const uiState = TestBed.inject(ColonizationUiStateService);
  gameState.reset();
  gameState.initPlanetTerraforming('venus', venusTerraforming());
  gameState.initPlanetTerraforming('mars', { ...venusTerraforming(), planetId: 'mars',
    currentPhaseId: 'mars_phase_1_warming' });
  const state = gameState.colonization();
  const settlement = city();
  gameState.setColonizationState({ ...state, venus: { ...state.venus, isUnlocked: true,
    unlockedByPolicyId: 'test', unlockedSettlementTypes: ['cloud'],
    settlements: { [settlement.id]: settlement },
    cloudSettlementOperatingStates: { [settlement.id]: 'natural_buoyancy' } } });
  uiState.activate('venus');
  uiState.selectSettlement('venus', settlement.id);
  return { controls: TestBed.inject(ColonizationDebugControlsService), gameState, uiState };
}

function city(): CloudSettlementRecord {
  return { kind: 'cloud', id: 'aphrodite', name: 'Aphrodite', planetId: 'venus',
    siteId: 'venus-cloud-site-north', primaryFocus: 'agriculture', foundedYear: 2033,
    population: 90_000,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}

function marsCity(): OrdinarySettlementRecord {
  return { kind: 'ordinary', id: 'elysium', name: 'Elysium', planetId: 'mars',
    regionId: 'mars_elysium', environment: 'surface', primaryFocus: 'agriculture',
    foundedYear: 2033, population: 0, secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}

function venusTerraforming(): PlanetTerraformingState {
  return { planetId: 'venus', currentPhaseId: 'venus_phase_1_cooling', phaseStartYear: 2033,
    effectivePhaseDuration: 90, activeChoiceIds: [], activeBoostIds: [],
    activeAlwaysAvailableIds: [], venusOpeningDecision: 'wild', sliderValues: {},
    pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [], completedPhaseIds: [],
    completedPhaseYears: {},
    stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [], actionDeliveries: [],
    waterLevelKm3: 0, controlledWater: null };
}
function dataFake(): object {
  return { getAllPlanets: () => planetsJson as unknown as PlanetData[],
    getAllColonizationPlanets: () => definitions,
    getColonizationPocGeography: (id: 'mars' | 'venus') => id === 'mars' ? marsGeography : venusGeography,
    getColonizationPlanet: (id: 'mars' | 'venus') => definitions.find(item => item.planetId === id),
    getColonizationMockRegionSize: (id: 'mars' | 'venus', regionId: string) =>
      populationRegionSize(1, id, regionId),
    getColonizationContractDefinitions: () => preparedColonizationContracts,
    getColonizationShared: () => sharedJson as unknown as ColonizationSharedData,
    getColonizationPopulationTuning: () => preparedColonizationContracts.population,
    getColonizationEconomyTuning: () => preparedColonizationContracts.economy,
    getColonizationNaturalGrowthTuning: () => preparedColonizationContracts.naturalGrowth,
    getColonizationSettlementFocuses: () => preparedColonizationContracts.focuses,
    getTerraformingPlanet: (id: 'mars' | 'venus') => terraforming.planets[id] };
}
