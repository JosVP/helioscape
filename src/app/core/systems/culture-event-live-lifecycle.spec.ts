import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { currentAction } from './culture-event.service.spec-helpers';
import { entry, request, setup } from './culture-event-live.spec-fixtures';

describe('culture live identity and reentrant callbacks', () => {
  afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); });

  it('displays modal events added directly to the durable queue', () => {
    const { state, connect } = setup({ choices: [], presentation: 'modal', pauseGame: false });
    const service = connect();
    TestBed.tick();
    state.addToEventQueue(entry('Europa'));
    TestBed.tick();
    expect(service.currentOccurrence()?.occurrenceId).toBe(request('Europa').occurrenceId);
  });

  it('rejects old-timeline choice and Continue even when the same occurrence is loaded again', () => {
    const { state, connect, template } = setup();
    const service = connect();
    state.addToEventQueue(entry('Aurora'));
    service.showEvent(request('Aurora').occurrenceId);
    const stale = currentAction(service);
    state.hydrate(state.serialise());
    service.showEvent(request('Aurora').occurrenceId);
    service.applyChoice(template.choices[0], stale);
    service.closeCurrentEvent(stale);
    expect(state.naturalistCount()).toBe(0);
    expect(state.cultureEventQueue()).toHaveLength(1);
    expect(state.cultureEventHistory()[0].resolved).toBe(false);
  });

  it('rejects stale Continue for the next settlement sharing its template', () => {
    const { state, connect } = setup({ choices: [] });
    const service = connect();
    state.addToEventQueue(entry('Aurora'));
    state.addToEventQueue(entry('Borealis'));
    service.showEvent(request('Aurora').occurrenceId);
    const stale = currentAction(service);
    service.closeCurrentEvent(stale);
    service.showEvent(request('Borealis').occurrenceId);
    service.closeCurrentEvent(stale);
    expect(service.currentOccurrence()?.occurrenceId).toBe(request('Borealis').occurrenceId);
    expect(state.cultureEventQueue()).toHaveLength(1);
  });

  it.each([
    ['tag', 'hydrate'], ['state', 'hydrate'], ['terraforming', 'hydrate'],
    ['tag', 'priority'], ['state', 'priority'], ['terraforming', 'priority'],
  ] as const)('preserves replacement after %s callback with %s reentry', (callback, mode) => {
    const eventId = callback === 'terraforming' ? 'ce_venus_launch_window' : 'ce_shared';
    const { state, connect, template, terraforming, gameLoop } = setup({ id: eventId, pauseGame: true,
      choices: [{ id: callback === 'terraforming' ? 'ce_vlw_pass' : 'celebrate', label: 'Remember',
        tag: 'naturalist', effects: [{ type: 'set_venus_spin', value: 'wild' }, { type: 'set_venus_spin', value: 'europa_impact' }] }] });
    const service = connect();
    const replacement = { ...entry('Borealis', eventId), priority: mode === 'priority' };
    const reenter = (): void => {
      if (mode === 'hydrate') {
        state.hydrate({ ...currentSaveFixture(), cultureEventQueue: [replacement] });
        service.showEvent(replacement.occurrenceId);
      } else service.queueOccurrence(replacement);
    };
    const spin = vi.spyOn(state, 'setVenusOpeningDecision');
    if (callback === 'tag') vi.spyOn(state, 'incrementNaturalist').mockImplementationOnce(reenter);
    if (callback === 'state') spin.mockImplementationOnce(reenter);
    if (callback === 'terraforming') terraforming.commitVenusOpeningDecision.mockImplementationOnce(reenter);
    state.addToEventQueue(entry('Aurora', eventId));
    service.showEvent(request('Aurora', eventId).occurrenceId);
    service.applyChoice(template.choices[0], currentAction(service));
    expect(service.currentOccurrence()?.occurrenceId).toBe(replacement.occurrenceId);
    expect(state.cultureEventQueue().map(item => [item.occurrenceId, item.context, item.priority]))
      .toEqual([[replacement.occurrenceId, replacement.context, replacement.priority]]);
    expect(state.cultureEventHistory().at(-1)?.resolved).toBe(false);
    expect(gameLoop.scheduleRealTimeTask).not.toHaveBeenCalled();
    expect(spin).toHaveBeenCalledTimes(callback === 'state' ? 1 : 0);
  });

  it('guards completion-state callback hydration before retiring a replacement card', () => {
    const { state, connect, template, gameLoop } = setup();
    const service = connect();
    const complete = state.completeCultureEvent.bind(state);
    vi.spyOn(state, 'completeCultureEvent').mockImplementationOnce(id => {
      const result = complete(id);
      state.hydrate({ ...currentSaveFixture(), cultureEventQueue: [entry('Borealis')] });
      service.showEvent(request('Borealis').occurrenceId);
      return result;
    });
    state.addToEventQueue(entry('Aurora'));
    service.showEvent(request('Aurora').occurrenceId);
    service.applyChoice(template.choices[0], currentAction(service));
    expect(service.currentOccurrence()?.occurrenceId).toBe(request('Borealis').occurrenceId);
    expect(state.naturalistCount()).toBe(0);
    expect(state.cultureEventQueue()).toHaveLength(1);
    expect(gameLoop.scheduleRealTimeTask).not.toHaveBeenCalled();
  });

  it('retires before tag reentry and preserves a priority replacement without later effects', () => {
    const { state, connect, template, gameLoop } = setup({ pauseGame: true,
      choices: [{ id: 'celebrate', label: 'Remember', tag: 'naturalist',
        effects: [{ type: 'set_venus_spin', value: 'wild' }] }] });
    const service = connect();
    const spin = vi.spyOn(state, 'setVenusOpeningDecision');
    vi.spyOn(state, 'incrementNaturalist').mockImplementationOnce(() => {
      expect(service.currentOccurrence()).toBeNull();
      service.queueOccurrence({ ...request('Borealis'), priority: true });
    });
    state.addToEventQueue(entry('Aurora'));
    service.showEvent(request('Aurora').occurrenceId);
    service.applyChoice(template.choices[0], currentAction(service));
    expect(service.currentOccurrence()?.occurrenceId).toBe(request('Borealis').occurrenceId);
    expect(spin).not.toHaveBeenCalled();
    expect(gameLoop.scheduleRealTimeTask).not.toHaveBeenCalled();
    expect(state.cultureEventHistory().map(item => item.resolved)).toEqual([true, false]);
    expect(gameLoop.resumeFor).toHaveBeenCalledOnce();
    expect(gameLoop.pauseFor).toHaveBeenCalledTimes(2);
  });

  it('stops finishing after reveal hydrates and displays the same-template replacement', () => {
    const eventId = 'ce_venus_europa_impact';
    const { state, connect, terraforming, gameLoop } = setup({ id: eventId, choices: [], pauseGame: true });
    const service = connect();
    terraforming.unlockVenusCoolingAfterEuropaImpactReveal.mockImplementationOnce(() => {
      state.hydrate({ ...currentSaveFixture(), cultureEventQueue: [entry('Borealis', eventId)] });
      service.showEvent(request('Borealis', eventId).occurrenceId);
    });
    state.addToEventQueue(entry('Aurora', eventId));
    service.showEvent(request('Aurora', eventId).occurrenceId);
    service.closeCurrentEvent(currentAction(service));
    expect(service.currentOccurrence()?.occurrenceId).toBe(request('Borealis', eventId).occurrenceId);
    expect(gameLoop.scheduleRealTimeTask).not.toHaveBeenCalled();
  });

  it.each(['hydrate', 'priority', 'close'] as const)('suppresses stale display audio after bus %s reentry', (mode) => {
    const { state, connect, bus, audio } = setup();
    const service = connect();
    const subscription = bus.cultureEventTriggered$.subscribe(() => {
      subscription.unsubscribe();
      if (mode === 'hydrate') state.hydrate(currentSaveFixture());
      if (mode === 'priority') service.queueOccurrence({ ...request('Borealis'), priority: true });
      if (mode === 'close') service.closeCurrentEvent(currentAction(service));
    });
    state.addToEventQueue(entry('Aurora'));
    service.showEvent(request('Aurora').occurrenceId);
    expect(audio.playSfx).toHaveBeenCalledTimes(mode === 'priority' ? 1 : 0);
  });
});