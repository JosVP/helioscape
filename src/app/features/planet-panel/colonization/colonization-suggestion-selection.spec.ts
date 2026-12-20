import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { configureColonizationTest, mountColonizationPanel } from './colonization-panel.spec-helpers';

describe('explicit suggestion selection', () => {
  it('emits only for suggestion buttons, including repeat clicks, without changing game state', () => {
    configureColonizationTest('mars');
    const ui = TestBed.inject(ColonizationUiStateService);
    const events: string[] = [];
    ui.suggestionSelected$.subscribe(item => events.push(item.regionId));
    const game = TestBed.inject(GameStateService), before = game.colonization();
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    expect(events).toEqual([]);
    const suggestion = host.querySelector<HTMLButtonElement>('[aria-label="Suggested starts"] li button');
    expect(suggestion).not.toBeNull();
    suggestion?.click();
    const region = ui.selectedRegionId();
    expect(region).toBeTruthy();
    fixture.detectChanges();
    expect(fixture.componentInstance.actions.primaryFocus()).toBeNull();
    expect(ui.selectedSettlementId()).toBeNull();
    suggestion?.click();
    expect(events).toEqual([region, region]);
    ui.selectRegion('mars', 'mars_elysium');
    ui.hoverRegion('mars', 'mars_arcadia');
    fixture.detectChanges();
    expect(events).toHaveLength(2);
    expect(game.colonization()).toBe(before);
    fixture.destroy();
  });

  it('rejects inactive planet selections and does not replay earlier intents', () => {
    const ui = new ColonizationUiStateService();
    ui.activate('mars');
    ui.selectSuggestion('venus', 'other');
    const events: string[] = [];
    ui.selectSuggestion('mars', 'first');
    ui.suggestionSelected$.subscribe(item => events.push(item.regionId));
    expect(events).toEqual([]);
    expect(ui.selectedRegionId()).toBe('first');
  });

  it('only forwards prepared suggestion identities present in the live planet definition', () => {
    configureColonizationTest('mars');
    const ui = TestBed.inject(ColonizationUiStateService);
    const events: string[] = [];
    ui.suggestionSelected$.subscribe(item => events.push(item.regionId));
    const fixture = mountColonizationPanel('mars');
    fixture.componentInstance.selectPreparedRegion('unknown');
    fixture.componentInstance.selectPreparedRegion('mars_elysium');
    expect(events).toEqual(['mars_elysium']);
    expect(ui.selectedRegionId()).toBe('mars_elysium');
    fixture.destroy();
  });
});
