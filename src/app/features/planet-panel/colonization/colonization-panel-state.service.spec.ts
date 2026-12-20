import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { DataService } from '@app/core/services/data.service';
import { getCloudNaturalGrowthIncrement, getNaturalGrowthIncrement }
  from '@app/core/systems/colonization/colonization-natural-growth';
import { configureColonizationTest, mountColonizationPanel, seedOrdinarySettlement,
  seedSettlement } from './colonization-panel.spec-helpers';
import { getNextSettlementTier, getSettlementTierThreshold } from '@app/core/systems/colonization/colonization-tier';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';

describe('shared colonization selection read model', () => {
  it('updates the live economy and civilization checklist without awarding an achievement', () => {
    configureColonizationTest('mars');
    const city = seedOrdinarySettlement('mars', { population: 10_000 });
    const game = TestBed.inject(GameStateService);
    const fixture = mountColonizationPanel('mars');
    const live = fixture.componentInstance.liveEconomy;
    expect(live.economy()?.settlements[0].settlement.population).toBe(10_000);
    expect(fixture.nativeElement.textContent).toContain('Current population: 10,000');
    expect(fixture.nativeElement.textContent).toContain('Current forecast');
    const outlook = (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLDetailsElement>('app-colonization-civilization-checklist')?.closest('details');
    expect(outlook?.open).toBe(true);
    if (!outlook) throw new Error('Expected live outlook disclosure');
    outlook.open = false;

    game.setColonizationSettlementPopulation('mars', city.id, 50_000);
    fixture.detectChanges();
    expect(live.milestone()?.economy.settlements[0].settlement.population).toBe(50_000);
    expect(fixture.nativeElement.textContent).toContain('Current population: 50,000');
    expect(outlook.open).toBe(false);
    expect(game.colonization().mars.milestoneHistory.civilizationAchievement).toBeNull();
  });

  it('resolves both region and settlement ID, keeping actual region separate from a destination', () => {
    configureColonizationTest('venus');
    const cloud = seedSettlement('venus', { id: 'cloud' });
    const surface = seedOrdinarySettlement('venus', { id: 'surface', name: 'Surface city',
      regionId: 'venus_aphrodite_basin' });
    const gameState = TestBed.inject(GameStateService), current = gameState.colonization();
    gameState.setColonizationState({ ...current, venus: { ...current.venus,
      venusTransitions: { ...current.venus.venusTransitions, [cloud.id]: {
        capabilityId: 'venus_cloud_to_surface', path: 'terrestrial', status: 'planned',
        destinationRegionId: 'venus_ishtar_highlands', destinationEnvironment: 'surface',
        committedYear: null, completionYear: null,
        completedYear: null, cost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      } } } });
    const ui = TestBed.inject(ColonizationUiStateService);
    ui.selectSettlement('venus', cloud.id);
    const fixture = mountColonizationPanel('venus'), state = fixture.componentInstance.state;
    expect(state.settlement()?.id).toBe(cloud.id);
    expect(state.selectedRegion()).toBeNull();
    expect(state.projectionRegion()?.id).toBe('venus_ishtar_highlands');
    ui.selectPlannedRegion('venus', surface.regionId);
    expect(state.settlement()?.id).toBe(cloud.id);
    expect(state.projectionRegion()?.id).toBe(surface.regionId);
    ui.selectRegion('venus', surface.regionId);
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
    const city = seedOrdinarySettlement('venus', { regionId: 'venus_ishtar_highlands',
      population: 520_000 });
    TestBed.inject(ColonizationUiStateService).selectSettlement('venus', city.id);
    const fixture = mountColonizationPanel('venus');
    const state = fixture.componentInstance.state, data = TestBed.inject(DataService);
    const projection = state.currentProjection();
    if (projection?.status !== 'available') throw new Error('Expected current Venus projection');
    const regionSize = data.getColonizationMockRegionSize(city.planetId, city.regionId);
    if (!regionSize) throw new Error('Expected prepared Venus region size');
    const growth = getNaturalGrowthIncrement({ kind: 'ordinary', planetId: city.planetId,
      regionId: city.regionId, regionSize, population: city.population,
      habitabilityStars: projection.projection.habitabilityStars, primaryFocus: city.primaryFocus,
      populationTuning: data.getColonizationPopulationTuning(),
      growthTuning: data.getColonizationNaturalGrowthTuning() });
    if (growth.status !== 'proposed') throw new Error('Expected v6 natural-growth proposal');
    expect(state.annualGrowthPercent()).toBe(growth.annualGrowthRate * 100);
  });

  it('uses shared ordinary and approved cloud tiers with the matching growth curves', () => {
    configureColonizationTest('mars');
    const ordinary = seedOrdinarySettlement('mars', { population: 0 });
    const ui = TestBed.inject(ColonizationUiStateService);
    const gameState = TestBed.inject(GameStateService);
    ui.selectSettlement('mars', ordinary.id);
    const ordinaryFixture = mountColonizationPanel('mars');
    const ordinaryState = ordinaryFixture.componentInstance.state;
    const tierResult = ordinaryState.settlementTierResult();
    expect(tierResult?.status).toBe('ready');
    expect(ordinaryState.detailRead()).toMatchObject({
      kind: 'live-settlement', settlement: { id: ordinary.id, primaryFocus: ordinary.primaryFocus },
    });
    const snapshot = gameState.serialise();
    gameState.hydrate(snapshot);
    ui.selectSettlement('mars', ordinary.id);
    ordinaryFixture.detectChanges();
    expect(ordinaryState.settlementTierResult()).toEqual(tierResult);
    if (tierResult?.status !== 'ready' || !('capacityFactors' in tierResult)) {
      throw new Error('Expected prepared ordinary tier');
    }
    const nextTier = getNextSettlementTier(tierResult.tier);
    expect(nextTier).not.toBeNull();
    if (!nextTier) throw new Error('Expected a next ordinary tier');
    const minimumPopulation = getSettlementTierThreshold(tierResult.capacityFactors,
      preparedColonizationContracts.population, nextTier);
    expect(ordinaryState.nextTier()).toEqual({ id: nextTier, minimumPopulation });
    expect(ordinaryFixture.componentInstance.actions.canShowForm()).toBe(true);

    configureColonizationTest('venus');
    const cloud = seedSettlement('venus');
    TestBed.inject(ColonizationUiStateService).selectSettlement('venus', cloud.id);
    const cloudFixture = mountColonizationPanel('venus');
    const cloudConfig = cloudFixture.componentInstance.state.definition().cloudSettlements?.population;
    if (!cloudConfig) throw new Error('Expected authored cloud population rules');
    const cloudGrowth = getCloudNaturalGrowthIncrement({ kind: 'cloud', population: cloud.population,
      incomingResidents: 0, hardCapacity: cloudConfig.hardCapacity,
      growthTuning: preparedColonizationContracts.naturalGrowth });
    if (cloudGrowth.status !== 'proposed') throw new Error('Expected cloud growth proposal');
    expect(cloudFixture.componentInstance.state.currentTier()).toBe('pioneer');
    expect(cloudFixture.componentInstance.state.nextTier()).toBeNull();
    expect(cloudFixture.componentInstance.state.annualGrowthPercent()).toBe(cloudGrowth.annualGrowthRate * 100);
    expect(cloudFixture.componentInstance.actions.canShowForm()).toBe(false);
  });
});