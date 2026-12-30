import { TestBed } from '@angular/core/testing';
import { researchTestData } from '@app/core/testing/research-test-data';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import mercuryComponentsJson from '../../../../../public/data/mercury-components.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import authoredEconomy from '../../../../../public/data/colonization/economy.json';
import { venusColonization as venusJson, marsColonization as marsJson,
  preparedCloudSites, preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { createCloudSettlementTestRecord } from '@app/core/testing/colonization-state-test-fixtures';
import type {
  CloudSettlementBuildProject, ColonizationPlanetDefinition, ColonizationSharedData,
  MercuryComponent, MercuryComponentDelivery, PlanetData, PlanetTerraformingState,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { getSettlementTier } from './colonization-tier';
import { authoredPopulationTuning, populationRegionSize } from './colonization-population-test-fixtures';
import { VenusCloudSettlementService } from './venus-cloud-settlement.service';
import { calculateCloudSettlementPowerUsage } from './venus-cloud-settlement-power';

const tuning = sharedJson as unknown as ColonizationSharedData;
const venus = venusJson as unknown as ColonizationPlanetDefinition;
const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const components = mercuryComponentsJson as unknown as MercuryComponent[];

describe('Venus cloud-settlement runtime gates', () => {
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
    } });
    gameState.updateMercuryResources({ commonOre: 20_000, rareMetals: 20_000,
      polarVolatiles: 20_000 });
  });

  it('starts cloud projects with funded passenger support and rejects an untrusted root quote', () => {
    const first = preparedCloudSites[0], second = preparedCloudSites[1];
    if (!first || !second) throw new Error('Expected prepared placeholder cloud sites');
    const request = { name: 'Cloud North', siteId: first.definition.id,
      primaryFocus: 'agriculture' as const, settlers: 20_000, investmentPresetId: 'standard' as const };
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, earthSettlerPool: {
      ...state.earthSettlerPool, availableSettlers: 20_000,
    } });
    const evaluation = service.evaluateStart(request);
    expect(evaluation).toMatchObject({ isValid: true, reason: null,
      componentCost: { commonOre: 170, rareMetals: 160, polarVolatiles: 40 } });
    expect(evaluation.totalCost).toEqual({
      commonOre: evaluation.componentCost.commonOre + evaluation.passengerSupportCost.commonOre,
      rareMetals: evaluation.componentCost.rareMetals + evaluation.passengerSupportCost.rareMetals,
      polarVolatiles: evaluation.componentCost.polarVolatiles + evaluation.passengerSupportCost.polarVolatiles,
    });
    expect(service.start(request)).toBe(true);
    expect(service.projects()).toHaveLength(1);
    const project = service.projects()[0];
    if (!project) throw new Error('Expected the cloud project to start');
    expect(project.settlersCommitted).toBe(20_000);
    expect(service.projectCompletionYear(project.id)).toBeGreaterThan(gameState.gameYear());
    const missingDestination = vi.spyOn(TestBed.inject(DataService), 'getMercuryDestination')
      .mockReturnValue(undefined);
    expect(service.projectCompletionYear(project.id)).toBeNull();
    missingDestination.mockRestore();
    expect(gameState.colonization().earthSettlerPool.allocations).toHaveLength(1);
    const allocation = gameState.colonization().earthSettlerPool.allocations[0];
    if (!allocation) throw new Error('Expected the cloud project passenger reservation');
    const existingCloud = createCloudSettlementTestRecord({ id: 'existing-cloud',
      population: Math.floor(service.config().population.hardCapacity / 2) });
    const current = gameState.colonization();
    gameState.setColonizationState({ ...current, venus: { ...current.venus,
      settlements: { ...current.venus.settlements, [existingCloud.id]: existingCloud } } });
    const retarget = { kind: 'existing_settlement' as const, planetId: 'venus' as const,
      settlementId: existingCloud.id };
    const retargetQuote = gameState.quoteSettlerTransport(retarget, allocation.settlers);
    if (!retargetQuote) throw new Error('Expected a valid alternate cloud-settlement transport quote');
    expect(gameState.reserveSettlerTransport(allocation.id, retarget, allocation.settlers, retargetQuote))
      .toBe(false);
    expect(gameState.colonization().earthSettlerPool.allocations[0]?.target).toEqual(allocation.target);
    gameState.setColonizationState({ ...gameState.colonization(), venus: {
      ...gameState.colonization().venus, settlements: current.venus.settlements,
    } });
    expect(gameState.cancelSettlerTransport(allocation.id)).toBe(false);
    const saved = gameState.serialise();
    gameState.hydrate(saved);
    expect(gameState.serialise().colonization).toEqual(saved.colonization);
    gameState.unlockTech('earth_fusion_drives');
    expect(gameState.launchSettlerTransport(allocation.id, gameState.gameYear(), 'fusion')).toBe(false);
    const deliveryYear = gameState.gameYear();
    for (const [index, componentId] of service.config().componentIds.entries()) {
      const delivery: MercuryComponentDelivery = {
        id: `cloud-part-${index}`, componentId, targetPlanet: 'venus', projectId: project.id,
        projectKind: 'cloud_settlement',
        launchedYear: deliveryYear - 1, launchedMonth: 0, arrivalYear: deliveryYear, arrivalMonth: 0,
      };
      gameState.addMercuryComponentDelivery(delivery);
      expect(gameState.completeVenusCloudSettlementComponent(delivery,
        { year: deliveryYear, month: 0 }).accepted).toBe(true);
      gameState.removeMercuryComponentDelivery(delivery.id);
    }
    expect(service.projectCompletionYear(project.id)).toBeNull();
    expect(gameState.launchSettlerTransport(allocation.id, gameState.gameYear(), 'fusion')).toBe(true);
    const flight = gameState.colonization().venus.earthSettlerTransits[0];
    expect(service.projectCompletionYear(project.id)).toBe(flight?.arrivalYear ?? null);
    const inFlight = gameState.serialise();
    gameState.reset();
    gameState.hydrate(inFlight);
    expect(gameState.colonization().venus.earthSettlerTransits).toHaveLength(1);
    expect(gameState.serialise().colonization).toEqual(inFlight.colonization);
    expect(service.evaluateStart({ ...request, name: 'Cloud Equator', siteId: second.definition.id }).isValid)
      .toBe(false);
  });

  it('rejects cloud-project mutation at the root boundary even if a caller bypasses the quote service', () => {
    const site = preparedCloudSites[0];
    if (!site) throw new Error('Expected prepared placeholder cloud site');
    const project: CloudSettlementBuildProject = {
      id: 'unfunded-cloud', name: 'Unfunded Cloud', siteId: site.definition.id,
      primaryFocus: 'agriculture', settlersCommitted: 20_000, investmentPresetId: 'standard',
      investedMercuryResources: { commonOre: 100, rareMetals: 0, polarVolatiles: 0 },
      requiredComponentIds: ['venus_vat'], completedComponentIds: [], startedYear: gameState.gameYear(),
    };
    const beforeState = gameState.colonization();
    const beforeResources = gameState.mercuryResources();
    const beforeQueue = gameState.mercuryBuildQueue();

    expect(gameState.startVenusCloudSettlementProject(project)).toBe(false);
    expect(gameState.colonization()).toBe(beforeState);
    expect(gameState.mercuryResources()).toBe(beforeResources);
    expect(gameState.mercuryBuildQueue()).toBe(beforeQueue);
  });

  it('allows later cloud sites within two hops of a completed cloud settlement', () => {
    const city = createCloudSettlementTestRecord({ id: 'north-city', siteId: 'venus-cloud-site-north' });
    setExistingCloudRecords([[city.id, city]]);
    const site = preparedCloudSites.find(candidate => candidate.definition.id === 'venus-cloud-site-south');
    if (!site) throw new Error('Missing southern cloud site');
    expect(service.evaluateStart({ name: 'Cloud South', siteId: site.definition.id,
      primaryFocus: 'agriculture', settlers: 20_000, investmentPresetId: 'standard' }).isValid).toBe(false);
  });

  it('keeps cloud development gated instead of deriving an ordinary population tier', () => {
    const cloud = createCloudSettlementTestRecord({ population: 9_000_000 });
    expect(getSettlementTier({ settlement: cloud, habitabilityStars: 3,
      regionSize: populationRegionSize(1, 'venus'),
      populationTuning: authoredPopulationTuning, economyTuning: authoredEconomy.economy }))
      .toEqual({ status: 'approval_required', reason: 'cloud_development' });
  });

  it('reads authored existing cloud records for power without treating their sites as approved', () => {
    const cities = [
      createCloudSettlementTestRecord({ id: 'first', name: 'Aphrodite' }),
      createCloudSettlementTestRecord({ id: 'second', name: 'Ishtar' }),
      createCloudSettlementTestRecord({ id: 'third', name: 'Sapas' }),
    ];
    setExistingCloudRecords(cities.map(city => [city.id, city] as const));
    gameState.setColonizationState({ ...gameState.colonization(), venus: {
      ...gameState.colonization().venus,
      cloudSettlementOperatingStates: { first: 'active_lift', second: 'natural_buoyancy',
        third: 'lost' },
    } });
    expect(service.settlements()).toEqual(cities);
    expect(calculateCloudSettlementPowerUsage(service.settlements(),
      gameState.colonization().venus.cloudSettlementOperatingStates, service.config()))
      .toEqual({ settlementCount: 2, lifeSupportGw: 30, activeLiftGw: 60, totalGw: 90 });
  });

  it('preserves existing cloud settlement state through exact save and load', () => {
    const city = createCloudSettlementTestRecord({ id: 'existing-city', name: 'Aphrodite' });
    setExistingCloudRecords([[city.id, city]]);
    gameState.setColonizationState({ ...gameState.colonization(), venus: {
      ...gameState.colonization().venus,
      cloudSettlementOperatingStates: { [city.id]: 'active_lift' },
    } });
    const saved = gameState.serialise();
    gameState.reset();
    gameState.hydrate(saved);
    expect(gameState.serialise().colonization).toEqual(saved.colonization);
    expect(gameState.colonization().venus.settlements[city.id]).toEqual(city);
    expect(service.start({ name: 'Occupied', siteId: preparedCloudSites[0]?.definition.id ?? '',
      primaryFocus: 'city', settlers: 10_000, investmentPresetId: 'accelerated' })).toBe(false);
    expect(gameState.colonization().venus.cloudSettlementProjects).toEqual({});
  });

  function setExistingCloudRecords(
    entries: readonly (readonly [string, ReturnType<typeof createCloudSettlementTestRecord>])[],
  ): void {
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, venus: { ...state.venus,
      settlements: Object.fromEntries(entries) } });
  }
});

function dataFake(): object {
  return {
    ...researchTestData,
    getAllPlanets: () => planetsJson as unknown as PlanetData[],
    getAllColonizationPlanets: () => definitions,
    getColonizationPlanet: (id: 'mars' | 'venus') => id === 'venus' ? venus : definitions[0],
    getColonizationShared: () => tuning,
    getColonizationContractDefinitions: () => preparedColonizationContracts,
    getTransportUnlockNodeIds: (mode: string) => mode === 'fusion' ? ['earth_fusion_drives'] : [],
    getMercuryComponent: (id: string) => components.find((component) => component.id === id),
    getMercuryDestination: () => ({ id: 'venus', displayName: 'Venus', transitYears: 1 }),
  };
}

function terraformingState(overrides: Partial<PlanetTerraformingState> = {}): PlanetTerraformingState {
  return { planetId: 'venus', currentPhaseId: 'venus_phase_1_cooling', phaseStartYear: 2033,
    effectivePhaseDuration: 100, activeChoiceIds: [], activeBoostIds: [],
    activeAlwaysAvailableIds: [], venusOpeningDecision: 'wild', sliderValues: {},
    pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [], completedPhaseIds: [],
    completedPhaseYears: {}, stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [],
    actionDeliveries: [], waterLevelKm3: 0, controlledWater: null, ...overrides };
}
