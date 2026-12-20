import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import focusesJson from '../../../../../public/data/colonization/settlement-focuses.json';
import { marsColonization as marsJson, venusColonization as venusJson,
  preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import terraformingJson from '../../../../../public/data/terraforming.json';
import type { ColonizationPlanetDefinition, ColonizationSharedData, PlanetData, TerraformingData } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { makeTerraformingState } from '@app/core/systems/terraforming.service.spec-helpers';
import { populationRegionSize } from '@app/core/systems/colonization/colonization-population-test-fixtures';
import { ColonizationMarkerLayerComponent } from '@app/features/orrery/colonization-marker-layer.component';
import type { ColonizationMarkerView } from '@app/features/orrery/orrery-colonization-marker.model';
import { ColonizationPanelComponent } from './colonization-panel.component';
import { getPocGeography } from './colonization-panel.spec-helpers';
const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const tuning = sharedJson as unknown as ColonizationSharedData;
describe('Mars colonization interaction flow', () => {
  let gameState: GameStateService;
  let uiState: ColonizationUiStateService;
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService, ColonizationService,
      ColonizationUiStateService, { provide: DataService, useValue: {
        getAllPlanets: () => planetsJson as unknown as PlanetData[],
        getAllColonizationPlanets: () => definitions,
        getColonizationPlanet: (id: 'mars' | 'venus') => id === 'mars' ? definitions[0] : definitions[1],
        getColonizationRegion: (id: 'mars' | 'venus', regionId: string) =>
          (id === 'mars' ? definitions[0] : definitions[1]).regions.find((region) => region.id === regionId),
        getColonizationPocGeography: getPocGeography,
        getColonizationProjection: (id: 'mars' | 'venus', regionId: string, phaseId: string) =>
          (id === 'mars' ? definitions[0] : definitions[1]).regions.find((region) =>
            region.id === regionId)?.projections.find((projection) => projection.phaseId === phaseId),
        getColonizationShared: () => tuning,
        getColonizationContractDefinitions: () => preparedColonizationContracts,
        getColonizationPopulationTuning: () => preparedColonizationContracts.population,
        getColonizationEconomyTuning: () => preparedColonizationContracts.economy,
        getColonizationMockRegionSize: (id: 'mars' | 'venus', regionId: string) =>
          populationRegionSize(1, id, regionId),
        getColonizationSettlementFocuses: () => focusesJson,
        getTransportUnlockNodeIds: () => [],
        getTerraformingPlanet: (id: 'mars' | 'venus') =>
          (terraformingJson as unknown as TerraformingData).planets[id],
      } }] });
    gameState = TestBed.inject(GameStateService);
    uiState = TestBed.inject(ColonizationUiStateService);
    TestBed.inject(ColonizationService);
    gameState.reset();
    gameState.initPlanetTerraforming('mars', makeTerraformingState());
    const initial = gameState.colonization();
    gameState.setColonizationState({ ...initial, mars: { ...initial.mars, isUnlocked: true,
      unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'] } });
    gameState.updateMercuryResources({ commonOre: 5000, rareMetals: 5000, polarVolatiles: 5000 });
    uiState.activate('mars');
  });

  it('unlocks Mars with starting settlers before surface conditions stabilize in debug mode', () => {
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, mars: { ...state.mars, isUnlocked: false,
      unlockedByPolicyId: null, unlockedSettlementTypes: [] } });
    gameState.advanceYear();
    TestBed.flushEffects();
    expect(gameState.colonization().mars.isUnlocked).toBe(true);
    expect(gameState.colonization().earthSettlerPool.availableSettlers).toBe(tuning.settlerPool.startingGrant);
    expect(gameState.colonization().mars.unlockedSettlementTypes).toEqual(['surface']);
  });

  it('changes paired values and resets projection on region and planet changes', () => {
    gameState.updatePlanetEnvironment('mars', { waterCoveragePercent: 50 });
    uiState.selectRegion('mars', 'mars_arcadia');
    const fixture = TestBed.createComponent(ColonizationPanelComponent);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const phaseButton = [...host.querySelectorAll<HTMLButtonElement>('.projection-selector button')].find((button) => button.textContent?.includes('Water Delivery'));
    phaseButton?.click();
    fixture.detectChanges();
    expect(uiState.selectedProjectionPhaseId()).toBe('mars_phase_4_water');
    expect(host.textContent).toContain('Projection · Water Delivery');
    expect(host.textContent).toContain('Projected surface');
    expect(host.textContent).toContain('Coastal');
    uiState.selectRegion('mars', 'mars_elysium');
    expect(uiState.selectedProjectionPhaseId()).toBeNull();
    uiState.selectProjectionPhase('mars_phase_bio');
    uiState.activate('venus');
    expect(uiState.selectedProjectionPhaseId()).toBeNull();
  });

  it('offers at least four keyboard-focusable candidates in stable authored order', () => {
    const markerFixture = TestBed.createComponent(ColonizationMarkerLayerComponent);
    markerFixture.componentRef.setInput('markers', definitions[0].regions.slice(0, 4)
      .map((region, index) => ({ regionId: region.id, label: region.displayName,
        ariaLabel: `${region.displayName}, candidate region. Select region.`, kind: 'candidate',
        xPercent: 20 + index * 15, yPercent: 50, selected: false,
        populationScale: 1, roleIcons: [], stage: null, projectionOverlay: null } satisfies ColonizationMarkerView)));
    markerFixture.detectChanges();
    const buttons = (markerFixture.nativeElement as HTMLElement)
      .querySelectorAll<HTMLButtonElement>('button');
    expect(buttons).toHaveLength(4);
    expect([...buttons].every((button) => button.getAttribute('aria-label')?.includes('candidate'))).toBe(true);
    buttons[3]?.focus();
    buttons[3]?.click();
    expect(document.activeElement).toBe(buttons[3]);
    expect(uiState.selectedRegionId()).toBe(definitions[0].regions[3]?.id);
  });

  it('offers funded target transport instead of direct founding or development actions', () => {
    selectMarker('candidate');
    expect(uiState.selectedRegionId()).toBe('mars_elysium');
    const fixture = TestBed.createComponent(ColonizationPanelComponent);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('app-settler-transport')).not.toBeNull();
    expect(host.querySelector('app-colonization-action-form')).toBeNull();
    expect(host.querySelector('.colonization-panel__action')).toBeNull();
    expect(host.textContent).toContain('Our explicit allocation');
    expect(gameState.colonization().mars.commitments).toEqual([]);
    expect(gameState.colonization().earthSettlerPool.allocations).toEqual([]);
  });

  function selectMarker(kind: ColonizationMarkerView['kind']): void {
    const markerFixture = TestBed.createComponent(ColonizationMarkerLayerComponent);
    markerFixture.componentRef.setInput('markers', [{ regionId: 'mars_elysium', label: 'Elysium', ariaLabel: `Elysium, ${kind}`, kind, xPercent: 50, yPercent: 50, selected: false, populationScale: 1, roleIcons: [], stage: null, projectionOverlay: null } satisfies ColonizationMarkerView]);
    markerFixture.detectChanges();
    (markerFixture.nativeElement as HTMLElement).querySelector('button')?.click();
  }

});
