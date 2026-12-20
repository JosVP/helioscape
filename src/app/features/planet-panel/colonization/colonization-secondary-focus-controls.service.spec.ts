import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { ColonizationSecondaryFocusControlsService } from './colonization-secondary-focus-controls.service';
import { configureColonizationTest, mountColonizationPanel, seedOrdinarySettlement, seedSettlement } from './colonization-panel.spec-helpers';

describe('colonization secondary-focus controls', () => {
  it('explains the Developed gate before offering activation', () => {
    configureColonizationTest('mars');
    const settlement = seedOrdinarySettlement('mars');
    TestBed.inject(ColonizationUiStateService).selectSettlement('mars', settlement.id);
    const fixture = mountColonizationPanel('mars');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.colonization-settlement-detail__secondary-focus')
      ?.textContent).toContain('We reach Developed');
    expect(fixture.nativeElement.querySelector('button[disabled]')).toBeNull();
  });

  it('shows a funded quote and applies the selected focus once', () => {
    configureColonizationTest('mars');
    const seeded = seedOrdinarySettlement('mars', { population: 10_000_000 });
    TestBed.inject(ColonizationUiStateService).selectSettlement('mars', seeded.id);
    const gameState = TestBed.inject(GameStateService);
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, mars: { ...state.mars,
      reserves: { food: 0, minerals: 0, components: 0 } } });
    gameState.updateMercuryResources({ commonOre: 1_000_000_000,
      rareMetals: 1_000_000_000, polarVolatiles: 1_000_000_000 });
    const resourcesBefore = gameState.mercuryResources();
    const fixture = mountColonizationPanel('mars');
    const controls = fixture.debugElement.injector.get(ColonizationSecondaryFocusControlsService);
    fixture.detectChanges();

    const option = controls.options()[0];
    expect(option?.canActivate).toBe(true);
    expect(fixture.nativeElement.querySelector('.colonization-settlement-detail__focus-cost')).not.toBeNull();
    if (!option) throw new Error('Expected an eligible secondary focus');
    controls.activate(option.definition.id);
    fixture.detectChanges();
    const settlement = gameState.colonization().mars.settlements['mars_city'];
    expect(settlement?.kind).toBe('ordinary');
    if (settlement?.kind !== 'ordinary') throw new Error('Expected ordinary settlement');
    expect(settlement.secondaryFocus?.focus).toBe(option.definition.id);
    expect(controls.options()).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain(option.definition.label);
    const paidResources = gameState.mercuryResources();
    expect(paidResources.commonOre).toBe(resourcesBefore.commonOre - option.quote.mercuryCost.commonOre);
    expect(paidResources.rareMetals).toBe(resourcesBefore.rareMetals - option.quote.mercuryCost.rareMetals);
    expect(paidResources.polarVolatiles).toBe(resourcesBefore.polarVolatiles - option.quote.mercuryCost.polarVolatiles);
    controls.activate(option.definition.id);
    expect(gameState.mercuryResources()).toEqual(paidResources);
  });

  it('shows the quote but blocks activation when Mercury cannot cover it', () => {
    configureColonizationTest('mars');
    const settlement = seedOrdinarySettlement('mars', { population: 10_000_000 });
    TestBed.inject(ColonizationUiStateService).selectSettlement('mars', settlement.id);
    const gameState = TestBed.inject(GameStateService);
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, mars: { ...state.mars,
      reserves: { food: 0, minerals: 0, components: 0 } } });
    const resources = gameState.mercuryResources();
    gameState.updateMercuryResources({ commonOre: -resources.commonOre,
      rareMetals: -resources.rareMetals, polarVolatiles: -resources.polarVolatiles });
    expect(TestBed.inject(ColonizationService)
      .evaluateSecondaryFocusActivation('mars', settlement.id, 'city')).toMatchObject({
      status: 'rejected', reason: 'insufficient_mercury_resources',
    });
    const fixture = mountColonizationPanel('mars');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.colonization-settlement-detail__focus-cost')).not.toBeNull();
    const unavailableButton = host.querySelector<HTMLButtonElement>(
      '.colonization-settlement-detail__secondary-focus button:disabled');
    expect(unavailableButton?.textContent).toContain('Activate');
    expect(gameState.colonization().mars.settlements['mars_city']).toMatchObject({ secondaryFocus: null });
  });

  it('never offers ordinary secondary focus for a cloud settlement', () => {
    configureColonizationTest('venus');
    const settlement = seedSettlement('venus');
    TestBed.inject(ColonizationUiStateService).selectSettlement('venus', settlement.id);
    const fixture = mountColonizationPanel('venus');

    expect(fixture.nativeElement.querySelector('.colonization-settlement-detail__secondary-focus')).toBeNull();
  });
});
