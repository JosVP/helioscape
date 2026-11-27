import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { SettingsService } from '@app/core/services/settings.service';
import { DebugService } from '@app/core/services/debug.service';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';
import { configureColonizationTest, mountColonizationPanel, seedSettlement,
  setAvailableSettlers } from './colonization-panel.spec-helpers';

describe('shared founding and development form', () => {
  for (const planetId of ['mars', 'venus'] as const) {
    it(`uses one actual form before and after ${planetId} founding and returns through New`, () => {
      configureColonizationTest(planetId);
      const ui = TestBed.inject(ColonizationUiStateService);
      if (planetId === 'mars') ui.selectRegion('mars', 'mars_elysium');
      const fixture = mountColonizationPanel(planetId), host = fixture.nativeElement as HTMLElement;
      expect(host.querySelectorAll('app-colonization-action-form')).toHaveLength(1);
      expect(host.querySelector('#surface-settlement-name')).not.toBeNull();
      expect(host.querySelectorAll('.colonization-action-form__presets button')).toHaveLength(3);
      const city = seedSettlement(planetId);
      ui.selectSettlement(planetId, city.id);
      fixture.detectChanges();
      expect(host.querySelectorAll('app-colonization-action-form')).toHaveLength(1);
      expect(host.querySelector('#surface-settlement-name')).toBeNull();
      const presets = host.querySelectorAll<HTMLButtonElement>('.colonization-action-form__presets button');
      expect(presets).toHaveLength(3);
      presets[2]?.click();
      fixture.detectChanges();
      expect(presets[2]?.getAttribute('aria-pressed')).toBe('true');
      expect(fixture.componentInstance.actions.presetId()).toBe('accelerated');
      expect(host.querySelectorAll('app-earth-launch-status')).toHaveLength(1);
      host.querySelector<HTMLButtonElement>('.colonization-panel__new')?.click();
      fixture.detectChanges();
      expect(ui.selectedSettlementId()).toBeNull();
      expect(ui.selectedRegionId()).toBeNull();
      if (planetId === 'mars') {
        expect(host.querySelector('[aria-label="Available Mars regions"]')).not.toBeNull();
        ui.selectRegion('mars', 'mars_arcadia');
        fixture.detectChanges();
      }
      expect(host.querySelector('#surface-settlement-name')).not.toBeNull();
    });

    it(`renders valid zero-settler ${planetId} range bounds and keeps launch status outside forms`, () => {
      configureColonizationTest(planetId);
      if (planetId === 'mars') TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
      setAvailableSettlers(planetId, 0);
      const fixture = mountColonizationPanel(planetId), host = fixture.nativeElement as HTMLElement;
      const range = host.querySelector<HTMLInputElement>('input[type="range"]');
      expect(range?.min).toBe('0');
      expect(range?.max).toBe('0');
      expect(range?.value).toBe('0');
      expect(host.querySelector<HTMLButtonElement>('.colonization-action-form__action')?.disabled).toBe(true);
      expect(host.querySelector('app-colonization-action-form app-earth-launch-status')).toBeNull();
      expect(host.textContent).toContain('Next launch from Earth');
      TestBed.inject(GameStateService).unlockTech('earth_fusion_drives');
      fixture.detectChanges();
      expect(host.textContent).not.toContain('Next launch from Earth');
      TestBed.inject(DebugService).setDebugEnabled(true);
      fixture.detectChanges();
      expect(host.querySelector<HTMLDetailsElement>('.colonization-debug')?.open).toBe(false);
      TestBed.inject(DebugService).setDebugEnabled(false);
    });

    it(`represents a clamped ${planetId} settler remainder without range snapping`, () => {
      configureColonizationTest(planetId);
      if (planetId === 'mars') TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
      const fixture = mountColonizationPanel(planetId), actions = fixture.componentInstance.actions;
      actions.setAllocation(30_000);
      setAvailableSettlers(planetId, 15_001);
      fixture.detectChanges();
      const range = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[type="range"]');
      expect(range?.value).toBe('15001');
      expect(actions.allocation()).toBe(15_001);
      expect(range?.step).toBe('1');
    });

    it(`restores feasible ${planetId} founding bounds after settlers arrive without resetting edits`, () => {
      configureColonizationTest(planetId);
      if (planetId === 'mars') TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
      setAvailableSettlers(planetId, 0);
      const fixture = mountColonizationPanel(planetId), actions = fixture.componentInstance.actions;
      actions.settlementName.set('Our preserved draft');
      actions.selectPreset('accelerated');
      setAvailableSettlers(planetId, 50_000);
      fixture.detectChanges();
      const range = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[type="range"]');
      expect(Number(range?.value)).toBe(actions.allocation());
      expect(actions.allocation()).toBe(actions.minimumAllocation());
      expect(actions.quote()?.isValid).toBe(true);
      expect(actions.settlementName()).toBe('Our preserved draft');
      expect(actions.presetId()).toBe('accelerated');
    });
  }

  it('keeps the Venus founding draft while other component projects complete', () => {
    configureColonizationTest('venus');
    const fixture = mountColonizationPanel('venus'), actions = fixture.componentInstance.actions;
    const cloud = TestBed.inject(VenusCloudSettlementService), gameState = TestBed.inject(GameStateService);
    actions.settlementName.set('Unfinished name');
    actions.setAllocation(30_000);
    actions.selectPreset('accelerated');
    cloud.start({ name: 'Another city', settlers: 10_000, investmentPresetId: 'basic' });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.colonization-panel__project')?.textContent).toContain('0 / 3 components arrived');
    const project = cloud.projects()[0];
    if (!project) throw new Error('Expected project');
    project.requiredComponentIds.forEach((id) => gameState.completeVenusCloudSettlementComponent(project.id, id, 2050));
    fixture.detectChanges();
    expect(actions.settlementName()).toBe('Unfinished name');
    expect(actions.allocation()).toBe(30_000);
    expect(actions.presetId()).toBe('accelerated');
    expect(host.querySelector('.colonization-panel__settlements')?.textContent).toContain('Another city');
    expect(host.querySelector('app-colonization-action-form')).not.toBeNull();
  });

  it('shows investment ETA and structured commitment results without changing the quote', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const fixture = mountColonizationPanel('mars'), host = fixture.nativeElement as HTMLElement;
    const quote = fixture.componentInstance.actions.quote();
    expect(host.querySelectorAll('.colonization-action-form__preset-eta')).toHaveLength(3);
    expect(host.querySelector('.colonization-action-form__preview dl')?.textContent)
      .toContain(`completes in year ${quote?.completionYear}`);
    expect(host.querySelector('.colonization-action-form__preview dl')?.textContent)
      .toContain(`${quote?.durationYears} years`);
    expect(host.querySelector<HTMLButtonElement>('.colonization-action-form__action')?.disabled).toBe(false);
  });

  it('shows distinct Venus preset ETAs and commits the fabrication duration actually quoted', () => {
    configureColonizationTest('venus');
    const fixture = mountColonizationPanel('venus'), host = fixture.nativeElement as HTMLElement;
    const actions = fixture.componentInstance.actions, gameState = TestBed.inject(GameStateService);
    expect([...host.querySelectorAll('.colonization-action-form__preset-eta')]
      .map((item) => item.textContent?.trim())).toEqual(['11 years', '8 years', '5 years']);
    const buttons = host.querySelectorAll<HTMLButtonElement>('.colonization-action-form__presets button');
    for (const [index, duration] of [11, 8, 5].entries()) {
      buttons[index]?.click();
      fixture.detectChanges();
      expect(actions.quote()?.durationYears).toBe(duration);
      expect(host.querySelector('.colonization-action-form__preview')?.textContent)
        .toContain(`completes in year ${gameState.gameYear() + duration}`);
    }
    const quote = actions.quote();
    host.querySelector<HTMLButtonElement>('.colonization-action-form__action')?.click();
    fixture.detectChanges();
    expect(gameState.mercuryBuildQueue().map((entry) => entry.totalYears)).toEqual([1, 1, 2]);
    expect(fixture.componentInstance.state.cloudProjects()[0]?.completionYear).toBe(quote?.completionYear);
    expect(host.querySelector('.colonization-panel__project')?.textContent)
      .toContain(String(quote?.completionYear));
  });

  it('inherits the player text-size setting through a presentation-only custom property', () => {
    configureColonizationTest('venus');
    const settings = TestBed.inject(SettingsService), initial = settings.textSizeMultiplier();
    const fixture = mountColonizationPanel('venus'), host = fixture.nativeElement as HTMLElement;
    try {
      settings.set('textSizeMultiplier', 1.25);
      fixture.detectChanges();
      expect(host.style.getPropertyValue('--colonization-text-scale')).toBe('1.25');
    } finally { settings.set('textSizeMultiplier', initial); }
  });
});