import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { researchTestData } from '@app/core/testing/research-test-data';
import { vi } from 'vitest';
import type { ColonizationPlanetDefinition, ColonizationSharedData, MercuryBuilding,
  MercuryDestination, MercuryMapData, PlanetData, SerializedGameState } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { marsColonization, preparedColonizationContracts, venusColonization }
  from '@app/core/testing/colonization-test-data';
import { MercuryBuildService } from './mercury-build.service';
import { MercuryBuildYearProcessorService } from './mercury-build-year-processor.service';
import { ColonizationService } from './colonization.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import planetsJson from '../../../../public/data/planets.json';
import jupiterPlanetJson from '../../../../public/data/planets/jupiter.json';
import saturnPlanetJson from '../../../../public/data/planets/saturn.json';
import uranusPlanetJson from '../../../../public/data/planets/uranus.json';
import neptunePlanetJson from '../../../../public/data/planets/neptune.json';
import terraformingJson from '../../../../public/data/terraforming.json';
import buildingsJson from '../../../../public/data/mercury-buildings.json';
import mapJson from '../../../../public/data/mercury-map.json';
import destinationsJson from '../../../../public/data/mercury-destinations.json';
import sharedJson from '../../../../public/data/colonization/shared.json';

export function setupMercuryYear(transitYears = 1) {
  vi.spyOn(Date, 'now').mockReturnValue(1_795_000_000_000);
  TestBed.configureTestingModule({ providers: [
    { provide: AudioService, useValue: { isInitialised: () => false } },
    { provide: DebugService, useValue: { mercuryBaseAvailable: signal(false),
      enableColonization: () => false } },
  ] });
  const data = TestBed.inject(DataService);
  vi.spyOn(data, 'getResearchNode').mockImplementation(researchTestData.getResearchNode);
  vi.spyOn(data, 'getResearchArc').mockImplementation(researchTestData.getResearchArc);
  const buildings = buildingsJson as unknown as MercuryBuilding[];
  const destinations = destinationsJson as MercuryDestination[];
  vi.spyOn(data, 'getAllPlanets').mockReturnValue([
    ...planetsJson, jupiterPlanetJson, saturnPlanetJson, uranusPlanetJson, neptunePlanetJson,
  ] as unknown as PlanetData[]);
  vi.spyOn(data, 'getAllColonizationPlanets').mockReturnValue(
    [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[]);
  vi.spyOn(data, 'getColonizationPlanet').mockImplementation(planetId => {
    const definition = [marsColonization, venusColonization]
      .find(candidate => candidate.planetId === planetId);
    if (!definition) throw new Error(`Missing colonization fixture for "${planetId}"`);
    return definition as unknown as ColonizationPlanetDefinition;
  });
  vi.spyOn(data, 'getTerraformingPlanet').mockImplementation(planetId =>
    terraformingJson.planets[planetId] as ReturnType<typeof data.getTerraformingPlanet>);
  vi.spyOn(data, 'getTransportUnlockNodeIds')
    .mockImplementation(mode => mode === 'fusion' ? ['earth_fusion_drives'] : []);
  vi.spyOn(data, 'getColonizationContractDefinitions').mockReturnValue(preparedColonizationContracts);
  vi.spyOn(data, 'getColonizationShared').mockReturnValue(sharedJson as unknown as ColonizationSharedData);
  vi.spyOn(data, 'getMercuryBuilding').mockImplementation(id => buildings.find(def => def.id === id));
  vi.spyOn(data, 'getMercuryMapData').mockReturnValue(mapJson as unknown as MercuryMapData);
  vi.spyOn(data, 'getMercuryDestination').mockImplementation(id => {
    const outpostDestination = preparedColonizationContracts.outpostSites
      ?.find(catalog => catalog.destination?.id === id)?.destination;
    if (outpostDestination) return outpostDestination;
    const destination = destinations.find(def => def.id === id);
    return destination ? { ...destination, transitYears } : undefined;
  });
  const state = TestBed.inject(GameStateService);
  state.reset();
  const origin = state.gameYear();
  const saved: SerializedGameState = { ...state.serialise(), isPaused: true,
    mercuryResources: { commonOre: 100, rareMetals: 100, polarVolatiles: 100 },
    mercuryBuildings: [
      { id: 'rig', buildingId: 'mining_outpost', col: 49, row: 47,
        paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        status: 'building', buildProgressYears: 1, totalBuildYears: 2 },
      { id: 'factory', buildingId: 'factory', col: 0, row: 0,
        paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        status: 'building', buildProgressYears: 1, totalBuildYears: 3 },
    ],
    mercuryBuildQueue: [
      { id: 'odn', componentId: 'odn', targetPlanet: 'mars', paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        progressYears: 0, totalYears: 1 },
      { id: 'miner', componentId: 'miner', targetPlanet: 'mercury', paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        progressYears: 0, totalYears: 1 },
      { id: 'bioreactor', componentId: 'bioreactor', targetPlanet: 'mars',
        paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, progressYears: 0, totalYears: 1 },
      { id: 'precipitationEngine', componentId: 'precipitationEngine', targetPlanet: 'mars',
        paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, progressYears: 0, totalYears: 1 },
    ],
  };
  state.hydrate(structuredClone(saved));
  const processor = TestBed.inject(MercuryBuildYearProcessorService);
  const build = TestBed.inject(MercuryBuildService);
  TestBed.inject(ColonizationService);
  TestBed.inject(SimulationYearCoordinatorService).activate();
  return { state, saved, origin, processor, build };
}

export function queueMercuryMonths(state: GameStateService, months: number): void {
  state.recordSimulationClock(state.simulationMonthProgress(), state.pendingSimulationMonths() + months);
}

export function drainMercuryMonths(): void {
  TestBed.inject(SimulationYearCoordinatorService).drainPendingMonths();
  TestBed.tick();
}

export function advanceMercuryMonths(state: GameStateService, months: number): void {
  queueMercuryMonths(state, months);
  drainMercuryMonths();
}

export function mercurySnapshotAtYear(saved: SerializedGameState, year: number): SerializedGameState {
  const snapshot = structuredClone(saved);
  return { ...snapshot, gameYear: year, colonization: { ...snapshot.colonization,
    mars: { ...snapshot.colonization.mars, lastSimulatedYear: year },
    venus: { ...snapshot.colonization.venus, lastSimulatedYear: year },
  } };
}

export function seedCloudProject(state: GameStateService, origin: number): void {
  const current = state.colonization();
  const project = {
    id: 'city', name: 'Test city', siteId: 'venus-cloud-site-north',
    primaryFocus: 'agriculture' as const, startedYear: origin, settlersCommitted: 10_000,
    investmentPresetId: 'basic' as const, requiredComponentIds: [
      'cloud_settlement_frame', 'cloud_settlement_life_support', 'cloud_settlement_power_cell',
    ], completedComponentIds: [], investedMercuryResources: {
      commonOre: 170, rareMetals: 160, polarVolatiles: 40,
    },
  };
  state.setColonizationState({ ...current,
    earthSettlerPool: { ...current.earthSettlerPool, availableSettlers: 10_000 },
    venus: { ...current.venus, isUnlocked: true, unlockedSettlementTypes: ['cloud'],
      cloudSettlementProjects: {
    city: project,
  } } });
  state.updateMercuryResources({ commonOre: 20_000, rareMetals: 20_000, polarVolatiles: 20_000 });
  state.unlockTech('earth_fusion_drives');
  const target = { kind: 'cloud_project' as const, planetId: 'venus' as const,
    projectId: project.id, settlementId: project.id, name: project.name, siteId: project.siteId,
    primaryFocus: project.primaryFocus, investmentPresetId: project.investmentPresetId };
  const quote = state.quoteSettlerTransport(target, project.settlersCommitted);
  if (!quote || !state.reserveSettlerTransport(`cloud-passengers-${project.id}`, target,
    project.settlersCommitted, quote)) {
    throw new Error('Expected to reserve funded cloud-project passengers on Earth');
  }
}