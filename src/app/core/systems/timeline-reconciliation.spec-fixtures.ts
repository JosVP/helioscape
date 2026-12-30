import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { BioPhaseDef, MercuryBuilding, MercuryMapData, PlanetData,
  TerraformingPlanetData, SerializedGameState, PlacedBuilding,
  ColonizationSharedData, MercuryOverdriveTier, MercuryUpgrade } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { BioPhaseService } from './bio-phase.service';
import { ColonizationService } from './colonization.service';
import { BioPhaseProgressionService } from './bio-phase/bio-phase-progression.service';
import { DysonService } from './dyson.service';
import { MercuryBuildService } from './mercury-build.service';
import { MercuryUpgradeService } from './mercury-upgrade.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import planetsJson from '../../../../public/data/planets.json';
import buildingsJson from '../../../../public/data/mercury-buildings.json';
import mapJson from '../../../../public/data/mercury-map.json';
import upgradesJson from '../../../../public/data/mercury-upgrades.json';
import bioJson from '../../../../public/data/bio-phases.json';
import terraformingJson from '../../../../public/data/terraforming.json';
import sharedJson from '../../../../public/data/colonization/shared.json';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { researchTestData } from '@app/core/testing/research-test-data';

export function setupTimeline(
  busy = true,
  reverseServiceInitialization = false,
  beforeServiceInitialization?: (data: DataService) => void,
) {
  TestBed.configureTestingModule({ providers: [
    { provide: AudioService, useValue: { isInitialised: () => false } },
    { provide: DebugService, useValue: {
      mercuryBaseAvailable: signal(false),
      crashEuropa: signal(false),
      enableTerraforming: signal(false),
      enableColonization: () => false,
      oneSecondTerraforming: signal(false),
      bypassTerraformingRequirements: signal(false),
      researchHubInstantResearch: signal(false),
    } },
  ] });
  const data = TestBed.inject(DataService);
  vi.spyOn(data, 'getResearchNode').mockImplementation(researchTestData.getResearchNode);
  vi.spyOn(data, 'getResearchArc').mockImplementation(researchTestData.getResearchArc);
  const buildings = buildingsJson as unknown as MercuryBuilding[];
  const planets = planetsJson as unknown as PlanetData[];
  vi.spyOn(data, 'getAllPlanets').mockReturnValue(planets);
  vi.spyOn(data, 'getPlanet').mockImplementation(id => {
    const planet = planets.find(item => item.id === id);
    if (!planet) throw new Error(`Missing test planet "${id}"`);
    return planet;
  });
  vi.spyOn(data, 'getAllColonizationPlanets').mockReturnValue([]);
  vi.spyOn(data, 'getColonizationContractDefinitions').mockReturnValue(
    preparedColonizationContracts);
  vi.spyOn(data, 'getColonizationShared').mockReturnValue(sharedJson as unknown as ColonizationSharedData);
  vi.spyOn(data, 'getMercuryBuilding').mockImplementation(id => buildings.find(def => def.id === id));
  vi.spyOn(data, 'getMercuryMapData').mockReturnValue(mapJson as unknown as MercuryMapData);
  vi.spyOn(data, 'getAllMercuryUpgrades').mockReturnValue(upgradesJson.upgrades as unknown as MercuryUpgrade[]);
  vi.spyOn(data, 'getMercuryOverdriveTier').mockImplementation(tier =>
    (upgradesJson.overdrive.tiers as MercuryOverdriveTier[]).find(def => def.tier === tier));
  vi.spyOn(data, 'getBioPhases').mockImplementation(id =>
    id === 'mars' ? bioJson.mars as BioPhaseDef[] : []);
  vi.spyOn(data, 'getTerraformingPlanet').mockReturnValue(
    terraformingJson.planets.mars as unknown as TerraformingPlanetData);
  const state = TestBed.inject(GameStateService);
  state.reset();
  const progression = TestBed.inject(BioPhaseProgressionService);
  const initialBio = progression.createInitialPlanetState('mars');
  const year = state.gameYear();
  function building(id: string, status: PlacedBuilding['status'] = 'operational'): PlacedBuilding {
    return { id, buildingId: id, col: id === 'mining_outpost' ? 49 : 0,
      row: id === 'mining_outpost' ? 47 : 0, status,
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      buildProgressYears: 1, totalBuildYears: 10 };
  }
  const saved: SerializedGameState = {
    ...state.serialise(), gameYear: year, isPaused: true,
    colonization: currentSaveFixture(year).colonization,
    mercuryResources: { commonOre: 100, rareMetals: 100, polarVolatiles: 100 },
    mercuryBuildings: [building('mining_outpost'), building('factory'), building('mass_driver'),
      ...(busy ? [building('solar_array', 'building')] : [])],
    mercuryMiners: { ...state.mercuryMiners(), assignments: { mine_z1_a: 1 } },
    mercuryBuildQueue: busy ? [{ id: 'busy-miner', componentId: 'miner', targetPlanet: 'mercury',
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, progressYears: 2, totalYears: 10 }] : [],
    mercuryBuildingOverdriveTiers: {}, dysonPanelCount: 1_000, dysonPanelTier: 'basic',
    bioPhases: { mars: { ...initialBio, phases: initialBio.phases.map((phase, index) =>
      index === 0 ? { ...phase, status: 'running', actionsTaken: [bioJson.mars[0].actions[0]],
        progressYears: 2, startedYear: year - 2 } : phase) } },
    terraforming: { mars: { planetId: 'mars', currentPhaseId: terraformingJson.planets.mars.phases[0].id,
      phaseStartYear: year - 2, effectivePhaseDuration: 100,
      activeChoiceIds: [terraformingJson.planets.mars.phases[0].choices[0].id],
      activeBoostIds: [], activeAlwaysAvailableIds: [], venusOpeningDecision: null, sliderValues: {},
      pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [], completedPhaseIds: [],
      completedPhaseYears: {},
      stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [], actionDeliveries: [],
      waterLevelKm3: 0, controlledWater: null } },
  };
  state.hydrate(structuredClone(saved));
  beforeServiceInitialization?.(data);
  const serviceInitializers: (() => void)[] = [
    () => { TestBed.inject(MercuryBuildService); },
    () => { TestBed.inject(DysonService); },
    () => { TestBed.inject(MercuryUpgradeService); },
    () => { TestBed.inject(BioPhaseService); },
  ];
  if (beforeServiceInitialization) {
    serviceInitializers.push(() => { TestBed.inject(ColonizationService); });
  }
  const orderedInitializers = reverseServiceInitialization
    ? [...serviceInitializers].reverse()
    : serviceInitializers;
  for (const initialize of orderedInitializers) initialize();
  const build = TestBed.inject(MercuryBuildService);
  const dyson = TestBed.inject(DysonService);
  const loop = TestBed.inject(GameLoopService);
  TestBed.inject(SimulationYearCoordinatorService).activate();
  return { state, saved, build, dyson, progression, loop };
}