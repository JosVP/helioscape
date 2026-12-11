import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { configureColonizationTest, mountColonizationPanel, seedSettlement,
  setAvailableSettlers } from './colonization-panel.spec-helpers';
import { preparation } from './colonization-preparation.spec-helpers';

describe('Plan10 reviewer draft and identity regressions', () => {
  it('clamps a cached target synchronously when scarcity happened while inspecting another target', () => {
    configureColonizationTest('mars');
    const ui = TestBed.inject(ColonizationUiStateService);
    ui.selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), actions = fixture.componentInstance.actions;
    actions.setAllocation(50_000);
    actions.settlementName.set('Retained Elysium');
    ui.selectRegion('mars', 'mars_arcadia');
    fixture.detectChanges();
    setAvailableSettlers('mars', 15_000);
    fixture.detectChanges();
    ui.selectRegion('mars', 'mars_elysium');
    fixture.detectChanges();
    expect(actions.allocation()).toBe(15_000);
    expect(actions.quote()?.resultPopulation).toBe(15_000);
    expect(actions.settlementName()).toBe('Retained Elysium');
    expect((fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[type=range]')?.value)
      .toBe('15000');
  });

  it('retains a fresh same-context cloud draft after explicit New and city inspection', () => {
    configureColonizationTest('venus');
    const city = seedSettlement('venus');
    const fixture = mountColonizationPanel('venus'), actions = fixture.componentInstance.actions;
    actions.beginFounding();
    fixture.detectChanges();
    actions.settlementName.set('Fresh cloud draft');
    actions.setAllocation(50_000);
    actions.selectPreset('accelerated');
    fixture.componentInstance.state.selectSettlement(city.id);
    fixture.detectChanges();
    TestBed.inject(ColonizationUiStateService).clearSelection();
    fixture.detectChanges();
    expect(actions.settlementName()).toBe('Fresh cloud draft');
    expect(actions.allocation()).toBe(50_000);
    expect(actions.presetId()).toBe('accelerated');
  });

  it.each([1, 1.5])('scale %s hides foreign local facts, not planetary economics', multiplier => {
    configureColonizationTest('mars');
    const ui = TestBed.inject(ColonizationUiStateService);
    ui.selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), state = fixture.componentInstance.state;
    fixture.componentRef.setInput('preparation', preparation(multiplier));
    fixture.detectChanges();
    expect(state.detailRead().kind).toBe('region');
    expect(fixture.componentInstance.actions.preparedAction().kind).toBe('read-only');
    ui.selectRegion('mars', 'mars_arcadia');
    fixture.detectChanges();
    expect(state.detailRead().kind).toBe('unavailable');
    expect(fixture.componentInstance.actions.preparedAction().kind).toBe('unavailable');
    expect(fixture.componentInstance.actions.focusOptions()).toEqual([]);
    expect(state.selectedPreparation()?.economy).toBe(state.preparation()?.economy);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).not.toContain('Awaiting alignment');
    expect(host.textContent).toContain(multiplier === 1 ? '192%' : '160%');
    expect(host.querySelector('.colonization-action-form__focuses')).toBeNull();
    expect(TestBed.inject(GameStateService).colonization().mars.commitments).toHaveLength(0);
  });

  it('keeps absent-preparation live forms usable and free of development controls and confirmation notes', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    const form = host.querySelector('app-colonization-action-form');
    expect(form?.textContent).not.toMatch(/prototype|v6|authoritative|funded commands/i);
    expect(form?.querySelector('.colonization-action-form__focuses')).toBeNull();
    const button = form?.querySelector<HTMLButtonElement>('.colonization-action-form__action');
    expect(button?.disabled).toBe(false);
    button?.click();
    fixture.detectChanges();
    expect(host.querySelector('app-confirm-dialog')?.textContent).toContain('settlers');
    expect(host.querySelector('app-confirm-dialog')?.textContent).not.toMatch(/prototype|v6/i);
    fixture.componentRef.setInput('preparation', preparation());
    fixture.detectChanges();
    expect(form?.querySelector('details')?.open).toBe(false);
    expect(form?.querySelector('.colonization-action-form__focuses')).not.toBeNull();
  });
});