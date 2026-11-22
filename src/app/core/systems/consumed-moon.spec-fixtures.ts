import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { BioPhasesJson, JovianExportConfig, MercuryComponent, MercuryDestination, MoonData,
  PlanetData, TerraformingData } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { MercuryPlacementService } from './mercury-placement.service';
import { MercuryRefineryService } from './mercury-refinery.service';
import { MercuryLaunchService } from './mercury-launch.service';
import { MercurySidebarLogicService } from '@app/features/mercury/mercury-hud/sidebar/mercury-sidebar-logic.service';
import planetsJson from '../../../../public/data/planets.json';
import jupiterJson from '../../../../public/data/planets/jupiter.json';
import saturnJson from '../../../../public/data/planets/saturn.json';
import uranusJson from '../../../../public/data/planets/uranus.json';
import neptuneJson from '../../../../public/data/planets/neptune.json';
import moonsJson from '../../../../public/data/moon.json';
import componentsJson from '../../../../public/data/mercury-components.json';
import destinationsJson from '../../../../public/data/mercury-destinations.json';
import bioJson from '../../../../public/data/bio-phases.json';
import terraformingJson from '../../../../public/data/terraforming.json';

const terraforming = terraformingJson as TerraformingData;

export function europaImpactComponentIds(): string[] {
  const choice = terraforming.planets['venus'].openingDecision?.choices.find(
    item => item.id === 'venus_od_europa_impact');
  if (!choice?.requiredInfrastructure) throw new Error('Missing Europa impact infrastructure');
  return choice.requiredInfrastructure.map(requirement => requirement.componentId);
}

export function jovianExportConfigs(): JovianExportConfig[] {
  return terraforming.planets['mars'].phases.flatMap(phase => phase.choices)
    .flatMap(choice => choice.jovianExportConfig ? [choice.jovianExportConfig] : []);
}

export function configureConsumedMoonTest(): GameStateService {
  TestBed.configureTestingModule({ providers: [
    { provide: AudioService, useValue: { isInitialised: () => false } },
    { provide: DebugService, useValue: { mercuryBaseAvailable: signal(true) } },
    { provide: MercuryPlacementService, useValue: {} },
    { provide: MercuryRefineryService, useValue: {} },
    { provide: MercuryLaunchService, useValue: {
      operationalPadCount: () => 1, effectiveShippingThroughput: () => 8,
    } },
    { provide: MercurySidebarLogicService, useValue: {
      getComponentIconPath: () => '/assets/ai/svg/components/skyhook.svg',
      queueBlockReason: () => null,
    } },
  ] });
  const data = TestBed.inject(DataService);
  const planets = [...planetsJson, jupiterJson, saturnJson, uranusJson, neptuneJson] as unknown as PlanetData[];
  const moons = moonsJson as unknown as MoonData[];
  const components = componentsJson as MercuryComponent[];
  const destinations = destinationsJson as MercuryDestination[];
  const bio = bioJson as BioPhasesJson;
  vi.spyOn(data, 'getPlanet').mockImplementation(id => {
    const planet = planets.find(item => item.id === id);
    if (!planet) throw new Error(`Missing planet ${id}`);
    return planet;
  });
  vi.spyOn(data, 'getAllMoons').mockReturnValue(moons);
  vi.spyOn(data, 'getMoonData').mockImplementation(id => moons.find(item => item.id === id));
  vi.spyOn(data, 'getAllMercuryComponents').mockReturnValue(components);
  vi.spyOn(data, 'getMercuryComponent').mockImplementation(id => components.find(item => item.id === id));
  vi.spyOn(data, 'getAllMercuryDestinations').mockReturnValue(destinations);
  vi.spyOn(data, 'getMercuryDestination').mockImplementation(id => destinations.find(item => item.id === id));
  vi.spyOn(data, 'getAllTerraformingPlanets').mockReturnValue(
    Object.values(terraforming.planets));
  vi.spyOn(data, 'getBioPhases').mockImplementation(id => Array.isArray(bio[id]) ? bio[id] : []);
  const state = TestBed.inject(GameStateService);
  const saved = currentSaveFixture();
  state.hydrate({ ...saved, mercuryResources: {
    commonOre: 1000, rareMetals: 1000, polarVolatiles: 1000,
  } });
  return state;
}