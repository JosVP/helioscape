import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { describe, expect, it } from 'vitest';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { VenusTransitionPanelComponent } from './venus-transition-panel.component';
import { configureColonizationTest, mountColonizationPanel, seedSettlement,
  tuning } from './colonization-panel.spec-helpers';

describe('shared settlement detail', () => {
  for (const type of ['cloud', 'surface', 'marine', 'terminator'] as const) {
    it(`shows authored stages, output and history for Venus ${type} settlements`, () => {
      configureColonizationTest('venus');
      const regionId = type === 'surface' ? 'venus_ishtar_highlands'
        : type === 'marine' ? 'venus_aphrodite_basin' : null;
      const city = seedSettlement('venus', { type, regionId, developmentStage: 'established',
        completedDevelopmentInvestments: 1 });
      TestBed.inject(ColonizationUiStateService).selectSettlement('venus', city.id);
      const fixture = mountColonizationPanel('venus'), host = fixture.nativeElement as HTMLElement;
      expect(host.querySelectorAll('.colonization-settlement-detail__stages li'))
        .toHaveLength(tuning.developmentStages.length);
      expect(host.querySelector('[aria-current="step"]')?.textContent).toContain('Established');
      expect(host.querySelector('app-colonization-output')).not.toBeNull();
      expect(host.querySelector('app-settlement-history')).not.toBeNull();
      expect(host.querySelector('.colonization-action-form')).not.toBeNull();
      expect(host.querySelector<HTMLDetailsElement>('.colonization-settlement-detail__future')?.open).toBe(false);
      if (regionId) {
        expect(host.querySelector('.colonization-settlement-detail__projections')).not.toBeNull();
        expect(host.querySelector('.colonization-settlement-detail__projections app-colonization-projection-selector'))
          .not.toBeNull();
        expect(host.querySelector('app-colonization-output')?.textContent).toContain('Minerals');
      } else {
        expect(host.querySelector('app-colonization-projection-selector')).toBeNull();
        expect(host.querySelector('app-colonization-output')?.textContent).not.toContain('Minerals');
        expect(host.querySelector('app-colonization-output')?.textContent).not.toContain('Fertility');
        expect(host.querySelector('app-colonization-output')?.textContent).toContain('Engineered support');
      }
    });
  }

  it('places current and future conditions side by side and retains an active Mars investment', () => {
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
    fixture.componentInstance.actions.commit();
    fixture.detectChanges();
    expect(host.querySelector('app-colonization-action-form')).toBeNull();
    expect(host.querySelector('.colonization-panel__commitment')?.textContent).toContain('Consolidation');
    expect(host.querySelectorAll('app-earth-launch-status')).toHaveLength(1);
  });

  it('shows pending Mars founding in the full roster without allowing a duplicate form', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.actions.settlementName.set('Our outpost');
    fixture.componentInstance.actions.commit();
    fixture.detectChanges();
    expect(host.querySelector('.colonization-panel__project')?.textContent).toContain('Our outpost');
    expect(host.querySelector('.colonization-panel__commitment')?.textContent).toContain('Colony establishment');
    expect(host.querySelector('app-colonization-action-form')).toBeNull();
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
    expect(table?.querySelector('caption')?.textContent).toContain('Arcadia Planitia');
    const projectionButton = host.querySelector('.projection-selector__timeline button');
    expect(projectionButton?.getAttribute('role')).toBeNull();
    expect(projectionButton?.hasAttribute('aria-pressed')).toBe(true);
    const disclosures = [...host.querySelectorAll<HTMLDetailsElement>('.colonization-panel__secondary')];
    expect(disclosures).toHaveLength(4);
    expect(disclosures.every((details) => !details.open)).toBe(true);
    expect(disclosures[1]?.querySelector('app-colonization-prepared-panel')).not.toBeNull();
    expect(disclosures[2]?.querySelector('app-colonization-output')).not.toBeNull();
    expect(disclosures[3]?.querySelector('app-settlement-history')).not.toBeNull();
    const summary = disclosures[0]?.querySelector('summary');
    summary?.focus();
    expect(document.activeElement).toBe(summary);
    summary?.click();
    expect(disclosures[0]?.open).toBe(true);
  });

  it('resets irreversible confirmation only when city identity changes', () => {
    configureColonizationTest('venus');
    const first = seedSettlement('venus', { developmentStage: 'established',
      completedDevelopmentInvestments: 1, cloudSettlementState: 'decision_required' });
    const second = seedSettlement('venus', { id: 'second', name: 'Second city',
      developmentStage: 'established', completedDevelopmentInvestments: 1 });
    const ui = TestBed.inject(ColonizationUiStateService);
    ui.selectSettlement('venus', first.id);
    const fixture = mountColonizationPanel('venus'), host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.colonization-settlement-detail__buoyancy')).not.toBeNull();
    expect(host.querySelector<HTMLDetailsElement>('.colonization-settlement-detail__future')?.open).toBe(true);
    const transition = fixture.debugElement.query(By.directive(VenusTransitionPanelComponent))
      .componentInstance as VenusTransitionPanelComponent;
    transition.selectPath('remain_aloft');
    transition.plan();
    fixture.detectChanges();
    transition.requestConfirmation();
    fixture.detectChanges();
    expect(host.querySelector('app-confirm-dialog')).not.toBeNull();
    TestBed.inject(GameStateService).setColonizationSettlementPopulation('venus', first.id, 130_000);
    fixture.detectChanges();
    expect(transition.confirmationOpen()).toBe(true);
    ui.selectSettlement('venus', second.id);
    fixture.detectChanges();
    expect(host.querySelector('app-confirm-dialog')).toBeNull();
    expect(transition.confirmationOpen()).toBe(false);
  });
});