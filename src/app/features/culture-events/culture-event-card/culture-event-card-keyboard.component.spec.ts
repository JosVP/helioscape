import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { makeChoice, makeEvent, setup } from './culture-event-card.spec-helpers';

describe('CultureEventCardComponent keyboard', () => {
  beforeEach(() => TestBed.resetTestingModule());
  it.each(['Enter', ' '])('closes visible event without choices on %s', (key) => {
    const { component, fakeSvc } = setup(makeEvent());
    component.confirmLocked.set(false);
    component.onKeyDown(new KeyboardEvent('keydown', { key }));
    expect(fakeSvc.closeCurrentEvent).toHaveBeenCalledOnce();
  });
  it('does nothing on Enter when event is not visible', () => {
    const { component, fakeSvc } = setup(null);
    component.onKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(fakeSvc.closeCurrentEvent).not.toHaveBeenCalled();
  });
  it('still handles Enter while game is paused for a culture event', () => {
    const { component, fakeSvc, isPausedSignal } = setup(makeEvent());
    component.confirmLocked.set(false);
    isPausedSignal.set(true);
    component.onKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(fakeSvc.closeCurrentEvent).toHaveBeenCalledOnce();
  });
  it('advances focusedChoiceIndex on Tab', () => {
    const { component } = setup(makeEvent({ choices: [makeChoice(), { ...makeChoice(), id: 'c2' }] }));
    expect(component.focusedChoiceIndex()).toBe(0);
    component.onKeyDown(new KeyboardEvent('keydown', { key: 'Tab' }));
    expect(component.focusedChoiceIndex()).toBe(1);
  });
  it('wraps focusedChoiceIndex back to 0 after last choice', () => {
    const { component } = setup(makeEvent({ choices: [makeChoice(), { ...makeChoice(), id: 'c2' }] }));
    component.onKeyDown(new KeyboardEvent('keydown', { key: 'Tab' }));
    component.onKeyDown(new KeyboardEvent('keydown', { key: 'Tab' }));
    expect(component.focusedChoiceIndex()).toBe(0);
  });
  it('does not advance when only one choice', () => {
    const { component } = setup(makeEvent({ choices: [makeChoice()] }));
    component.onKeyDown(new KeyboardEvent('keydown', { key: 'Tab' }));
    expect(component.focusedChoiceIndex()).toBe(0);
  });
  it('calls applyChoice with the focused choice on Enter', () => {
    const first = makeChoice('naturalist');
    const second = { ...makeChoice('architect'), id: 'c2', label: 'Build' };
    const { component, fakeSvc } = setup(makeEvent({ choices: [first, second] }));
    component.confirmLocked.set(false);
    component.onKeyDown(new KeyboardEvent('keydown', { key: 'Tab' }));
    component.onKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(fakeSvc.applyChoice).toHaveBeenCalledWith(second, fakeSvc.currentAction());
  });
  it('resets to 0 when new event arrives after Tab navigation', () => {
    const choices = [makeChoice(), { ...makeChoice(), id: 'c2' }];
    const { component, fakeSvc } = setup(makeEvent({ choices }));
    component.onKeyDown(new KeyboardEvent('keydown', { key: 'Tab' }));
    expect(component.focusedChoiceIndex()).toBe(1);
    fakeSvc._setEvent(makeEvent({ id: 'ce_new', choices }));
    TestBed.flushEffects();
    expect(component.focusedChoiceIndex()).toBe(0);
  });
});