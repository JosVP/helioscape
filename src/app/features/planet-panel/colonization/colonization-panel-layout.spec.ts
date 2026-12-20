import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { configureColonizationTest, mountColonizationPanel, seedSettlement } from './colonization-panel.spec-helpers';
import { preparation } from './colonization-preparation.spec-helpers';

describe('colonization information hierarchy', () => {
  it('shows the optional prepared dossier only when supplied facts pass coherence checks', () => {
    configureColonizationTest('mars');
    const fixture = mountColonizationPanel('mars');
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('app-colonization-prepared-panel')).toBeNull();
    fixture.componentRef.setInput('preparation', preparation());
    fixture.detectChanges();
    expect(host.querySelector('app-colonization-prepared-panel')).not.toBeNull();
  });

  it('does not present surface suggestions when only cloud settlements are unlocked', () => {
    configureColonizationTest('venus');
    const game = TestBed.inject(GameStateService);
    const current = game.colonization();
    game.setColonizationState({ ...current, venus: { ...current.venus,
      isUnlocked: true, unlockedSettlementTypes: ['cloud'] } });
    const fixture = mountColonizationPanel('venus');
    expect(fixture.componentInstance.firstRegionAvailable()).toBe(true);
    expect(fixture.componentInstance.suggestions()).toEqual([]);
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Suggested starts');
    expect((fixture.nativeElement as HTMLElement).textContent)
      .toContain('We choose an atmospheric site for our first cloud city, then its focus and settler allocation.');
  });

  it('uses ordinary guidance when Venus surface founding is also unlocked', () => {
    configureColonizationTest('venus');
    const game = TestBed.inject(GameStateService);
    const current = game.colonization();
    game.setColonizationState({ ...current, venus: { ...current.venus,
      isUnlocked: true, unlockedSettlementTypes: ['cloud', 'surface'] } });
    const fixture = mountColonizationPanel('venus');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('We choose our first settlement region, then its focus and settler allocation.');
    expect(text).not.toContain('We choose an atmospheric site for our first cloud city');
  });

  it('hides first-region guidance while a funded founding allocation or flight holds the root', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService), fixture = mountColonizationPanel('mars');
    const initial = game.colonization();
    const target = { kind: 'ordinary_founding' as const, planetId: 'mars' as const,
      projectId: 'project', settlementId: 'new-city', settlementName: 'New City',
      regionId: 'mars_arcadia', environment: 'surface' as const, primaryFocus: 'agriculture' as const,
      investmentPresetId: 'basic' as const };
    const cost = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
    expect(fixture.componentInstance.firstRegionAvailable()).toBe(true);
    game.setColonizationState({ ...initial, earthSettlerPool: { ...initial.earthSettlerPool,
      allocations: [{ id: 'allocation', target, settlers: 10_000, reservedCost: cost, createdYear: 2033 }] } });
    expect(fixture.componentInstance.firstRegionAvailable()).toBe(false);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Settlers awaiting launch');
    expect(fixture.componentInstance.pendingCount()).toBe(1);
    game.setColonizationState({ ...initial, mars: { ...initial.mars, earthSettlerTransits: [{
      id: 'flight', allocationId: 'allocation', target, settlers: 10_000, paidCost: cost,
      launchedYear: 2033, arrivalYear: 2037, propulsionMode: 'chemical' }] } });
    expect(fixture.componentInstance.firstRegionAvailable()).toBe(false);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Settlers in transit');
    expect(fixture.componentInstance.pendingCount()).toBe(1);
    game.setColonizationState(initial);
    expect(fixture.componentInstance.firstRegionAvailable()).toBe(true);
  });

  it('keeps the explicit Mars New flow outside the roster and hides regionless projections', () => {
    configureColonizationTest('mars');
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    const roster = host.querySelector<HTMLDetailsElement>('.colonization-panel__roster');
    const newButton = host.querySelector<HTMLButtonElement>('.colonization-panel__new');
    expect(roster?.open).toBe(false);
    expect(newButton?.closest('details')).toBeNull();
    expect(newButton?.textContent).toContain('New colony');
    expect(host.textContent).toContain('We choose our first settlement region, then its focus and settler allocation.');
    expect(host.querySelector('app-colonization-projection-selector')).toBeNull();
    expect(host.querySelector('.colonization-panel__empty')).not.toBeNull();
  });

  it('puts the candidate title before the regional selector and paired table without direct action controls', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_arcadia');
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.actions.selectFocus('agriculture');
    fixture.detectChanges();
    const detail = host.querySelector('.colonization-settlement-detail');
    const selector = detail?.querySelector('app-colonization-projection-selector');
    expect(detail?.firstElementChild?.textContent).toContain('Arcadia Planitia');
    expect(host.querySelectorAll('app-colonization-projection-selector')).toHaveLength(1);
    expect(selector?.nextElementSibling?.tagName).toBe('TABLE');
    expect(selector?.querySelectorAll('button')).toHaveLength(5);
    const comparison = detail?.querySelector('.colonization-settlement-detail__projections');
    expect(comparison).not.toBeNull();
    expect(detail?.querySelector('app-colonization-action-form')).toBeNull();
    expect(host.querySelector('app-settler-transport')).not.toBeNull();
  });

  it('keeps a selected cloud settlement first, without a meaningless shared phase selector', () => {
    configureColonizationTest('venus');
    const city = seedSettlement('venus');
    TestBed.inject(ColonizationUiStateService).selectSettlement('venus', city.id);
    const fixture = mountColonizationPanel('venus'), host = fixture.nativeElement as HTMLElement;
    const detail = host.querySelector('.colonization-settlement-detail');
    expect(detail?.firstElementChild?.querySelector('h4')?.textContent).toBe(city.name);
    expect(detail?.firstElementChild?.querySelectorAll('.colonization-settlement-detail__stages li')).toHaveLength(4);
    expect(detail?.firstElementChild?.textContent).toContain('Pioneer');
    expect(host.querySelector('app-colonization-projection-selector')).toBeNull();
    expect(host.querySelector<HTMLDetailsElement>('.colonization-panel__roster')?.open).toBe(false);
    const profile = detail?.querySelector<HTMLDetailsElement>('.colonization-settlement-detail__profile');
    expect(profile?.open).toBe(false);
    expect(profile?.textContent).toContain('Founded');
    expect(profile?.textContent).not.toContain('Investment');
    expect(detail?.querySelector('app-colonization-action-form')).toBeNull();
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

  it('does not expose an unfunded Mars development as pending work', () => {
    configureColonizationTest('mars');
    const ui = TestBed.inject(ColonizationUiStateService);
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    const city = seedSettlement('mars');
    ui.selectSettlement('mars', city.id);
    fixture.detectChanges();
    fixture.componentInstance.actions.commit();
    fixture.detectChanges();
    expect(host.querySelector('.colonization-panel__roster-count')?.textContent).toContain('0 pending');
    expect(host.querySelector('app-colonization-action-form')).toBeNull();
    expect(host.querySelector('app-settler-transport')).not.toBeNull();
    expect(TestBed.inject(GameStateService).colonization().mars.commitments).toEqual([]);
  });

  it('counts a funded cloud project once, not again for its passenger reservation', () => {
    configureColonizationTest('venus');
    const fixture = mountColonizationPanel('venus'), host = fixture.nativeElement as HTMLElement;
    const actions = fixture.componentInstance.actions;
    actions.selectFocus('agriculture');
    actions.selectSite('venus-cloud-site-north');
    actions.commit();
    fixture.detectChanges();
    const state = TestBed.inject(GameStateService).colonization();
    expect(Object.values(state.venus.cloudSettlementProjects)).toHaveLength(1);
    expect(state.earthSettlerPool.allocations).toHaveLength(1);
    expect(state.venus.settlements).toEqual({});
    expect(host.querySelector('.colonization-panel__roster-count')?.textContent).toContain('1 pending');
    expect(host.querySelector('app-colonization-action-form')).toBeNull();
    expect(host.querySelector('app-settler-transport')).not.toBeNull();
  });
});