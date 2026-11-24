import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { makeChoice, makeEvent, setup } from './culture-event-card.spec-helpers';
import { DataService } from '@app/core/services/data.service';

describe('CultureEventCardComponent', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DataService, useValue: {} }] });
  });
  describe('visibility', () => {
    it.each([false, true])('has visible class exactly when event is active: %s', (visible) => {
      const { fixture } = setup(visible ? makeEvent() : null);
      const overlay = (fixture.nativeElement as HTMLElement).querySelector('.card-overlay');
      expect(overlay).not.toBeNull();
      expect(overlay?.classList.contains('card-overlay--visible')).toBe(visible);
    });
  });
  describe('continue button', () => {
    it('renders a Continue button when event has no choices', () => {
      const { fixture } = setup(makeEvent());
      const button = (fixture.nativeElement as HTMLElement).querySelector('.card-overlay__btn--continue');
      expect(button).not.toBeNull();
      expect(button?.textContent?.trim()).toBe('Continue');
    });
    it('does not render choice buttons when choices array is empty', () => {
      const { fixture } = setup(makeEvent());
      expect((fixture.nativeElement as HTMLElement).querySelectorAll(
        '.card-overlay__btn:not(.card-overlay__btn--continue)')).toHaveLength(0);
    });
    it('calls closeCurrentEvent when Continue is clicked', () => {
      const { fixture, fakeSvc, component } = setup(makeEvent());
      component.confirmLocked.set(false);
      fixture.detectChanges();
      const button = (fixture.nativeElement as HTMLElement)
        .querySelector<HTMLButtonElement>('.card-overlay__btn--continue');
      expect(button).not.toBeNull();
      button?.click();
      expect(fakeSvc.closeCurrentEvent).toHaveBeenCalledOnce();
    });
    it('still closes the event while the game is paused for a culture event', () => {
      const { component, fakeSvc, isPausedSignal } = setup(makeEvent());
      isPausedSignal.set(true);
      component.onContinue(fakeSvc.currentAction());
      expect(fakeSvc.closeCurrentEvent).toHaveBeenCalledOnce();
    });
  });
  describe('choice buttons', () => {
    it('renders one button per choice when choices are present', () => {
      const choices = [makeChoice('naturalist'), { ...makeChoice('architect'), id: 'c2', label: 'Build' }];
      const { fixture } = setup(makeEvent({ choices }));
      expect((fixture.nativeElement as HTMLElement).querySelectorAll(
        '.card-overlay__btn:not(.card-overlay__btn--continue)')).toHaveLength(2);
    });
    it('does not render Continue button when choices are present', () => {
      const { fixture } = setup(makeEvent({ choices: [makeChoice()] }));
      expect((fixture.nativeElement as HTMLElement)
        .querySelector('.card-overlay__btn--continue')).toBeNull();
    });
    it('calls applyChoice with the clicked choice', () => {
      const choice = makeChoice('naturalist');
      const { fixture, fakeSvc, component } = setup(makeEvent({ choices: [choice] }));
      component.confirmLocked.set(false);
      fixture.detectChanges();
      const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.card-overlay__btn');
      expect(button).not.toBeNull();
      button?.click();
      expect(fakeSvc.applyChoice).toHaveBeenCalledWith(choice, fakeSvc.currentAction());
    });
    it('still applies choices while the game is paused for a culture event', () => {
      const choice = makeChoice('naturalist');
      const { component, fakeSvc, isPausedSignal } = setup(makeEvent({ choices: [choice] }));
      isPausedSignal.set(true);
      component.onChoice(choice, fakeSvc.currentAction());
      expect(fakeSvc.applyChoice).toHaveBeenCalledWith(choice, fakeSvc.currentAction());
    });
  });
  it('splits narratorText on double newline into separate paragraphs', () => {
    const { fixture } = setup(makeEvent({ narratorText: 'Para one.\n\nPara two.' }));
    const paragraphs = (fixture.nativeElement as HTMLElement).querySelectorAll('.card-overlay__narrator p');
    expect(paragraphs).toHaveLength(2);
    expect(Array.from(paragraphs, (paragraph) => paragraph.textContent?.trim()))
      .toEqual(['Para one.', 'Para two.']);
  });
});
