import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { configureColonizationTest, mountColonizationPanel } from './colonization-panel.spec-helpers';
import { preparation } from './colonization-preparation.spec-helpers';

describe('Plan10 reviewer draft and identity regressions', () => {
  it.each([1, 1.5])('scale %s hides foreign local facts, not planetary economics', multiplier => {
    configureColonizationTest('mars');
    const ui = TestBed.inject(ColonizationUiStateService);
    ui.selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), state = fixture.componentInstance.state;
    fixture.componentRef.setInput('preparation', preparation(multiplier));
    fixture.detectChanges();
    expect(state.detailRead().kind).toBe('region');
    expect(fixture.componentInstance.actions.preparedAction()).toMatchObject({
      kind: 'read-only', commandStatus: 'blocked',
      reason: 'This read-only panel cannot submit the live root-owned action.',
    });
    ui.selectRegion('mars', 'mars_arcadia');
    fixture.detectChanges();
    expect(state.detailRead().kind).toBe('unavailable');
    expect(fixture.componentInstance.actions.preparedAction().kind).toBe('unavailable');
    expect(fixture.componentInstance.actions.focusOptions().map(focus => focus.id))
      .toEqual(['agriculture', 'mining', 'city']);
    expect(state.selectedPreparation()?.economy).toBe(state.preparation()?.economy);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).not.toContain('Awaiting alignment');
    expect(host.textContent).toContain(multiplier === 1 ? '192%' : '160%');
    expect(host.querySelector('app-settler-transport')).not.toBeNull();
    expect(host.querySelector('app-colonization-action-form')).toBeNull();
    expect(host.querySelector('.colonization-action-form__focuses')).toBeNull();
    expect(TestBed.inject(GameStateService).colonization().mars.commitments).toHaveLength(0);
  });

  it('keeps absent-preparation panel free of direct population actions', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('app-colonization-action-form')).toBeNull();
    expect(host.querySelector('.colonization-panel__action')).toBeNull();
    expect(host.querySelector('app-settler-transport')).not.toBeNull();
  });
});