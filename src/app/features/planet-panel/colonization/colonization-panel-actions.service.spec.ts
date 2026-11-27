import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';
import { configureColonizationTest, mountColonizationPanel, seedSettlement,
  setAvailableSettlers, tuning } from './colonization-panel.spec-helpers';

describe('shared colonization action orchestration', () => {
  it('uses the surface quote unchanged when committing Mars founding', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), actions = fixture.componentInstance.actions;
    const system = TestBed.inject(ColonizationService);
    const commit = vi.spyOn(system, 'startFounding');
    actions.settlementName.set('New Elysium');
    actions.setAllocation(20_000);
    actions.selectPreset('accelerated');
    const quote = actions.quote();
    expect(quote?.isValid).toBe(true);
    expect(quote?.regionalEvaluation?.mercuryCost).toEqual(quote?.mercuryCost);
    actions.commit();
    const state = TestBed.inject(GameStateService).colonization().mars;
    expect(commit).toHaveBeenCalledOnce();
    expect(state.commitments[0]).toMatchObject({ kind: 'founding', settlersCommitted: 20_000,
      mercuryCost: quote?.mercuryCost, completionYear: quote?.completionYear });
    expect(state.availableSettlers).toBe(380_000);
    actions.commit();
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it('includes all three Mercury components plus preset and existing queue ETA for Venus', () => {
    configureColonizationTest('venus');
    const fixture = mountColonizationPanel('venus'), actions = fixture.componentInstance.actions;
    const cloud = TestBed.inject(VenusCloudSettlementService), system = TestBed.inject(ColonizationService);
    cloud.start({ name: 'Prior city', settlers: 10_000, investmentPresetId: 'basic' });
    actions.settlementName.set('New cloud settlement');
    actions.setAllocation(20_000);
    actions.selectPreset('accelerated');
    const expected = cloud.evaluateStart({ name: 'New cloud settlement', settlers: 20_000,
      investmentPresetId: 'accelerated' });
    const quote = actions.quote();
    const start = vi.spyOn(cloud, 'start'), surface = vi.spyOn(system, 'startFounding');
    expect(quote).toMatchObject({ isValid: true, mercuryCost: expected.totalCost,
      completionYear: expected.estimatedCompletionYear, regionalEvaluation: null });
    expect(quote?.durationYears).toBe(15); // Prior Basic fabrication (10) + Accelerated (4) + transit (1).
    actions.commit();
    expect(start).toHaveBeenCalledOnce();
    expect(surface).not.toHaveBeenCalled();
    expect(TestBed.inject(GameStateService).mercuryBuildQueue()).toHaveLength(6);
    expect(TestBed.inject(GameStateService).mercuryBuildQueue().map((entry) => entry.totalYears))
      .toEqual([3, 3, 4, 1, 1, 2]);
    expect(cloud.projects()[1]).toMatchObject({ name: 'New cloud settlement',
      investedMercuryResources: quote?.mercuryCost, settlersCommitted: 20_000 });
    expect(actions.settlementName()).toBe('New cloud settlement');
  });

  for (const planetId of ['mars', 'venus'] as const) {
    it(`dispatches ${planetId} management through the same development API, including zero settlers`, () => {
      configureColonizationTest(planetId);
      const city = seedSettlement(planetId);
      TestBed.inject(ColonizationUiStateService).selectSettlement(planetId, city.id);
      setAvailableSettlers(planetId, 0);
      const fixture = mountColonizationPanel(planetId), actions = fixture.componentInstance.actions;
      actions.selectPreset('accelerated');
      expect(actions.allocation()).toBe(0);
      expect(actions.quote()?.isValid).toBe(true);
      const quote = actions.quote();
      const start = vi.spyOn(TestBed.inject(ColonizationService), 'startDevelopment');
      actions.commit();
      expect(start).toHaveBeenCalledWith(expect.objectContaining({ planetId, settlementId: city.id,
        settlers: 0, investmentPresetId: 'accelerated', targetStage: 'established' }));
      expect(TestBed.inject(GameStateService).colonization()[planetId].commitments[0])
        .toMatchObject({ mercuryCost: quote?.mercuryCost, completionYear: quote?.completionYear });
    });

    it(`bounds scarce ${planetId} founding and blocks stale invalid naming`, () => {
      configureColonizationTest(planetId);
      if (planetId === 'mars') TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
      setAvailableSettlers(planetId, 0);
      const fixture = mountColonizationPanel(planetId), actions = fixture.componentInstance.actions;
      expect(actions.minimumAllocation()).toBe(0);
      expect(actions.maximumAllocation()).toBe(0);
      expect(actions.quote()?.isValid).toBe(false);
      setAvailableSettlers(planetId, tuning.minimumFoundingSettlers - 1);
      actions.setAllocation(100_000);
      expect(actions.allocation()).toBe(tuning.minimumFoundingSettlers - 1);
      expect(actions.quote()?.isValid).toBe(false);
      setAvailableSettlers(planetId, 100_000);
      actions.setAllocation(20_000);
      actions.settlementName.set('Valid draft');
      expect(actions.quote()?.isValid).toBe(true);
      actions.settlementName.set(' ');
      actions.commit();
      expect(TestBed.inject(GameStateService).colonization()[planetId].commitments).toHaveLength(0);
      expect(TestBed.inject(GameStateService).mercuryBuildQueue()).toHaveLength(0);
    });

    it(`caps stale ${planetId} allocations without discarding the rest of the draft`, () => {
      configureColonizationTest(planetId);
      if (planetId === 'mars') TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
      const fixture = mountColonizationPanel(planetId), actions = fixture.componentInstance.actions;
      actions.settlementName.set('Keep this name');
      actions.selectPreset('accelerated');
      actions.setAllocation(50_000);
      setAvailableSettlers(planetId, 30_000);
      fixture.detectChanges();
      expect(actions.allocation()).toBe(30_000);
      expect(actions.settlementName()).toBe('Keep this name');
      expect(actions.presetId()).toBe('accelerated');
      setAvailableSettlers(planetId, 15_000);
      actions.commit(); // No change detection between resource loss and commit.
      const state = TestBed.inject(GameStateService).colonization()[planetId];
      const committed = planetId === 'mars' ? state.commitments[0]?.settlersCommitted
        : Object.values(state.cloudSettlementProjects)[0]?.settlersCommitted;
      expect(committed).toBe(15_000);
      expect(state.availableSettlers).toBe(0);
    });
  }
});