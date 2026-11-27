import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { configureColonizationTest, mountColonizationPanel, seedSettlement } from './colonization-panel.spec-helpers';

describe('shared colonization selection read model', () => {
  it('resolves both region and settlement ID, keeping actual region separate from a destination', () => {
    configureColonizationTest('venus');
    const cloud = seedSettlement('venus', { id: 'cloud', plannedRegionId: 'venus_ishtar_highlands' });
    const surface = seedSettlement('venus', { id: 'surface', name: 'Surface city', type: 'surface',
      regionId: 'venus_aphrodite_basin', plannedRegionId: null });
    const ui = TestBed.inject(ColonizationUiStateService);
    ui.selectSettlement('venus', cloud.id);
    const fixture = mountColonizationPanel('venus'), state = fixture.componentInstance.state;
    expect(state.settlement()?.id).toBe(cloud.id);
    expect(state.selectedRegion()).toBeNull();
    expect(state.projectionRegion()?.id).toBe('venus_ishtar_highlands');
    ui.selectPlannedRegion('venus', surface.regionId ?? '');
    expect(state.settlement()?.id).toBe(cloud.id);
    expect(state.projectionRegion()?.id).toBe(surface.regionId);
    ui.selectRegion('venus', surface.regionId ?? '');
    expect(state.settlement()?.id).toBe(surface.id);
    state.selectSettlement(cloud.id);
    expect(state.settlement()?.id).toBe(cloud.id);
    state.selectSettlement(surface.id);
    expect(state.selectedRegion()?.id).toBe(surface.regionId);
    ui.selectPlannedRegion('venus', 'venus_ishtar_highlands');
    expect(state.selectedRegion()?.id).toBe(surface.regionId);
    expect(state.projectionRegion()?.id).toBe(surface.regionId);
  });

  it('retains drafts during growth, project completion, destination and projection browsing', () => {
    configureColonizationTest('venus');
    const city = seedSettlement('venus');
    const ui = TestBed.inject(ColonizationUiStateService);
    ui.selectSettlement('venus', city.id);
    const fixture = mountColonizationPanel('venus'), actions = fixture.componentInstance.actions;
    actions.setAllocation(30_000);
    actions.selectPreset('accelerated');
    actions.settlementName.set('Retained draft');
    const gameState = TestBed.inject(GameStateService);
    gameState.setColonizationSettlementPopulation('venus', city.id, city.population + 10_000);
    gameState.advanceYear();
    ui.selectPlannedRegion('venus', 'venus_ishtar_highlands');
    ui.selectProjectionPhase('venus_phase_4_water');
    fixture.detectChanges();
    expect(actions.allocation()).toBe(30_000);
    expect(actions.presetId()).toBe('accelerated');
    expect(actions.settlementName()).toBe('Retained draft');
    const initial = gameState.colonization();
    gameState.setColonizationState({ ...initial, venus: { ...initial.venus, settlements: {} } });
    fixture.detectChanges();
    expect(ui.selectedSettlementId()).toBeNull();
    expect(fixture.componentInstance.state.settlement()).toBeNull();
  });

  it('synchronizes the Venus path and resets stale projections without resetting drafts', () => {
    configureColonizationTest('venus');
    const fixture = mountColonizationPanel('venus'), actions = fixture.componentInstance.actions;
    const ui = TestBed.inject(ColonizationUiStateService), gameState = TestBed.inject(GameStateService);
    actions.settlementName.set('Keep this city');
    actions.selectPreset('basic');
    ui.selectProjectionPhase('venus_phase_3_wild');
    const tf = gameState.terraforming()['venus'];
    gameState.initPlanetTerraforming('venus', { ...tf, venusOpeningDecision: 'europa_impact' });
    fixture.detectChanges();
    expect(ui.projectionPathVariant()).toBe('europa_impact');
    expect(ui.selectedProjectionPhaseId()).toBeNull();
    expect(actions.settlementName()).toBe('Keep this city');
    expect(actions.presetId()).toBe('basic');
  });

  it('quotes positive current growth after a cloud settlement changes form without replaying its old anchor', () => {
    configureColonizationTest('venus');
    const city = seedSettlement('venus', { type: 'surface', regionId: 'venus_ishtar_highlands',
      population: 520_000, growthAnchorPopulation: 450_000, growthAnchorYear: 2033,
      developmentStage: 'developed', completedDevelopmentInvestments: 2 });
    TestBed.inject(ColonizationUiStateService).selectSettlement('venus', city.id);
    const fixture = mountColonizationPanel('venus');
    expect(fixture.componentInstance.state.annualGrowthPercent()).toBeGreaterThan(0);
    expect(fixture.componentInstance.state.annualGrowthPercent()).toBeLessThan(5);
  });
});