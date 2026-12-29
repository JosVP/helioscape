import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { setupSettlerTransportTest as setup } from './settler-transport.spec-helpers';

describe('Settler transport founding controls', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('requires explicit name, permitted focus and preset for an ordinary founding target', () => {
    const t = setup();
    t.selected.set(null); t.fixture.detectChanges();
    expect(t.component.target()).toBeNull();
    const cards = [...t.host.querySelectorAll<HTMLButtonElement>('.settlement-focus-cards button')];
    expect(cards).toHaveLength(3);
    expect(cards[0]?.querySelector('img')?.getAttribute('src'))
      .toBe('/assets/ai/svg/colonization/focus-agriculture.svg');
    cards[0]?.click(); t.fixture.detectChanges();
    expect(t.component.focus()).toBe('agriculture');
    expect(cards[0]?.getAttribute('aria-pressed')).toBe('true');
    t.component.name.set('Our foothold');
    expect(t.component.target()).toBeNull();
    t.component.preset.set('standard');
    t.component.reserve();
    t.fixture.detectChanges();
    expect(t.transport.commit).not.toHaveBeenCalled();
    const back = t.host.querySelector<HTMLButtonElement>('.confirm-dialog__button--cancel');
    if (!back) throw new Error('Expected Back button');
    back.click();
    expect(t.component.name()).toBe('Our foothold');
    expect(t.component.focus()).toBe('agriculture');
    expect(t.component.preset()).toBe('standard');
    expect(t.transport.commit).not.toHaveBeenCalled();
    t.component.reserve();
    t.fixture.detectChanges();
    const confirm = t.host.querySelector<HTMLButtonElement>('.confirm-dialog__button--confirm');
    if (!confirm) throw new Error('Expected Confirm button');
    confirm.click();
    expect(t.transport.commit.mock.calls[0]?.[1]).toMatchObject({
      kind: 'ordinary_founding', regionId: 'b', environment: 'surface', settlementName: 'Our foothold',
      primaryFocus: 'agriculture', investmentPresetId: 'standard',
      projectId: expect.any(String), settlementId: expect.any(String),
    });
  });

  it('lets Venus founders choose a safe local environment independent of the current regional projection', () => {
    const t = setup();
    t.planetId.set('venus'); t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('Aphrodite Reach'); t.component.focus.set('agriculture');
    t.component.preset.set('standard');

    expect(t.component.environment()).toBe('surface');
    expect(t.host.textContent).toContain('Our Venus landing environment');
    t.component.selectedEnvironment.set('underwater');
    expect(t.component.environment()).toBe('underwater');
    expect(t.component.target()).toMatchObject({
      kind: 'ordinary_founding', regionId: 'b', environment: 'underwater',
    });
    expect(t.colonization.getVenusLandingEligibility).toHaveBeenCalledWith('b', 'underwater');
  });

  it('removes ineligible focus cards when the landing environment changes', () => {
    const t = setup();
    t.planetId.set('venus'); t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('Aphrodite Reach'); t.component.preset.set('standard');
    t.component.focus.set('mining');
    expect(t.component.target()?.kind).toBe('ordinary_founding');
    t.component.selectedEnvironment.set('underwater'); t.fixture.detectChanges();
    const cards = [...t.host.querySelectorAll<HTMLButtonElement>('.settlement-focus-cards button')];
    expect(cards).toHaveLength(2);
    expect(cards.every(card => !card.textContent?.includes('Mining Facility'))).toBe(true);
    expect(t.component.target()).toBeNull();
  });

  it('rejects a changed founding draft at confirmation without reserving settlers', () => {
    const t = setup();
    t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('Our foothold'); t.component.focus.set('agriculture');
    t.component.preset.set('standard'); t.component.reserve();
    t.component.focus.set('city'); t.component.confirmFounding();
    expect(t.transport.commit).not.toHaveBeenCalled();
    expect(t.component.status()).toContain('draft or quote changed');
    expect(t.component.name()).toBe('Our foothold');
  });
});
