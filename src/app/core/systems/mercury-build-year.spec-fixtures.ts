import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { ColonizationPlanetDefinition, ColonizationSharedData, MercuryBuilding,
  MercuryDestination, MercuryMapData, PlanetData, SerializedGameState } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { marsColonization, venusColonization } from '@app/core/testing/colonization-test-data';
import { MercuryBuildService } from './mercury-build.service';
import { MercuryBuildYearProcessorService } from './mercury-build-year-processor.service';
import planetsJson from '../../../../public/data/planets.json';
import buildingsJson from '../../../../public/data/mercury-buildings.json';
import mapJson from '../../../../public/data/mercury-map.json';
import destinationsJson from '../../../../public/data/mercury-destinations.json';
import sharedJson from '../../../../public/data/colonization/shared.json';

export function setupMercuryYear(transitYears = 1) {
  vi.spyOn(Date, 'now').mockReturnValue(1_795_000_000_000);
  TestBed.configureTestingModule({ providers: [
    { provide: AudioService, useValue: { isInitialised: () => false } },
    { provide: DebugService, useValue: { mercuryBaseAvailable: signal(false) } },
  ] });
  const data = TestBed.inject(DataService);
  const buildings = buildingsJson as unknown as MercuryBuilding[];
  const destinations = destinationsJson as MercuryDestination[];
  vi.spyOn(data, 'getAllPlanets').mockReturnValue(planetsJson as unknown as PlanetData[]);
  vi.spyOn(data, 'getAllColonizationPlanets').mockReturnValue(
    [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[]);
  vi.spyOn(data, 'getColonizationShared').mockReturnValue(sharedJson as unknown as ColonizationSharedData);
  vi.spyOn(data, 'getMercuryBuilding').mockImplementation(id => buildings.find(def => def.id === id));
  vi.spyOn(data, 'getMercuryMapData').mockReturnValue(mapJson as unknown as MercuryMapData);
  vi.spyOn(data, 'getMercuryDestination').mockImplementation(id => {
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
        status: 'building', buildProgressYears: 1, totalBuildYears: 2 },
      { id: 'factory', buildingId: 'factory', col: 0, row: 0,
        status: 'building', buildProgressYears: 1, totalBuildYears: 3 },
    ],
    mercuryBuildQueue: [
      { componentId: 'odn', targetPlanet: 'mars', progressYears: 0, totalYears: 1 },
      { componentId: 'miner', targetPlanet: 'mercury', progressYears: 0, totalYears: 1 },
      { componentId: 'bioreactor', targetPlanet: 'mars', progressYears: 0, totalYears: 1 },
      { componentId: 'precipitationEngine', targetPlanet: 'mars', progressYears: 0, totalYears: 1 },
    ],
  };
  state.hydrate(structuredClone(saved));
  const processor = TestBed.inject(MercuryBuildYearProcessorService);
  const build = TestBed.inject(MercuryBuildService);
  return { state, saved, origin, processor, build };
}

export function seedCloudProject(state: GameStateService, origin: number): void {
  const current = state.colonization();
  state.setColonizationState({ ...current, venus: { ...current.venus, cloudSettlementProjects: {
    city: { id: 'city', name: 'Test city', startedYear: origin, settlersCommitted: 10_000,
      investmentPresetId: 'basic', requiredComponentIds: [
        'cloud_settlement_frame', 'cloud_settlement_life_support', 'cloud_settlement_power_cell',
      ], completedComponentIds: [], investedMercuryResources: {
        commonOre: 100, rareMetals: 100, polarVolatiles: 100,
      } },
  } } });
}