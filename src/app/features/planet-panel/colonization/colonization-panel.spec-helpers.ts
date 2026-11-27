import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import planetsJson from '../../../../../public/data/planets.json';
import componentsJson from '../../../../../public/data/mercury-components.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import terraformingJson from '../../../../../public/data/terraforming.json';
import { marsColonization } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, ColonizationPlanetId, ColonizationSharedData,
  MercuryComponent, PlanetData, SettlementState, TerraformingData } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { makeTerraformingState } from '@app/core/systems/terraforming.service.spec-helpers';
import { ColonizationPanelComponent } from './colonization-panel.component';

export const tuning = sharedJson as unknown as ColonizationSharedData;
const definitions = [marsColonization, venusJson] as unknown as ColonizationPlanetDefinition[];
const components = componentsJson as unknown as MercuryComponent[];
const terraforming = terraformingJson as unknown as TerraformingData;
export function configureColonizationTest(planetId: ColonizationPlanetId): void {
  TestBed.resetTestingModule();
  const definition = (id: ColonizationPlanetId): ColonizationPlanetDefinition => {
    const result = definitions.find((item) => item.planetId === id);
    if (!result) throw new Error(`Missing definition: ${id}`);
    return result;
  };
  TestBed.configureTestingModule({ providers: [{ provide: DataService, useValue: {
    getAllPlanets: () => planetsJson as unknown as PlanetData[],
    getAllColonizationPlanets: () => definitions,
    getColonizationPlanet: definition,
    getColonizationShared: () => tuning,
    getColonizationRegion: (id: ColonizationPlanetId, regionId: string) =>
      definition(id).regions.find((region) => region.id === regionId),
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
      availableSettlers: 400_000 } });
  }
  gameState.updateMercuryResources({ commonOre: 100_000, rareMetals: 100_000, polarVolatiles: 100_000 });
  TestBed.inject(ColonizationUiStateService).activate(planetId);
}

export function mountColonizationPanel(planetId: ColonizationPlanetId): ComponentFixture<ColonizationPanelComponent> {
  const fixture = TestBed.createComponent(ColonizationPanelComponent);
  fixture.componentRef.setInput('planetId', planetId);
  fixture.detectChanges();
  return fixture;
}

export function seedSettlement(planetId: ColonizationPlanetId,
  overrides: Partial<SettlementState> = {}): SettlementState {
  const city: SettlementState = { id: `${planetId}_city`, name: 'Our city', planetId,
    regionId: planetId === 'mars' ? 'mars_elysium' : null, plannedRegionId: null,
    type: planetId === 'mars' ? 'surface' : 'cloud', foundedYear: 2033, population: 120_000,
    growthAnchorPopulation: 120_000, growthAnchorYear: 2033, developmentStage: 'pioneer',
    completedDevelopmentInvestments: 0, investedMercuryResources: { commonOre: 0,
      rareMetals: 0, polarVolatiles: 0 }, isCapital: true,
    cloudSettlementState: planetId === 'venus' ? 'natural_buoyancy' : null, transitionState: null, ...overrides };
  const gameState = TestBed.inject(GameStateService), state = gameState.colonization();
  gameState.setColonizationState({ ...state, [planetId]: { ...state[planetId],
    settlements: { ...state[planetId].settlements, [city.id]: city } } });
  return city;
}

export function setAvailableSettlers(planetId: ColonizationPlanetId, availableSettlers: number): void {
  const gameState = TestBed.inject(GameStateService), state = gameState.colonization();
  gameState.setColonizationState({ ...state, [planetId]: { ...state[planetId], availableSettlers } });
}