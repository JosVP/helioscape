import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../public/data/planets.json';
import sharedJson from '../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import terraformingJson from '../../../../public/data/terraforming.json';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetData, PlanetTerraformingState,
  SettlementState, TerraformingData,
} from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationDebugControlsService } from './colonization-debug-controls.service';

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
    expect(gameState.colonization().venus.availableSettlers).toBe(0);
  });

  it('prepares years, phases, resources, projections, thresholds, types, and Venus paths', () => {
    const { controls, gameState, uiState } = setup(true);
    expect(controls.forceYear(2100)).toBe(true);
    expect(gameState.gameYear()).toBe(2100);
    expect(controls.grantSettlers('venus', 100_000)).toBe(true);
    expect(controls.grantResources(5000)).toBe(true);
    expect(gameState.colonization().venus.availableSettlers).toBe(100_000);
    expect(gameState.mercuryResources()).toEqual({ commonOre: 5000, rareMetals: 5000,
      polarVolatiles: 5000 });
    expect(controls.forcePhase('venus', 'venus_phase_3_wild')).toBe(true);
    expect(gameState.terraforming()['venus']?.currentPhaseId).toBe('venus_phase_3_wild');
    expect(controls.selectProjection('venus_phase_4_water')).toBe(true);
    expect(uiState.selectedProjectionPhaseId()).toBe('venus_phase_4_water');
    expect(controls.setSettlement('venus', 'aphrodite', 125_000, 'marine')).toBe(true);
    expect(gameState.colonization().venus.settlements['aphrodite'])
      .toMatchObject({ population: 125_000, type: 'marine', cloudSettlementState: 'submerged' });
    expect(controls.crossNextThreshold('venus', 'aphrodite')).toBe(true);
    expect(gameState.colonization().venus.settlements['aphrodite']?.developmentStage)
      .toBe('established');
    expect(controls.prepareVenusPath('europa_impact', 'aphrodite')).toBe(true);
    expect(gameState.terraforming()['venus']?.venusOpeningDecision).toBe('europa_impact');
    expect(gameState.terraforming()['venus']?.currentPhaseId).toBe('venus_phase_3_europa');
    expect(gameState.completedTechs()).toContain('venus_cloud_settlement_descent');
  });
});

function setup(enabled: boolean): { controls: ColonizationDebugControlsService;
  gameState: GameStateService; uiState: ColonizationUiStateService } {
  const enabledSignal = signal(enabled);
  TestBed.configureTestingModule({ providers: [GameStateService, ColonizationUiStateService,
    ColonizationDebugControlsService, { provide: DebugService,
      useValue: { debugEnabled: enabledSignal.asReadonly() } },
    { provide: DataService, useValue: dataFake() }] });
  const gameState = TestBed.inject(GameStateService);
  const uiState = TestBed.inject(ColonizationUiStateService);
  gameState.reset();
  gameState.initPlanetTerraforming('venus', venusTerraforming());
  const state = gameState.colonization();
  const settlement = city();
  gameState.setColonizationState({ ...state, venus: { ...state.venus, isUnlocked: true,
    unlockedByPolicyId: 'test', unlockedSettlementTypes: ['cloud'],
    settlements: { [settlement.id]: settlement } } });
  uiState.activate('venus');
  uiState.selectSettlement('venus', settlement.id);
  return { controls: TestBed.inject(ColonizationDebugControlsService), gameState, uiState };
}

function city(): SettlementState {
  return { id: 'aphrodite', name: 'Aphrodite', planetId: 'venus', regionId: null,
    plannedRegionId: null, type: 'cloud', foundedYear: 2033, population: 90_000,
    growthAnchorPopulation: 90_000, growthAnchorYear: 2033, developmentStage: 'pioneer',
    completedDevelopmentInvestments: 0, investedMercuryResources: { commonOre: 0,
      rareMetals: 0, polarVolatiles: 0 }, isCapital: true,
    cloudSettlementState: 'natural_buoyancy', transitionState: null };
}

function venusTerraforming(): PlanetTerraformingState {
  return { planetId: 'venus', currentPhaseId: 'venus_phase_1_cooling', phaseStartYear: 2033,
    effectivePhaseDuration: 90, activeChoiceIds: [], activeBoostIds: [],
    activeAlwaysAvailableIds: [], venusOpeningDecision: 'wild', sliderValues: {},
    pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [], completedPhaseIds: [],
    stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [], actionDeliveries: [],
    waterLevelKm3: 0 };
}

function dataFake(): object {
  return { getAllPlanets: () => planetsJson as unknown as PlanetData[],
    getAllColonizationPlanets: () => definitions,
    getColonizationShared: () => sharedJson as unknown as ColonizationSharedData,
    getTerraformingPlanet: (id: 'mars' | 'venus') => terraforming.planets[id] };
}
