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
import { BioPhaseService } from './bio-phase.service';
import { BioPhaseProgressionService } from './bio-phase/bio-phase-progression.service';
import { DysonService } from './dyson.service';
import { MercuryBuildService } from './mercury-build.service';
import { MercuryUpgradeService } from './mercury-upgrade.service';
import planetsJson from '../../../../public/data/planets.json';
import buildingsJson from '../../../../public/data/mercury-buildings.json';
import mapJson from '../../../../public/data/mercury-map.json';
import upgradesJson from '../../../../public/data/mercury-upgrades.json';
import bioJson from '../../../../public/data/bio-phases.json';
import terraformingJson from '../../../../public/data/terraforming.json';
import sharedJson from '../../../../public/data/colonization/shared.json';

export function setupTimeline(busy = true) {
  TestBed.configureTestingModule({ providers: [
    { provide: AudioService, useValue: { isInitialised: () => false } },
    { provide: DebugService, useValue: { mercuryBaseAvailable: signal(false) } },
  ] });
  const data = TestBed.inject(DataService);
  const buildings = buildingsJson as unknown as MercuryBuilding[];
  vi.spyOn(data, 'getAllPlanets').mockReturnValue(planetsJson as unknown as PlanetData[]);
  vi.spyOn(data, 'getAllColonizationPlanets').mockReturnValue([]);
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
      row: id === 'mining_outpost' ? 47 : 0, status, buildProgressYears: 1, totalBuildYears: 10 };
  }
  const saved: SerializedGameState = {
    ...state.serialise(), gameYear: year, isPaused: true,
    mercuryResources: { commonOre: 100, rareMetals: 100, polarVolatiles: 100 },
    mercuryBuildings: [building('mining_outpost'), building('factory'), building('mass_driver'),
      ...(busy ? [building('solar_array', 'building')] : [])],
    mercuryMiners: { ...state.mercuryMiners(), assignments: { mine_z1_a: 1 } },
    mercuryBuildQueue: busy ? [{ componentId: 'miner', targetPlanet: 'mercury',
      progressYears: 2, totalYears: 10 }] : [],
    mercuryOverdriveTier: 1, dysonPanelCount: 1_000, dysonPanelTier: 'basic',
    bioPhases: { mars: { ...initialBio, phases: initialBio.phases.map((phase, index) =>
      index === 0 ? { ...phase, status: 'running', actionsTaken: [bioJson.mars[0].actions[0]],
        progressYears: 2, startedYear: year - 2 } : phase) } },
    terraforming: { mars: { planetId: 'mars', currentPhaseId: terraformingJson.planets.mars.phases[0].id,
      phaseStartYear: year - 2, effectivePhaseDuration: 100,
      activeChoiceIds: [terraformingJson.planets.mars.phases[0].choices[0].id],
      activeBoostIds: [], activeAlwaysAvailableIds: [], venusOpeningDecision: null, sliderValues: {},
      pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [], completedPhaseIds: [],
      stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [], actionDeliveries: [], waterLevelKm3: 0 } },
  };
  state.hydrate(structuredClone(saved));
  const build = TestBed.inject(MercuryBuildService);
  const dyson = TestBed.inject(DysonService);
  TestBed.inject(MercuryUpgradeService);
  TestBed.inject(BioPhaseService);
  const loop = TestBed.inject(GameLoopService);
  return { state, saved, build, dyson, progression, loop };
}