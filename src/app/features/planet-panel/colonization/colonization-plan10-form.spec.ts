import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { configureColonizationTest, mountColonizationPanel, setAvailableSettlers } from './colonization-panel.spec-helpers';
import { preparation, preparedRegion } from './colonization-preparation.spec-helpers';

describe('Plan10 honest focus drafts and single-form confirmation', () => {
  it('keeps one form and exact draft on Back without reserving/spending anything', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), actions = fixture.componentInstance.actions;
    const gameState = TestBed.inject(GameStateService), host = fixture.nativeElement as HTMLElement;
    actions.settlementName.set('Our retained name');
    actions.setAllocation(30_000);
    actions.selectPreset('accelerated');
    const before = gameState.mercuryResources(), settlers = gameState.colonization().mars.availableSettlers;
    const form = host.querySelector('app-colonization-action-form');
    host.querySelector<HTMLButtonElement>('.colonization-action-form__action')?.click();
    fixture.detectChanges();
    expect(host.querySelectorAll('app-colonization-action-form')).toHaveLength(1);
    expect(host.querySelector('app-confirm-dialog')?.textContent).toContain('Our retained name');
    expect(gameState.mercuryResources()).toEqual(before);
    expect(gameState.colonization().mars.availableSettlers).toBe(settlers);
    host.querySelector<HTMLButtonElement>('.confirm-dialog__button--cancel')?.click();
    fixture.detectChanges();
    expect(host.querySelector('app-confirm-dialog')).toBeNull();
    expect(host.querySelector('app-colonization-action-form')).toBe(form);
    expect(actions.settlementName()).toBe('Our retained name');
    expect(actions.allocation()).toBe(30_000);
    expect(actions.presetId()).toBe('accelerated');
  });
  it('confirms through the existing authoritative prototype action once', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), actions = fixture.componentInstance.actions;
    actions.requestConfirmation();
    actions.confirmFounding();
    actions.confirmFounding();
    expect(TestBed.inject(GameStateService).colonization().mars.commitments).toHaveLength(1);
    expect(actions.isSubmitted()).toBe(true);
  });
  it('rejects a changed allocation/quote between opening and confirming with no spend', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), actions = fixture.componentInstance.actions;
    const gameState = TestBed.inject(GameStateService), before = gameState.mercuryResources();
    actions.setAllocation(30_000);
    actions.requestConfirmation();
    setAvailableSettlers('mars', 20_000);
    actions.confirmFounding();
    expect(gameState.colonization().mars.commitments).toHaveLength(0);
    expect(gameState.mercuryResources()).toEqual(before);
    expect(actions.actionStatus()).toContain('Nothing was committed');
  });
  it('retains distinct drafts when inspecting another target and clamps scarcity deliberately', () => {
    configureColonizationTest('mars');
    const ui = TestBed.inject(ColonizationUiStateService);
    ui.selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), actions = fixture.componentInstance.actions;
    actions.settlementName.set('Elysium draft');
    actions.setAllocation(50_000);
    actions.selectPreset('accelerated');
    ui.selectRegion('mars', 'mars_arcadia');
    fixture.detectChanges();
    actions.settlementName.set('Arcadia draft');
    ui.selectRegion('mars', 'mars_elysium');
    fixture.detectChanges();
    expect(actions.settlementName()).toBe('Elysium draft');
    expect(actions.allocation()).toBe(50_000);
    setAvailableSettlers('mars', 15_001);
    TestBed.inject(GameStateService).advanceYear();
    fixture.detectChanges();
    expect(actions.allocation()).toBe(15_001);
    expect(actions.presetId()).toBe('accelerated');
  });
  it.each([1, 1.5])('keeps scale %s read-only without losing focus drafts or authorizing funding', multiplier => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), actions = fixture.componentInstance.actions;
    const model = preparation(multiplier);
    fixture.componentRef.setInput('preparation', model);
    fixture.detectChanges();
    expect(actions.focusOptions()).toHaveLength(3);
    expect(actions.primaryFocus()).toBeNull();
    actions.selectFocus('mining');
    actions.settlementName.set('Focus draft');
    const before = TestBed.inject(GameStateService).mercuryResources();
    fixture.componentRef.setInput('preparation', { ...model, founding: { ...model.founding, targetId: 'mars_elysium',
      environment: 'underwater', eligibility: { isEligible: false, reason: 'Safety unavailable' }, localCost: null,
      mercuryCost: null, launchProgress: null, launchStatus: null },
      detail: model.detail?.kind === 'region' ? { ...model.detail, environment: 'underwater' } : null });
    TestBed.inject(GameStateService).advanceYear();
    fixture.detectChanges();
    expect(actions.focusOptions().map(focus => focus.id)).toEqual(['agriculture', 'city']);
    expect(actions.primaryFocus()).toBe('mining');
    expect(actions.selectedFocus()).toBeNull();
    expect(actions.settlementName()).toBe('Focus draft');
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Retained focus draft no longer permitted');
    const establish = [...host.querySelectorAll<HTMLButtonElement>('button')]
      .find(button => button.textContent?.includes('Establish with v6 focus'));
    expect(establish?.disabled).toBe(true);
    establish?.click();
    expect(TestBed.inject(GameStateService).mercuryResources()).toEqual(before);
    expect(TestBed.inject(GameStateService).colonization().mars.commitments).toHaveLength(0);
  });
  it('rejects wrong-planet preparation and keeps full region inspection available', () => {
    configureColonizationTest('venus');
    const fixture = mountColonizationPanel('venus');
    fixture.componentRef.setInput('preparation', preparation());
    fixture.detectChanges();
    expect(fixture.componentInstance.state.preparation()).toBeNull();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Inspect all regions');
    expect(host.textContent).toContain('authoritative annual economy is not active');
  });
  it('does not enable v6 funding from ready sample scale and supplied positive eligibility', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), model = preparation(1.5);
    const eligibility = { isEligible: true, reason: 'Supplied preparation only' };
    fixture.componentRef.setInput('preparation', { ...model,
      detail: { ...preparedRegion(1.5), eligibility },
      founding: model.founding ? { ...model.founding, eligibility } : null });
    fixture.detectChanges();
    fixture.componentInstance.actions.selectFocus('agriculture');
    fixture.detectChanges();
    expect(fixture.componentInstance.actions.preparedAction().kind).toBe('read-only');
    const gameState = TestBed.inject(GameStateService), before = gameState.mercuryResources();
    const button = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button')]
      .find(candidate => candidate.textContent?.includes('Establish with v6 focus'));
    expect(button).toBeDefined();
    expect(button?.disabled).toBe(true);
    button?.click();
    expect(gameState.mercuryResources()).toEqual(before);
    expect(gameState.colonization().mars.commitments).toHaveLength(0);
  });
  it('rejects a previous-timeline confirmation synchronously and clears cached drafts on reset', () => {
    configureColonizationTest('mars');
    const ui = TestBed.inject(ColonizationUiStateService), gameState = TestBed.inject(GameStateService);
    ui.selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), actions = fixture.componentInstance.actions;
    actions.settlementName.set('Prior campaign');
    actions.requestConfirmation();
    gameState.reset();
    actions.confirmFounding();
    expect(gameState.colonization().mars.commitments).toHaveLength(0);
    fixture.detectChanges();
    expect(actions.confirmationMessage()).toBeNull();
    expect(actions.settlementName()).not.toBe('Prior campaign');
  });
});