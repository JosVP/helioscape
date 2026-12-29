import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { GameStateService } from '@app/core/services/game-state.service';
import authoredEconomy from '../../../../../public/data/colonization/economy.json';
import { getSettlementTier } from '@app/core/systems/colonization/colonization-tier';
import { authoredPopulationTuning, populationRegionSize } from '@app/core/systems/colonization/colonization-population-test-fixtures';
import { configureColonizationTest, mountColonizationPanel, seedOrdinarySettlement, seedSettlement,
  tuning } from './colonization-panel.spec-helpers';

describe('shared settlement detail', () => {
  for (const environment of ['surface', 'coastal', 'underwater'] as const) {
    it(`shows authored stages, output and history for ordinary Venus ${environment} settlements`, () => {
      configureColonizationTest('venus');
      const regionId = environment === 'underwater'
        ? 'venus_aphrodite_basin' : 'venus_ishtar_highlands';
      const city = seedOrdinarySettlement('venus', { regionId, environment });
      TestBed.inject(ColonizationUiStateService).selectSettlement('venus', city.id);
      const fixture = mountColonizationPanel('venus'), host = fixture.nativeElement as HTMLElement;
      expect(host.querySelectorAll('.colonization-settlement-detail__stages li'))
        .toHaveLength(tuning.developmentStages.length);
      expect(host.querySelector('[aria-current="step"]')?.textContent).toContain('Developed');
      expect(host.querySelector('app-colonization-output')).not.toBeNull();
      expect(host.querySelector('app-settlement-history')).not.toBeNull();
      expect(host.querySelector('app-colonization-action-form')).toBeNull();
      expect(host.querySelector('app-settler-transport')).not.toBeNull();
      expect(host.querySelector<HTMLDetailsElement>('.colonization-settlement-detail__future')?.open).toBe(false);
      expect(host.querySelector('.colonization-settlement-detail__projections')).not.toBeNull();
      expect(host.querySelector('.colonization-settlement-detail__projections app-colonization-projection-selector'))
        .not.toBeNull();
      expect(host.querySelector('app-colonization-output')?.textContent)
        .toContain('No annual settlement has been processed yet.');
    });
  }

  it('shows the last annual Mercury import bill for the selected planet', () => {
    configureColonizationTest('venus');
    const city = seedSettlement('venus');
    const ui = TestBed.inject(ColonizationUiStateService);
    const gameState = TestBed.inject(GameStateService);
    ui.selectSettlement('venus', city.id);
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, annualResourceLedger: {
      year: 2040,
      miningProduction: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      miningProductionRemainder: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      colonyImports: { commonOre: 3, rareMetals: 1, polarVolatiles: 0 },
      colonyImportPaymentsByPlanet: {
        mars: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
        venus: { commonOre: 2, rareMetals: 1, polarVolatiles: 0 },
      },
      colonyImportedTonnesByPlanet: {
        mars: { food: 0, minerals: 0, components: 0 },
        venus: { food: 18, minerals: 4, components: 2 },
      },
      colonyUnmetTonnesByPlanet: {
        mars: { food: 0, minerals: 0, components: 0 },
        venus: { food: 3, minerals: 0, components: 1 },
      },
      settlerTransport: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      dysonMaterials: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      dysonMaterialsProcessed: false,
      oneTimePurchases: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    } });
    const host = mountColonizationPanel('venus').nativeElement as HTMLElement;

    expect(host.textContent).toContain('Planet-wide imports · 2040');
    expect(host.textContent).toContain('Food 18 t · Minerals 4 t · Components 2 t');
    expect(host.textContent).toContain('Planet-wide unmet supply · 2040');
    expect(host.textContent).toContain('Food 3 t · Minerals 0 t · Components 1 t');
    expect(host.textContent).toContain('Last annual Mercury import costs · 2040');
    expect(host.textContent).toContain('Ore 2 · Rare metals 1 · Polar volatiles 0');
  });

  it('places current and future conditions side by side without an unfunded Mars investment', () => {
    configureColonizationTest('mars');
    const city = seedSettlement('mars');
    const ui = TestBed.inject(ColonizationUiStateService);
    ui.selectRegion('mars', city.regionId ?? '');
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    ui.selectProjectionPhase('mars_phase_4_water');
    fixture.detectChanges();
    expect(host.querySelector('.colonization-settlement-detail__current')).not.toBeNull();
    expect(host.querySelector('.colonization-settlement-detail__projected')?.textContent)
      .toContain('Water Delivery');
    const before = TestBed.inject(GameStateService).colonization();
    fixture.componentInstance.actions.commit();
    fixture.detectChanges();
    expect(host.querySelector('app-colonization-action-form')).toBeNull();
    expect(host.querySelector('.colonization-panel__commitment')).toBeNull();
    expect(TestBed.inject(GameStateService).colonization()).toBe(before);
    expect(host.querySelectorAll('app-earth-launch-status')).toHaveLength(1);
  });

  it('shows the funded Mars founding allocation while settlers await launch', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.actions.selectFocus('agriculture');
    fixture.componentInstance.actions.settlementName.set('Our outpost');
    fixture.componentInstance.actions.commit();
    fixture.detectChanges();
    expect(host.querySelector('.colonization-panel__project')?.textContent)
      .toContain('Settlers awaiting launch');
    expect(host.querySelector('.colonization-panel__commitment')).toBeNull();
    expect(host.querySelector('app-colonization-action-form')).toBeNull();
    expect(host.querySelector('app-settler-transport')).not.toBeNull();
  });

  it('pairs ratings in a semantic table and keeps secondary records collapsed', () => {
    configureColonizationTest('mars');
    const ui = TestBed.inject(ColonizationUiStateService);
    ui.selectRegion('mars', 'mars_arcadia');
    ui.selectProjectionPhase('mars_phase_4_water');
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    const table = host.querySelector('.colonization-settlement-detail__projections table');
    expect(table?.querySelectorAll('th[scope="col"]')).toHaveLength(3);
    expect(table?.querySelectorAll('th[scope="row"]')).toHaveLength(5);
    expect(table?.querySelectorAll('td[aria-label*="out of 5"]')).toHaveLength(6);
    for (const cell of table?.querySelectorAll('td[aria-label*="out of 5"]') ?? []) {
      const value = Number(cell.getAttribute('aria-label')?.split(' ')[0]);
      expect(cell.querySelectorAll('.colonization-rating-bar__segment')).toHaveLength(5);
      expect(cell.querySelectorAll('.colonization-rating-bar__segment--filled')).toHaveLength(value);
    }
    expect(table?.querySelector('caption')?.textContent).toContain('Arcadia Planitia');
    const projectionButton = host.querySelector('.projection-selector__timeline button');
    expect(projectionButton?.getAttribute('role')).toBeNull();
    expect(projectionButton?.hasAttribute('aria-pressed')).toBe(true);
    const disclosures = [...host.querySelectorAll<HTMLDetailsElement>('.colonization-panel__secondary')];
    expect(disclosures).toHaveLength(4);
    const live = disclosures.find(details => details.querySelector('app-colonization-civilization-checklist'));
    expect(live?.open).toBe(true);
    expect(disclosures.filter(details => details !== live).every(details => !details.open)).toBe(true);
    expect(disclosures.some(details => details.querySelector('app-colonization-economy-read'))).toBe(true);
    expect(disclosures.some(details => details.querySelector('app-colonization-prepared-panel'))).toBe(false);
    expect(disclosures.some(details => details.querySelector('app-colonization-output'))).toBe(true);
    expect(disclosures.some(details => details.querySelector('app-settlement-history'))).toBe(true);
    const summary = disclosures[0]?.querySelector('summary');
    summary?.focus();
    expect(document.activeElement).toBe(summary);
    summary?.click();
    expect(disclosures[0]?.open).toBe(true);
  });

  it('keeps projected ratings unavailable until a future phase is selected', () => {
    configureColonizationTest('mars');
    const ui = TestBed.inject(ColonizationUiStateService);
    ui.selectRegion('mars', 'mars_arcadia');
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    ui.selectProjectionPhase(null);
    fixture.detectChanges();
    const cells = host.querySelectorAll('.colonization-settlement-detail__projections td[aria-label="Unavailable"]');
    expect(cells).toHaveLength(3);
    expect([...cells].every(cell => cell.textContent?.trim() === '—'
      && !cell.querySelector('app-colonization-rating-bar'))).toBe(true);
  });

  it('keeps ordinary population tiers unavailable for cloud settlements pending approval', () => {
    configureColonizationTest('venus');
    const cloud = seedSettlement('venus', { population: 9_000_000 });
    expect(getSettlementTier({ settlement: cloud, habitabilityStars: 3,
      regionSize: populationRegionSize(1, 'venus'),
      populationTuning: authoredPopulationTuning, economyTuning: authoredEconomy.economy }))
      .toEqual({ status: 'approval_required', reason: 'cloud_development' });
  });
});