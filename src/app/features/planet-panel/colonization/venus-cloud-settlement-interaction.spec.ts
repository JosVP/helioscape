import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import mercuryComponentsJson from '../../../../../public/data/mercury-components.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import terraformingJson from '../../../../../public/data/terraforming.json';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, ColonizationSharedData, MercuryComponent, PlanetData, PlanetTerraformingState, TerraformingData } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { advanceVenusTransitions } from '@app/core/services/game-state/venus-transition-state.reducer';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';
import { ColonizationMarkerLayerComponent } from '@app/features/orrery/colonization-marker-layer.component';
import { ColonizationPanelComponent } from './colonization-panel.component';

const tuning = sharedJson as unknown as ColonizationSharedData;
const venus = venusJson as unknown as ColonizationPlanetDefinition;
const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const components = mercuryComponentsJson as unknown as MercuryComponent[];
const terraforming = terraformingJson as unknown as TerraformingData;

describe('Venus cloud-settlement interaction', () => {
  let gameState: GameStateService;
  let cloudSettlements: VenusCloudSettlementService;
  let uiState: ColonizationUiStateService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService, ColonizationService,
      VenusCloudSettlementService, ColonizationUiStateService,
      { provide: DataService, useValue: dataFake() }] });
    gameState = TestBed.inject(GameStateService);
    cloudSettlements = TestBed.inject(VenusCloudSettlementService);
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
    const fixture = TestBed.createComponent(ColonizationPanelComponent);
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const vignette = host.querySelector<HTMLImageElement>('.colonization-settlement-detail__vignette');
    expect(vignette?.getAttribute('src')).toBe('/assets/ai/vignettes/venus-cloud-settlement-aloft.png');
    expect(vignette?.alt).not.toMatch(/placeholder/i);
    expect(host.querySelector('app-colonization-projection-selector')).toBeNull();
    const name = host.querySelector<HTMLInputElement>('input:not([type="range"])');
    if (!name) throw new Error('Expected founding name input');
    name.value = 'Morning Star';
    name.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    findButton(host, 'Queue cloud settlement').click();
    fixture.detectChanges();
    expect(gameState.mercuryBuildQueue()).toHaveLength(3);

    const project = cloudSettlements.projects()[0];
    if (!project) throw new Error('Expected queued cloud-settlement project');
    project.requiredComponentIds.forEach((componentId) =>
      gameState.completeVenusCloudSettlementComponent(project.id, componentId, 2050));
    fixture.detectChanges();

    const marker = TestBed.createComponent(ColonizationMarkerLayerComponent);
    marker.componentRef.setInput('markers', [{ regionId: null, settlementId: project.id,
      label: 'Morning Star', ariaLabel: 'Morning Star, Venus cloud settlement. Select settlement.',
      kind: 'cloud-settlement', xPercent: 50, yPercent: 40, selected: false,
      projectionOverlay: null }]);
    marker.detectChanges();
    (marker.nativeElement as HTMLElement).querySelector('button')?.click();
    fixture.detectChanges();
    expect(uiState.selectedSettlementId()).toBe(project.id);
    expect(host.textContent).toContain('Cloud settlement');
    expect(host.textContent).toContain('Engineered Self-Sufficiency');
    expect(host.textContent).toContain('First Cloud Settlement');
    expect(host.textContent).toContain('Atmospheric Pioneer');
    expect(host.textContent).not.toMatch(/(?:cloud|sky)[ -]?cit(?:y|ies)/i);
    expect(host.querySelector('[data-template-id="venus_settlement_founded"]')).not.toBeNull();
    expect(host.textContent).not.toContain('Minerals');
    expect(host.textContent).not.toContain('Fertility');

    const rename = host.querySelector<HTMLInputElement>('.settlement-history__rename input');
    if (!rename) throw new Error('Expected rename input');
    rename.value = 'Asteria';
    rename.dispatchEvent(new Event('input'));
    findButton(host, 'Rename').click();
    fixture.detectChanges();
    expect(gameState.colonization().venus.settlements[project.id]?.name).toBe('Asteria');

    gameState.setColonizationSettlementPopulation('venus', project.id, 100_000);
    fixture.detectChanges();
    const developmentAllocation = host.querySelector<HTMLInputElement>('.colonization-action-form input[type="range"]');
    if (!developmentAllocation) throw new Error('Expected selected-city allocation slider');
    developmentAllocation.value = '100000';
    developmentAllocation.dispatchEvent(new Event('input'));
    gameState.advanceYear();
    TestBed.flushEffects();
    fixture.detectChanges();
    expect(fixture.componentInstance.allocation()).toBe(100_000);
    findButton(host, 'Queue settlement investment').click();
    expect(gameState.colonization().venus.commitments[0]?.kind).toBe('development');
    expect(gameState.colonization().venus.commitments[0]?.settlersCommitted).toBe(100_000);
  });

  it('plans a projected region, confirms descent, and keeps the transformed city selected', () => {
    cloudSettlements.start({ name: 'Aphrodite', settlers: 100_000, investmentPresetId: 'standard' });
    const project = cloudSettlements.projects()[0];
    if (!project) throw new Error('Expected cloud-settlement project');
    project.requiredComponentIds.forEach((componentId) =>
      gameState.completeVenusCloudSettlementComponent(project.id, componentId, 2050));
    const colonization = gameState.colonization();
    const completedCity = colonization.venus.settlements[project.id];
    if (!completedCity) throw new Error('Expected completed city');
    gameState.setColonizationState({ ...colonization, venus: { ...colonization.venus,
      settlements: { ...colonization.venus.settlements, [project.id]: { ...completedCity,
        population: 100_000, growthAnchorPopulation: 100_000, developmentStage: 'established',
        completedDevelopmentInvestments: 1 } } } });
    gameState.unlockTech('venus_cloud_settlement_descent');
    gameState.setTerraformingPhase('venus', 'venus_phase_3_wild', 2050, 100);
    gameState.updatePlanetEnvironment('venus', { waterCoveragePercent: 8, solarDayEarthDays: 117 });
    uiState.selectSettlement('venus', project.id);

    const fixture = TestBed.createComponent(ColonizationPanelComponent);
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    host.querySelector<HTMLElement>('.colonization-settlement-detail__future summary')?.click();
    findButton(host, 'Ishtar Highlands').click();
    fixture.detectChanges();
    findButton(host, 'Water Delivery').click();
    fixture.detectChanges();
    expect(host.textContent).toContain('Projected result');
    expect(host.textContent).toContain('habitability 3/5');
    expect([...host.querySelectorAll<HTMLImageElement>('.venus-transition__paths img')]
      .every((image) => image.src.endsWith('.png') && image.alt.length > 0)).toBe(true);
    findButton(host, 'Save projection plan').click();
    fixture.detectChanges();
    expect(gameState.colonization().venus.settlements[project.id]?.plannedRegionId)
      .toBe('venus_ishtar_highlands');
    findButton(host, 'Confirm transition').click();
    fixture.detectChanges();
    const confirm = host.querySelector<HTMLButtonElement>('app-confirm-dialog button');
    if (!confirm) throw new Error('Expected irreversible confirmation');
    confirm.click();
    const completionYear = gameState.colonization().venus.settlements[project.id]
      ?.transitionState?.completionYear;
    if (completionYear === null || completionYear === undefined) {
      throw new Error('Expected transition completion year');
    }
    gameState.setColonizationState(advanceVenusTransitions(gameState.colonization(), completionYear));
    fixture.detectChanges();
    expect(gameState.colonization().venus.settlements[project.id]?.type).toBe('surface');
    expect(uiState.selectedSettlementId()).toBe(project.id);
    expect(host.textContent).toContain('one continuous settlement');
    expect(host.querySelector<HTMLImageElement>('.venus-transition__result img')?.alt)
      .toContain('Aphrodite');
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
    getTransportUnlockNodeIds: () => [],
    getColonizationRegion: (_planetId: string, id: string) =>
      venus.regions.find((region) => region.id === id),
    getColonizationProjection: (_planetId: string, regionId: string, phaseId: string) =>
      venus.regions.find((region) => region.id === regionId)?.projections
        .find((projection) => projection.phaseId === phaseId),
    getTerraformingPlanet: (id: 'mars' | 'venus') => terraforming.planets[id],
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
