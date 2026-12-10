import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import terraformingJson from '../../../../../public/data/terraforming.json';
import type { ColonizationPlanetDefinition, ColonizationSharedData, ColonizationState, PlanetData, TerraformingData } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { makeTerraformingState } from '@app/core/systems/terraforming.service.spec-helpers';
import { advancePlanetColonization } from '@app/core/systems/colonization/colonization-simulation';
import { ColonizationMarkerLayerComponent } from '@app/features/orrery/colonization-marker-layer.component';
import type { ColonizationMarkerView } from '@app/features/orrery/orrery-colonization-marker.model';
import { ColonizationPanelComponent } from './colonization-panel.component';
const mars = marsJson as unknown as ColonizationPlanetDefinition;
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
        getColonizationProjection: (id: 'mars' | 'venus', regionId: string, phaseId: string) =>
          (id === 'mars' ? definitions[0] : definitions[1]).regions.find((region) =>
            region.id === regionId)?.projections.find((projection) => projection.phaseId === phaseId),
        getColonizationShared: () => tuning,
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
      unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'], availableSettlers: 420_000 } });
    gameState.updateMercuryResources({ commonOre: 5000, rareMetals: 5000, polarVolatiles: 5000 });
    uiState.activate('mars');
  });

  it('unlocks Mars with starting settlers before surface conditions stabilize in debug mode', () => {
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, mars: { ...state.mars, isUnlocked: false,
      unlockedByPolicyId: null, unlockedSettlementTypes: [], availableSettlers: 0 } });
    gameState.advanceYear();
    TestBed.flushEffects();
    expect(gameState.colonization().mars.isUnlocked).toBe(true);
    expect(gameState.colonization().mars.availableSettlers).toBe(mars.startingSettlers);
    expect(gameState.colonization().mars.unlockedSettlementTypes).toEqual(['surface']);
  });

  it('changes paired values and resets projection on region and planet changes', () => {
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
        projectionOverlay: null } satisfies ColonizationMarkerView)));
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

  it('selects a marker, changes allocation/preset, founds, reselects, and consolidates', () => {
    selectMarker('candidate');
    expect(uiState.selectedRegionId()).toBe('mars_elysium');
    const fixture = TestBed.createComponent(ColonizationPanelComponent);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const name = host.querySelector<HTMLInputElement>('#surface-settlement-name');
    expect(name?.value).toBe('Elysium');
    if (name) {
      name.value = 'New Elysium';
      name.dispatchEvent(new Event('input'));
    }
    const allocation = host.querySelector('input[type="range"]') as HTMLInputElement;
    allocation.value = '20000';
    allocation.dispatchEvent(new Event('input'));
    const presetButtons = host.querySelectorAll<HTMLButtonElement>('.colonization-panel__presets button');
    presetButtons[2]?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.presetId()).toBe('accelerated');
    expect(fixture.componentInstance.allocation()).toBe(20_000);
    gameState.advanceYear();
    TestBed.flushEffects();
    fixture.detectChanges();
    expect(fixture.componentInstance.presetId()).toBe('accelerated');
    expect(fixture.componentInstance.allocation()).toBe(20_000);
    expect(fixture.componentInstance.settlementName()).toBe('New Elysium');
    const foundingPreview = fixture.componentInstance.actionEvaluation();
    expect(host.textContent).toContain('Local Industry');
    expect(host.textContent).toContain('Resulting population:');
    actionButton(host).click(); fixture.detectChanges();
    host.querySelector<HTMLButtonElement>('.confirm-dialog__button--confirm')?.click();
    fixture.detectChanges();
    const founding = gameState.colonization().mars.commitments[0];
    expect(founding?.kind).toBe('founding');
    expect(founding?.kind === 'founding' ? founding.settlementName : '').toBe('New Elysium');
    expect(founding?.mercuryCost).toEqual(foundingPreview?.mercuryCost);
    expect(founding?.settlersCommitted).toBe(20_000);
    expect(gameState.colonization().mars.availableSettlers).toBe(400_000);
    expect(gameState.mercuryResources()).toEqual({
      commonOre: 5000 - (foundingPreview?.mercuryCost.commonOre ?? 0),
      rareMetals: 5000 - (foundingPreview?.mercuryCost.rareMetals ?? 0),
      polarVolatiles: 5000 - (foundingPreview?.mercuryCost.polarVolatiles ?? 0),
    });
    if (!founding) return;
    completeMarsCommitments(founding.completionYear);
    uiState.clearSelection();
    selectMarker('settlement');
    fixture.detectChanges();
    expect(host.textContent).toContain('Natural growth active');
    expect(host.textContent).toContain('First Settlement');
    expect(host.textContent).toContain('Planetary Capital');
    expect(host.textContent).toContain('New Elysium founded');
    expect(host.querySelector('[data-template-id="mars_settlement_founded"]')).not.toBeNull();
    expect(fixture.componentInstance.allocation()).toBe(80_000);
    const settlementButton = [...host.querySelectorAll<HTMLButtonElement>('.colonization-panel__settlements button')].find((button) => button.textContent?.includes('New Elysium'));
    expect(settlementButton).toBeDefined();
    settlementButton?.click();
    fixture.detectChanges();
    expect(uiState.selectedRegionId()).toBe('mars_elysium');

    actionButton(host).click();
    fixture.detectChanges();
    const development = gameState.colonization().mars.commitments[0];
    expect(development?.kind).toBe('development');
    expect(gameState.colonization().mars.availableSettlers).toBe(320_000);
    if (!development) return;
    completeMarsCommitments(development.completionYear);
    fixture.detectChanges();
    expect(gameState.colonization().mars.settlements['mars_elysium_settlement'].developmentStage).toBe('established');
    expect(host.textContent).toContain('Regional contribution');
    expect(host.textContent).toContain('Potential unlocked');
    expect(host.textContent).toContain('35%');
    const saved = gameState.serialise();
    gameState.reset();
    gameState.hydrate(saved);
    expect(gameState.serialise().colonization).toEqual(saved.colonization);
  });

  function selectMarker(kind: ColonizationMarkerView['kind']): void {
    const markerFixture = TestBed.createComponent(ColonizationMarkerLayerComponent);
    markerFixture.componentRef.setInput('markers', [{ regionId: 'mars_elysium', label: 'Elysium', ariaLabel: `Elysium, ${kind}`, kind, xPercent: 50, yPercent: 50, selected: false, projectionOverlay: null } satisfies ColonizationMarkerView]);
    markerFixture.detectChanges();
    (markerFixture.nativeElement as HTMLElement).querySelector('button')?.click();
  }

  function completeMarsCommitments(year: number): void {
    const state = gameState.colonization();
    const marsState = advancePlanetColonization(state.mars, year, mars, tuning, 'mars_phase_1_warming').state;
    const next: ColonizationState = { ...state, mars: marsState };
    gameState.setColonizationState(next);
  }
});

function actionButton(host: HTMLElement): HTMLButtonElement {
  const button = host.querySelector<HTMLButtonElement>('.colonization-panel__action');
  if (!button) throw new Error('Expected colonization action button');
  return button;
}
