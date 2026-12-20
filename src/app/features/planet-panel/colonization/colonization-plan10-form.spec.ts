import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { configureColonizationTest, mountColonizationPanel } from './colonization-panel.spec-helpers';
import { preparation } from './colonization-preparation.spec-helpers';

describe('Plan10 read-only preparation and funded transport', () => {
  it('keeps ready sample preparation read-only beside funded target transport', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars');
    fixture.componentRef.setInput('preparation', preparation(1.5));
    fixture.detectChanges();

    const gameState = TestBed.inject(GameStateService);
    const beforeResources = gameState.mercuryResources();
    const beforePool = gameState.colonization().earthSettlerPool;
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('160%');
    expect(host.querySelector('app-settler-transport')).not.toBeNull();
    expect(host.querySelector('app-colonization-action-form')).toBeNull();
    expect(host.querySelector('.colonization-action-form__focuses')).toBeNull();
    expect(gameState.mercuryResources()).toBe(beforeResources);
    expect(gameState.colonization().earthSettlerPool).toBe(beforePool);
    expect(gameState.colonization().mars.commitments).toEqual([]);
  });
});
