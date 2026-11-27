import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { configureColonizationTest, mountColonizationPanel, seedSettlement } from './colonization-panel.spec-helpers';

describe('colonization information hierarchy', () => {
  it('keeps the explicit Mars New flow outside the roster and hides regionless projections', () => {
    configureColonizationTest('mars');
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    const roster = host.querySelector<HTMLDetailsElement>('.colonization-panel__roster');
    const newButton = host.querySelector<HTMLButtonElement>('.colonization-panel__new');
    expect(roster?.open).toBe(false);
    expect(newButton?.closest('details')).toBeNull();
    expect(newButton?.textContent).toContain('New colony');
    expect(host.querySelector('app-colonization-projection-selector')).toBeNull();
    expect(host.querySelector('.colonization-panel__empty')).not.toBeNull();
  });

  it('puts the candidate title before the regional selector and paired table, then the action', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_arcadia');
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    const detail = host.querySelector('.colonization-settlement-detail');
    const selector = detail?.querySelector('app-colonization-projection-selector');
    expect(detail?.firstElementChild?.textContent).toContain('Arcadia Planitia');
    expect(host.querySelectorAll('app-colonization-projection-selector')).toHaveLength(1);
    expect(selector?.nextElementSibling?.tagName).toBe('TABLE');
    expect(selector?.querySelectorAll('button')).toHaveLength(5);
    const comparison = detail?.querySelector('.colonization-settlement-detail__projections');
    expect(comparison?.nextElementSibling?.tagName).toBe('APP-COLONIZATION-ACTION-FORM');
    expect(detail?.querySelector('.colonization-panel__action')?.hasAttribute('aria-describedby')).toBe(false);
  });

  it('keeps a selected cloud settlement first, without a meaningless shared phase selector', () => {
    configureColonizationTest('venus');
    const city = seedSettlement('venus');
    TestBed.inject(ColonizationUiStateService).selectSettlement('venus', city.id);
    const fixture = mountColonizationPanel('venus'), host = fixture.nativeElement as HTMLElement;
    const detail = host.querySelector('.colonization-settlement-detail');
    expect(detail?.firstElementChild?.querySelector('h4')?.textContent).toBe(city.name);
    expect(detail?.firstElementChild?.querySelector('.colonization-settlement-detail__stages')).not.toBeNull();
    expect(host.querySelector('app-colonization-projection-selector')).toBeNull();
    expect(host.querySelector<HTMLDetailsElement>('.colonization-panel__roster')?.open).toBe(false);
    const profile = detail?.querySelector<HTMLDetailsElement>('.colonization-settlement-detail__profile');
    expect(profile?.open).toBe(false);
    expect(profile?.textContent).toContain('Founded');
    expect(profile?.textContent).toContain('Investment');
    expect(profile?.previousElementSibling?.tagName).toBe('APP-COLONIZATION-ACTION-FORM');
    expect(profile?.querySelector('.colonization-settlement-detail__vignette')).not.toBeNull();
  });

  it('opens an unselected roster initially, but preserves native disclosure choices through ticks', () => {
    configureColonizationTest('venus');
    const city = seedSettlement('venus');
    const fixture = mountColonizationPanel('venus'), host = fixture.nativeElement as HTMLElement;
    const roster = host.querySelector<HTMLDetailsElement>('.colonization-panel__roster');
    expect(roster?.open).toBe(true);
    roster?.querySelector('summary')?.focus();
    expect(document.activeElement).toBe(roster?.querySelector('summary'));
    roster?.querySelector('summary')?.click();
    roster?.dispatchEvent(new Event('toggle'));
    fixture.detectChanges();
    expect(roster?.open).toBe(false);
    TestBed.inject(GameStateService).setColonizationSettlementPopulation('venus', city.id, 125_000);
    TestBed.inject(GameStateService).advanceYear();
    fixture.detectChanges();
    expect(roster?.open).toBe(false);
    roster?.querySelector('summary')?.click();
    roster?.dispatchEvent(new Event('toggle'));
    fixture.detectChanges();
    host.querySelector<HTMLButtonElement>('.colonization-panel__settlement')?.click();
    fixture.detectChanges();
    expect(roster?.open).toBe(false);
    expect(host.querySelector('.colonization-settlement-detail h4')?.textContent).toBe(city.name);
  });

  for (const planet of ['mars', 'venus'] as const) {
    it(`keeps pending ${planet} work discoverable without reopening the explicit New flow`, () => {
      configureColonizationTest(planet);
      const city = seedSettlement(planet);
      const ui = TestBed.inject(ColonizationUiStateService);
      ui.selectSettlement(planet, city.id);
      const fixture = mountColonizationPanel(planet), host = fixture.nativeElement as HTMLElement;
      fixture.componentInstance.actions.commit();
      fixture.detectChanges();
      expect(host.querySelector('.colonization-panel__roster-count')?.textContent).toContain('1 pending');
      const roster = host.querySelector<HTMLDetailsElement>('.colonization-panel__roster');
      roster?.querySelector('summary')?.click();
      roster?.dispatchEvent(new Event('toggle'));
      fixture.detectChanges();
      host.querySelector<HTMLButtonElement>('.colonization-panel__new')?.click();
      fixture.detectChanges();
      expect(roster?.open).toBe(false);
      expect(host.querySelector('.colonization-panel__roster-count')?.textContent).toContain('1 pending');
      if (planet === 'mars') {
        ui.selectRegion('mars', 'mars_borealis');
        fixture.detectChanges();
      }
      fixture.componentInstance.actions.settlementName.set('Fresh horizon');
      expect(fixture.componentInstance.actions.quote()?.isValid).toBe(true);
      fixture.componentInstance.actions.commit();
      fixture.detectChanges();
      expect(host.querySelector('.colonization-panel__roster-count')?.textContent).toContain('2 pending');
      expect(roster?.open).toBe(false);
      roster?.querySelector('summary')?.click();
      roster?.dispatchEvent(new Event('toggle'));
      fixture.detectChanges();
      expect(roster?.textContent).toContain('Fresh horizon');
      expect(roster?.textContent).toContain(planet === 'venus' ? 'components arrived' : 'Colony establishment');
      host.querySelector<HTMLButtonElement>('.colonization-panel__new')?.click();
      fixture.detectChanges();
      expect(roster?.open).toBe(false);
      expect(host.querySelector('app-colonization-projection-selector')).toBeNull();
      expect(host.querySelector(planet === 'venus' ? '#surface-settlement-name' : '.colonization-panel__empty'))
        .not.toBeNull();
    });
  }
});