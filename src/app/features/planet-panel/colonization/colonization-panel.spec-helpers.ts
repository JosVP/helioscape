import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import planetsJson from '../../../../../public/data/planets.json';
import jupiterPlanetJson from '../../../../../public/data/planets/jupiter.json';
import saturnPlanetJson from '../../../../../public/data/planets/saturn.json';
import uranusPlanetJson from '../../../../../public/data/planets/uranus.json';
import neptunePlanetJson from '../../../../../public/data/planets/neptune.json';
import componentsJson from '../../../../../public/data/mercury-components.json';
import marsPocMap from '../../../../../public/data/ai/colonization/poc-geography/mars.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import cultureJson from '../../../../../public/data/culture-events.json';
import marsCultureJson from '../../../../../public/data/culture-events/colonization-mars.json';
import venusCultureJson from '../../../../../public/data/culture-events/colonization-venus.json';
import { venusColonization as venusJson, preparedColonizationContracts }
  from '@app/core/testing/colonization-test-data';
import venusPocMap from '../../../../../public/data/ai/colonization/poc-geography/venus.json';
import terraformingJson from '../../../../../public/data/terraforming.json';
import { marsColonization } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, ColonizationPlanetId, ColonizationSharedData,
  MercuryComponent, PlanetData, PocGeographyMap, RegionalOrCloudSettlementRecord, TerraformingData } from '@app/core/models';
import type { CloudSettlementRecord, OrdinarySettlementRecord } from '@app/core/models/colonization-settlement.model';
import { DataService } from '@app/core/services/data.service';
import { researchTestData } from '@app/core/testing/research-test-data';
import { GameStateService } from '@app/core/services/game-state.service';
import { DEBUG_MODE_AVAILABLE } from '@app/core/services/debug.service';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { parsePocGeographyMap } from '@app/core/models/colonization-poc-geography.validation';
import { makeTerraformingState } from '@app/core/systems/terraforming.service.spec-helpers';
import { populationRegionSize } from '@app/core/systems/colonization/colonization-population-test-fixtures';
import { ColonizationPanelComponent } from './colonization-panel.component';

export const tuning = sharedJson as unknown as ColonizationSharedData;
const definitions = [marsColonization, venusJson] as unknown as ColonizationPlanetDefinition[];
const components = componentsJson as unknown as MercuryComponent[];
const cultureEvents = [...cultureJson, ...marsCultureJson, ...venusCultureJson];
const terraforming = terraformingJson as unknown as TerraformingData;
const geography = {
  mars: parsePocGeographyMap(marsPocMap, definitions[0]),
  venus: parsePocGeographyMap(venusPocMap, definitions[1]),
};
export function configureColonizationTest(planetId: ColonizationPlanetId,
  debugModeAvailable = true): void {
  TestBed.resetTestingModule();
  const definition = (id: ColonizationPlanetId): ColonizationPlanetDefinition => {
    const result = definitions.find((item) => item.planetId === id);
    if (!result) throw new Error(`Missing definition: ${id}`);
    return result;
  };
  TestBed.configureTestingModule({ providers: [
    { provide: DEBUG_MODE_AVAILABLE, useValue: debugModeAvailable },
    { provide: DataService, useValue: {
    ...researchTestData,
    getAllPlanets: () => [...planetsJson, jupiterPlanetJson, saturnPlanetJson,
      uranusPlanetJson, neptunePlanetJson] as unknown as PlanetData[],
    getAllColonizationPlanets: () => definitions,
    getColonizationPlanet: definition,
    getColonizationPocGeography: (id: ColonizationPlanetId) => geography[id],
    getColonizationShared: () => tuning,
    getColonizationContractDefinitions: () => preparedColonizationContracts,
    getColonizationPopulationTuning: () => preparedColonizationContracts.population,
    getColonizationEconomyTuning: () => preparedColonizationContracts.economy,
    getColonizationNaturalGrowthTuning: () => preparedColonizationContracts.naturalGrowth,
    getColonizationMockRegionSize: (id: ColonizationPlanetId, regionId: string) =>
      populationRegionSize(1, id, regionId),
    getColonizationSettlementFocuses: () => preparedColonizationContracts.focuses,
    getAllCultureEvents: () => cultureEvents,
    getColonizationRegion: (id: ColonizationPlanetId, regionId: string) =>
      definition(id).regions.find((region) => region.id === regionId),
    getCultureEvent: () => undefined,
    getColonizationProjection: (id: ColonizationPlanetId, regionId: string, phaseId: string) =>
      definition(id).regions.find((region) => region.id === regionId)?.projections
        .find((projection) => projection.phaseId === phaseId),
    getTerraformingPlanet: (id: ColonizationPlanetId) => terraforming.planets[id],
    getMercuryComponent: (id: string) => components.find((component) => component.id === id),
    getMercuryDestination: () => ({ id: 'venus', displayName: 'Venus', transitYears: 1 }),
    getTransportUnlockNodeIds: () => ['earth_fusion_drives'],
  } }] });
  const gameState = TestBed.inject(GameStateService);
  gameState.reset();
  gameState.initPlanetTerraforming('mars', makeTerraformingState());
  gameState.initPlanetTerraforming('venus', { ...makeTerraformingState(), planetId: 'venus',
    currentPhaseId: 'venus_phase_1_cooling', venusOpeningDecision: 'wild' });
  for (const id of ['mars', 'venus'] as const) {
    const initial = gameState.colonization();
    gameState.setColonizationState({ ...initial, [id]: { ...initial[id], isUnlocked: true,
      unlockedByPolicyId: 'test', unlockedSettlementTypes: id === 'mars' ? ['surface'] : ['cloud'],
    } });
  }
  const initial = gameState.colonization();
  gameState.setColonizationState({ ...initial, earthSettlerPool: {
    ...initial.earthSettlerPool, availableSettlers: 400_000,
  } });
  gameState.updateMercuryResources({ commonOre: 100_000, rareMetals: 100_000, polarVolatiles: 100_000 });
  TestBed.inject(ColonizationUiStateService).activate(planetId);
}

export function getPocGeography(id: ColonizationPlanetId): PocGeographyMap {
  return geography[id];
}

export function findColonizationButton(host: HTMLElement, label: string): HTMLButtonElement {
  const button = [...host.querySelectorAll<HTMLButtonElement>('button')]
    .find((item) => item.textContent?.trim().toLocaleLowerCase().includes(label.toLocaleLowerCase()));
  if (!button) throw new Error(`Expected button: ${label}`);
  return button;
}

export function mountColonizationPanel(planetId: ColonizationPlanetId): ComponentFixture<ColonizationPanelComponent> {
  const fixture = TestBed.createComponent(ColonizationPanelComponent);
  fixture.componentRef.setInput('planetId', planetId);
  fixture.detectChanges();
  return fixture;
}

export function seedSettlement(planetId: 'mars',
  overrides?: Partial<OrdinarySettlementRecord>): OrdinarySettlementRecord;
export function seedSettlement(planetId: 'venus',
  overrides?: Partial<CloudSettlementRecord>): CloudSettlementRecord;
export function seedSettlement(planetId: ColonizationPlanetId,
  overrides?: Partial<OrdinarySettlementRecord> | Partial<CloudSettlementRecord>): RegionalOrCloudSettlementRecord;
export function seedSettlement(planetId: ColonizationPlanetId,
  overrides: Partial<OrdinarySettlementRecord> | Partial<CloudSettlementRecord> = {}):
  RegionalOrCloudSettlementRecord {
  const progress = { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } };
  const city: RegionalOrCloudSettlementRecord = planetId === 'mars'
    ? { kind: 'ordinary', id: `${planetId}_city`, name: 'Our city', planetId: 'mars',
      regionId: 'mars_elysium', environment: 'surface', primaryFocus: 'agriculture',
      foundedYear: 2033, population: 120_000, secondaryFocus: null, progress }
    : { kind: 'cloud', id: `${planetId}_city`, name: 'Our city', planetId: 'venus',
      siteId: 'venus-cloud-site-north', primaryFocus: 'agriculture',
      foundedYear: 2033, population: 120_000, progress };
  const merged = city.kind === 'ordinary'
    ? { ...city, ...(overrides as Partial<OrdinarySettlementRecord>) }
    : { ...city, ...(overrides as Partial<CloudSettlementRecord>) };
  storeSettlement(planetId, merged);
  return merged;
}

export function seedOrdinarySettlement(planetId: ColonizationPlanetId,
  overrides: Partial<OrdinarySettlementRecord> = {}): OrdinarySettlementRecord {
  const city: OrdinarySettlementRecord = { kind: 'ordinary', id: `${planetId}_city`,
    name: 'Our city', planetId, regionId: planetId === 'mars' ? 'mars_elysium' : 'venus_ishtar_highlands',
    environment: 'surface', primaryFocus: 'agriculture', foundedYear: 2033,
    population: 120_000, secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    ...overrides };
  storeSettlement(planetId, city);
  return city;
}

function storeSettlement(planetId: ColonizationPlanetId, city: RegionalOrCloudSettlementRecord): void {
  const gameState = TestBed.inject(GameStateService), state = gameState.colonization();
  const planet = state[planetId];
  gameState.setColonizationState({ ...state, [planetId]: { ...planet,
    settlements: { ...planet.settlements, [city.id]: city },
    capitalSettlementId: city.kind === 'ordinary' ? city.id : planet.capitalSettlementId,
    cloudSettlementOperatingStates: city.kind === 'cloud'
      ? { ...planet.cloudSettlementOperatingStates, [city.id]: 'natural_buoyancy' }
      : planet.cloudSettlementOperatingStates } });
}

export function setAvailableSettlers(planetId: ColonizationPlanetId, availableSettlers: number): void {
  void planetId;
  const gameState = TestBed.inject(GameStateService), state = gameState.colonization();
  gameState.setColonizationState({ ...state, earthSettlerPool: {
    ...state.earthSettlerPool, availableSettlers,
  } });
}