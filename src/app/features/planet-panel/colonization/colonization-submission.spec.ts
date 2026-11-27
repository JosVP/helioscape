import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';
import { configureColonizationTest, mountColonizationPanel,
  setAvailableSettlers } from './colonization-panel.spec-helpers';

describe('shared cloud-settlement draft submission', () => {
  it('consumes one draft synchronously, survives rendering and ticks, and only New settlement reopens it', () => {
    configureColonizationTest('venus');
    const fixture = mountColonizationPanel('venus'), actions = fixture.componentInstance.actions;
    const gameState = TestBed.inject(GameStateService), cloud = TestBed.inject(VenusCloudSettlementService);
    const start = vi.spyOn(cloud, 'start');
    actions.settlementName.set('Our first city');
    actions.setAllocation(20_000);
    actions.selectPreset('accelerated');
    const before = gameState.mercuryResources(), quote = actions.quote();
    if (!quote?.isValid) throw new Error('Expected valid first quote');
    actions.commit();
    const resources = gameState.mercuryResources(), settlers = gameState.colonization().venus.availableSettlers;
    const queue = gameState.mercuryBuildQueue(), project = cloud.projects()[0];
    if (!project) throw new Error('Expected first project');
    expect(settlers).toBe(380_000);
    for (const resource of ['commonOre', 'rareMetals', 'polarVolatiles'] as const) {
      expect(resources[resource]).toBe(before[resource] - quote.mercuryCost[resource]);
    }
    const status = actions.actionStatus();
    expect(status).toContain('We queue three cloud-settlement components');
    expect(actions.isSubmitted()).toBe(true);
    expect(actions.quote()?.isValid).toBe(false);
    actions.commit(); // Repeat before Angular can flush any effects.
    expect(start).toHaveBeenCalledOnce();
    expect(cloud.projects()).toHaveLength(1);
    expect(gameState.mercuryBuildQueue()).toEqual(queue);
    expect(gameState.mercuryResources()).toEqual(resources);
    expect(gameState.colonization().venus.availableSettlers).toBe(settlers);
    fixture.detectChanges();
    actions.commit(); // Repeat after rendering and effects.
    expect(start).toHaveBeenCalledOnce();
    expect(cloud.projects()).toHaveLength(1);
    expect(gameState.mercuryBuildQueue()).toEqual(queue);
    expect(gameState.mercuryResources()).toEqual(resources);
    expect(gameState.colonization().venus.availableSettlers).toBe(settlers);
    // Neither edits, year/growth nor component completion rearm a consumed draft.
    actions.settlementName.set('An edited name');
    actions.setAllocation(30_000);
    actions.selectPreset('basic');
    gameState.advanceYear();
    gameState.completeVenusCloudSettlementComponent(project.id, project.requiredComponentIds[0] ?? '', 2034);
    fixture.detectChanges();
    actions.commit();
    expect(actions.actionStatus()).toBe(status);
    expect(actions.quote()?.isValid).toBe(false);
    expect(actions.quote()?.reasonLabel).toContain('New settlement');
    expect(actions.investmentViews().every((view) => view.quote?.isValid === false)).toBe(true);
    expect(start).toHaveBeenCalledOnce();
    expect(cloud.projects()).toHaveLength(1);
    expect(gameState.mercuryBuildQueue()).toEqual(queue);
    expect(gameState.mercuryResources()).toEqual(resources);
    expect(gameState.colonization().venus.availableSettlers).toBe(settlers);

    const host = fixture.nativeElement as HTMLElement;
    const newCity = host.querySelector<HTMLButtonElement>('.colonization-panel__new');
    expect(newCity?.textContent).toContain('New settlement');
    expect(host.querySelector('.colonization-panel__project')?.textContent).toContain('Our first city');
    expect(host.querySelector('app-colonization-action-form')?.textContent).toContain('New settlement');
    expect(host.querySelector<HTMLButtonElement>('.colonization-action-form__action')?.disabled).toBe(true);
    expect(host.querySelector('.colonization-action-form__name')).toBeNull();
    newCity?.click();
    fixture.detectChanges();
    expect(actions.isSubmitted()).toBe(false);
    expect(actions.actionStatus()).not.toBe(status);
    expect(actions.quote()?.isValid).toBe(true);
    expect(host.querySelector('.colonization-action-form__name')).not.toBeNull();
    expect(host.querySelector<HTMLButtonElement>('.colonization-action-form__action')?.disabled).toBe(false);
    const nextQuote = actions.quote();
    if (!nextQuote) throw new Error('Expected next quote');
    actions.commit();
    fixture.detectChanges();
    expect(start).toHaveBeenCalledTimes(2);
    expect(cloud.projects()).toHaveLength(2);
    expect(cloud.projects()[0]?.id).toBe(project.id);
    expect(gameState.mercuryBuildQueue()).toHaveLength(6);
    expect(gameState.colonization().venus.availableSettlers).toBe(settlers - nextQuote.resultPopulation);
    for (const resource of ['commonOre', 'rareMetals', 'polarVolatiles'] as const) {
      expect(gameState.mercuryResources()[resource]).toBe(resources[resource] - nextQuote.mercuryCost[resource]);
    }
  });

  it('keeps a failed draft editable and consumed success stable through complete project arrival', () => {
    configureColonizationTest('venus');
    const fixture = mountColonizationPanel('venus'), actions = fixture.componentInstance.actions;
    const gameState = TestBed.inject(GameStateService), cloud = TestBed.inject(VenusCloudSettlementService);
    setAvailableSettlers('venus', 0);
    actions.commit();
    expect(actions.isSubmitted()).toBe(false);
    expect(actions.actionStatus()).toBe(actions.quote()?.reasonLabel);
    expect(cloud.projects()).toHaveLength(0);
    setAvailableSettlers('venus', 400_000);
    fixture.detectChanges();
    expect(actions.quote()?.isValid).toBe(true);
    actions.commit();
    const project = cloud.projects()[0], status = actions.actionStatus();
    if (!project) throw new Error('Expected successful retry');
    project.requiredComponentIds.forEach((id) => gameState.completeVenusCloudSettlementComponent(project.id, id, 2050));
    fixture.detectChanges();
    gameState.setColonizationSettlementPopulation('venus', project.id, 100_000);
    gameState.advanceYear();
    fixture.detectChanges();
    actions.commit();
    expect(cloud.projects()).toHaveLength(0);
    expect(cloud.allSettlements()).toHaveLength(1);
    expect(actions.isSubmitted()).toBe(true);
    expect(actions.quote()?.isValid).toBe(false);
    expect(actions.actionStatus()).toBe(status);
    expect((fixture.nativeElement as HTMLElement).querySelector('.colonization-panel__settlements')?.textContent)
      .toContain(project.name);
  });
});