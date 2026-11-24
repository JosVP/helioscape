import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { makeChoice, makeEvent, setup } from './culture-event-card.spec-helpers';

describe('culture card occurrence action bindings', () => {
  afterEach(() => TestBed.resetTestingModule());

  it.each([false, true])('binds rendered choice=%s to its own occurrence and revision', (hasChoice) => {
    const choice = makeChoice();
    const { fixture, component, fakeSvc } = setup(makeEvent({ choices: hasChoice ? [choice] : [] }));
    const aurora = { occurrenceId: 'Aurora', timelineRevision: 1 };
    fakeSvc._setAction(aurora);
    fixture.detectChanges();
    component.confirmLocked.set(false);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.card-overlay__btn');
    if (!button) throw new Error('Missing culture action');
    fakeSvc._setAction({ occurrenceId: 'Borealis', timelineRevision: 2 });
    // Signals changed, but the old rendered action must not acquire replacement identity.
    button.click();
    if (hasChoice) expect(fakeSvc.applyChoice).toHaveBeenCalledWith(choice, aurora);
    else expect(fakeSvc.closeCurrentEvent).toHaveBeenCalledWith(aurora);
  });

  it('relocks and resets selection when another occurrence shares the same template', () => {
    const choices = [makeChoice(), { ...makeChoice(), id: 'second' }];
    const { fixture, component, fakeSvc } = setup(makeEvent({ choices }));
    component.confirmLocked.set(false);
    component.onKeyDown(new KeyboardEvent('keydown', { key: 'Tab' }));
    expect(component.focusedChoiceIndex()).toBe(1);
    fakeSvc._setAction({ occurrenceId: 'Borealis', timelineRevision: 0 });
    fixture.detectChanges();
    expect(component.focusedChoiceIndex()).toBe(0);
    expect(component.confirmLocked()).toBe(true);
  });
});