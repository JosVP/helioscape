import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import mercuryComponentsJson from '../../../../../public/data/mercury-components.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, MercuryComponent, PlanetData,
  PlanetTerraformingState, SettlementState,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { advancePlanetColonization } from './colonization-simulation';
import { getCloudSettlementAltitudeKm } from './cloud-settlement-altitude';
import { calculateCloudSettlementPowerUsage, VenusCloudSettlementService } from './venus-cloud-settlement.service';
import { calculateRegionalOutput } from './colonization-output';

const tuning = sharedJson as unknown as ColonizationSharedData;
const venus = venusJson as unknown as ColonizationPlanetDefinition;
const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const components = mercuryComponentsJson as unknown as MercuryComponent[];

describe('Venus cloud-settlement runtime', () => {
  let gameState: GameStateService;
  let service: VenusCloudSettlementService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService, VenusCloudSettlementService,
      { provide: DataService, useValue: dataFake() }] });
    gameState = TestBed.inject(GameStateService);
    service = TestBed.inject(VenusCloudSettlementService);
    gameState.reset();
    gameState.initPlanetTerraforming('venus', terraformingState());
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, venus: { ...state.venus, isUnlocked: true,
      unlockedByPolicyId: 'venus_wild_controlled_cooling', unlockedSettlementTypes: ['cloud'],
      availableSettlers: 200_000 } });
    gameState.updateMercuryResources({ commonOre: 20_000, rareMetals: 20_000,
      polarVolatiles: 20_000 });
  });

  it('queues one three-component Mercury project and creates exactly one city after all arrivals', () => {
    expect(service.evaluateStart({ name: 'Aphrodite', settlers: 20_000,
      investmentPresetId: 'standard' }).estimatedCompletionYear).toBe(2041);
    expect(service.start({ name: 'Aphrodite', settlers: 20_000,
      investmentPresetId: 'standard' })).toBe(true);
    const queue = gameState.mercuryBuildQueue();
    expect(queue.map((entry) => entry.componentId)).toEqual(
      ['cloud_settlement_frame', 'cloud_settlement_life_support', 'cloud_settlement_power_cell']);
    expect(new Set(queue.map((entry) => entry.projectId)).size).toBe(1);
    const projectId = queue[0]?.projectId;
    if (!projectId) throw new Error('Expected cloud-settlement project ID');
    expect(service.projectCompletionYear(projectId)).toBe(2041);
    expect(gameState.completeVenusCloudSettlementComponent(projectId, queue[0]?.componentId ?? '', 2050))
      .toBe(false);
    expect(gameState.completeVenusCloudSettlementComponent(projectId, queue[1]?.componentId ?? '', 2051))
      .toBe(false);
    expect(gameState.completeVenusCloudSettlementComponent(projectId, queue[2]?.componentId ?? '', 2052))
      .toBe(true);
    expect(gameState.completeVenusCloudSettlementComponent(projectId, queue[2]?.componentId ?? '', 2052))
      .toBe(false);
    expect(Object.keys(gameState.colonization().venus.settlements)).toEqual([projectId]);
    expect(gameState.planets()['venus']?.population).toBe(20_000);
  });

  it('enforces five-city limit and unique names without duplicate city counts', () => {
    for (let index = 0; index < 5; index += 1) buildCity(`Cloud ${index + 1}`, 2050 + index);
    expect(service.settlements()).toHaveLength(5);
    expect(service.evaluateStart({ name: 'Cloud 6', settlers: 10_000,
      investmentPresetId: 'basic' }).isValid).toBe(false);
    expect(service.evaluateStart({ name: 'Cloud 1', settlers: 10_000,
      investmentPresetId: 'basic' }).isValid).toBe(false);
  });

  it('grows regionless population and derives engineered Self-Sufficiency without surface output', () => {
    const cityId = buildCity('Ishtar', 2050);
    const before = gameState.colonization().venus;
    const advanced = advancePlanetColonization(before, 2100, venus, tuning,
      'venus_phase_1_cooling').state;
    gameState.setColonizationState({ ...gameState.colonization(), venus: advanced });
    const city = gameState.colonization().venus.settlements[cityId];
    expect(city?.population).toBeGreaterThan(10_000);
    expect(gameState.planets()['venus']?.population).toBe(city?.population);
    const output = city ? serviceOutput(city) : null;
    expect(output?.mineralPotential).toBe(0);
    expect(output?.fertilityPotential).toBe(0);
    expect(output?.engineeredSelfSufficiency).toBeGreaterThan(0);
  });

  it('keeps per-city buoyancy outcomes exclusive and reports guaranteed critical power', () => {
    const first = buildCity('Akatsuki', 2050);
    const second = buildCity('Sapas', 2051);
    const third = buildCity('Ishtar', 2052);
    gameState.addFiredPhaseEventId('venus', 'venus_evt_cloud_settlement_buoyancy');
    TestBed.flushEffects();
    expect(gameState.colonization().venus.settlements[first]?.cloudSettlementState)
      .toBe('decision_required');
    expect(service.chooseBuoyancy(first, 'active_lift')).toBe(true);
    expect(service.chooseBuoyancy(second, 'submerge')).toBe(true);
    expect(service.chooseBuoyancy(third, 'descent')).toBe(true);
    expect(service.chooseBuoyancy(first, 'descent')).toBe(false);
    const usage = calculateCloudSettlementPowerUsage(service.settlements(), service.config());
    expect(usage).toEqual({ settlementCount: 3, lifeSupportGw: 45, activeLiftGw: 60, totalGw: 105 });
  });

  it('derives deterministic altitude from game year and exact terraforming state', () => {
    const cityId = buildCity('Citadel of Dawn', 2050);
    const city = gameState.colonization().venus.settlements[cityId];
    const phase = terraformingState({ currentPhaseId: 'venus_phase_2_co2_removal',
      phaseStartYear: 2100, effectivePhaseDuration: 100 });
    if (!city) throw new Error('Expected completed city');
    expect(getCloudSettlementAltitudeKm(city, 2100, phase, service.config())).toBe(50);
    expect(getCloudSettlementAltitudeKm(city, 2170, phase, service.config())).toBe(42);
    expect(getCloudSettlementAltitudeKm(city, 2150, phase, service.config()))
      .toBe(getCloudSettlementAltitudeKm(city, 2150, phase, service.config()));
  });

  it('round-trips projects, component progress, city size and operating state exactly', () => {
    const cityId = buildCity('Aphrodite', 2050);
    gameState.addFiredPhaseEventId('venus', 'venus_evt_cloud_settlement_buoyancy');
    TestBed.flushEffects();
    service.chooseBuoyancy(cityId, 'active_lift');
    service.start({ name: 'Ishtar', settlers: 10_000, investmentPresetId: 'accelerated' });
    const expected = gameState.serialise();
    gameState.reset();
    gameState.hydrate(expected);
    expect(gameState.serialise().colonization).toEqual(expected.colonization);
    expect(gameState.serialise().mercuryBuildQueue).toEqual(expected.mercuryBuildQueue);
  });

  function buildCity(name: string, year: number): string {
    expect(service.start({ name, settlers: 10_000, investmentPresetId: 'basic' })).toBe(true);
    const project = service.projects().find((item) => item.name === name);
    if (!project) throw new Error('Expected cloud-settlement project');
    project.requiredComponentIds.forEach((componentId) =>
      gameState.completeVenusCloudSettlementComponent(project.id, componentId, year));
    return project.id;
  }

  function serviceOutput(city: SettlementState) {
    return calculateRegionalOutput(city, venus, tuning, 'venus_phase_1_cooling');
  }
});

function dataFake(): object {
  return {
    getAllPlanets: () => planetsJson as unknown as PlanetData[],
    getAllColonizationPlanets: () => definitions,
    getColonizationPlanet: (id: 'mars' | 'venus') => id === 'venus' ? venus : definitions[0],
    getColonizationShared: () => tuning,
    getMercuryComponent: (id: string) => components.find((component) => component.id === id),
    getMercuryDestination: () => ({ id: 'venus', displayName: 'Venus', transitYears: 1 }),
  };
}

function terraformingState(overrides: Partial<PlanetTerraformingState> = {}): PlanetTerraformingState {
  return { planetId: 'venus', currentPhaseId: 'venus_phase_1_cooling', phaseStartYear: 2033,
    effectivePhaseDuration: 100, activeChoiceIds: [], activeBoostIds: [],
    activeAlwaysAvailableIds: [], venusOpeningDecision: 'wild', sliderValues: {},
    pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [], completedPhaseIds: [],
    stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [], actionDeliveries: [],
    waterLevelKm3: 0, ...overrides };
}
