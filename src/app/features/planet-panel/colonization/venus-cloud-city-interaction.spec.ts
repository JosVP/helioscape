import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import mercuryComponentsJson from '../../../../../public/data/mercury-components.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import venusJson from '../../../../../public/data/colonization/venus.json';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, MercuryComponent, PlanetData,
  PlanetTerraformingState,
} from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { VenusCloudCityService } from '@app/core/systems/colonization/venus-cloud-city.service';
import { ColonizationMarkerLayerComponent } from '@app/features/orrery/colonization-marker-layer.component';
import { VenusCloudCityPanelComponent } from './venus-cloud-city-panel.component';

const tuning = sharedJson as unknown as ColonizationSharedData;
const venus = venusJson as unknown as ColonizationPlanetDefinition;
const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const components = mercuryComponentsJson as unknown as MercuryComponent[];

describe('Venus cloud-city interaction', () => {
  let gameState: GameStateService;
  let cloudCities: VenusCloudCityService;
  let uiState: ColonizationUiStateService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService, ColonizationService,
      VenusCloudCityService, ColonizationUiStateService,
      { provide: DataService, useValue: dataFake() }] });
    gameState = TestBed.inject(GameStateService);
    cloudCities = TestBed.inject(VenusCloudCityService);
    uiState = TestBed.inject(ColonizationUiStateService);
    TestBed.inject(ColonizationService);
    gameState.reset();
    gameState.initPlanetTerraforming('venus', terraformingState());
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, venus: { ...state.venus, isUnlocked: true,
      unlockedByPolicyId: 'venus_wild_controlled_cooling', unlockedSettlementTypes: ['cloud'],
      availableSettlers: 200_000 } });
    gameState.updateMercuryResources({ commonOre: 20_000, rareMetals: 20_000,
      polarVolatiles: 20_000 });
    uiState.activate('venus');
  });

  it('founds, selects, inspects, renames, and invests without surface-stat UI', () => {
    const fixture = TestBed.createComponent(VenusCloudCityPanelComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const name = host.querySelector<HTMLInputElement>('input:not([type="range"])');
    if (!name) throw new Error('Expected founding name input');
    name.value = 'Morning Star';
    name.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    findButton(host, 'Queue cloud city').click();
    fixture.detectChanges();
    expect(gameState.mercuryBuildQueue()).toHaveLength(3);

    const project = cloudCities.projects()[0];
    if (!project) throw new Error('Expected queued cloud-city project');
    project.requiredComponentIds.forEach((componentId) =>
      gameState.completeVenusCloudCityComponent(project.id, componentId, 2050));
    fixture.detectChanges();

    const marker = TestBed.createComponent(ColonizationMarkerLayerComponent);
    marker.componentRef.setInput('markers', [{ regionId: null, settlementId: project.id,
      label: 'Morning Star', ariaLabel: 'Morning Star, Venus cloud city. Select city.',
      kind: 'cloud-city', xPercent: 50, yPercent: 40, selected: false,
      projectionOverlay: null }]);
    marker.detectChanges();
    (marker.nativeElement as HTMLElement).querySelector('button')?.click();
    fixture.detectChanges();
    expect(uiState.selectedSettlementId()).toBe(project.id);
    expect(host.textContent).toContain('Atmospheric settlement');
    expect(host.textContent).toContain('Engineered Self-Sufficiency');
    expect(host.textContent).not.toContain('Minerals');
    expect(host.textContent).not.toContain('Fertility');

    const rename = host.querySelector<HTMLInputElement>('.cloud-city-panel__rename input');
    if (!rename) throw new Error('Expected rename input');
    rename.value = 'Asteria';
    rename.dispatchEvent(new Event('input'));
    findButton(host, 'Rename').click();
    fixture.detectChanges();
    expect(gameState.colonization().venus.settlements[project.id]?.name).toBe('Asteria');

    gameState.setColonizationSettlementPopulation('venus', project.id, 100_000);
    fixture.detectChanges();
    findButton(host, 'Invest toward established').click();
    expect(gameState.colonization().venus.commitments[0]?.kind).toBe('development');
  });
});

function findButton(host: HTMLElement, label: string): HTMLButtonElement {
  const button = [...host.querySelectorAll<HTMLButtonElement>('button')]
    .find((item) => item.textContent?.trim().toLocaleLowerCase().includes(label.toLocaleLowerCase()));
  if (!button) throw new Error(`Expected button: ${label}`);
  return button;
}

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

function terraformingState(): PlanetTerraformingState {
  return { planetId: 'venus', currentPhaseId: 'venus_phase_1_cooling', phaseStartYear: 2033,
    effectivePhaseDuration: 100, activeChoiceIds: [], activeBoostIds: [],
    activeAlwaysAvailableIds: [], venusOpeningDecision: 'wild', sliderValues: {},
    pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [], completedPhaseIds: [],
    stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [], actionDeliveries: [],
    waterLevelKm3: 0 };
}
