import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { configureColonizationTest, findColonizationButton, mountColonizationPanel }
  from './colonization-panel.spec-helpers';

describe('Venus cloud founding controls', () => {
  it('funds one project and reserves its passengers through the live panel', () => {
    configureColonizationTest('venus');
    const game = TestBed.inject(GameStateService);
    const fixture = mountColonizationPanel('venus');
    const form = fixture.nativeElement.querySelector('app-venus-cloud-founding') as HTMLElement;
    const fund = findColonizationButton(form, 'fund our cloud project');
    expect(fund.disabled).toBe(true);

    findColonizationButton(form, 'northern cloud site').click();
    fixture.detectChanges();
    const cards = [...form.querySelectorAll<HTMLButtonElement>('.settlement-focus-cards button')];
    expect(cards).toHaveLength(2);
    expect(cards.map(card => card.querySelector('img')?.getAttribute('src')))
      .toEqual(['/assets/ai/svg/colonization/focus-agriculture.svg', '/assets/ai/svg/colonization/focus-city.svg']);
    findColonizationButton(form, 'city').click();
    fixture.detectChanges();
    expect(cards[1]?.getAttribute('aria-pressed')).toBe('true');
    expect(form.textContent).toContain('Components paid now');
    expect(form.textContent).toContain('Passenger support reserved');
    expect(fund.disabled).toBe(false);
    fund.click();
    fixture.detectChanges();

    const state = game.colonization();
    expect(Object.values(state.venus.cloudSettlementProjects)).toHaveLength(1);
    expect(state.earthSettlerPool.allocations).toHaveLength(1);
    expect(fund.disabled).toBe(true);
    fund.click();
    expect(Object.values(game.colonization().venus.cloudSettlementProjects)).toHaveLength(1);
  });

  it('does not fund a project when Mercury cannot afford it', () => {
    configureColonizationTest('venus');
    const game = TestBed.inject(GameStateService);
    const stock = game.mercuryResources();
    game.updateMercuryResources({ commonOre: -stock.commonOre, rareMetals: -stock.rareMetals,
      polarVolatiles: -stock.polarVolatiles });
    const fixture = mountColonizationPanel('venus');
    const form = fixture.nativeElement.querySelector('app-venus-cloud-founding') as HTMLElement;
    findColonizationButton(form, 'northern cloud site').click();
    fixture.detectChanges();
    findColonizationButton(form, 'city').click();
    fixture.detectChanges();
    expect(findColonizationButton(form, 'fund our cloud project').disabled).toBe(true);
    expect(Object.values(game.colonization().venus.cloudSettlementProjects)).toHaveLength(0);
  });
});
