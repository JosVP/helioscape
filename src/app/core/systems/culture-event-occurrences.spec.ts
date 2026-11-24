import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentAction } from './culture-event.service.spec-helpers';
import { entry, request, setup } from './culture-event-live.spec-fixtures';

describe('durable settlement culture occurrences with real root state', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('saves two same-template settlements, reloads and resolves each once without mixing context', () => {
    const { state, connect, template } = setup();
    const service = connect();
    state.addToEventQueue(entry('Aurora'));
    state.addToEventQueue(entry('Borealis'));
    state.addToEventQueue(entry('Aurora'));
    service.showEvent(request('Aurora').occurrenceId);
    expect(service.currentEvent()?.title).toBe('Aurora Comes of Age');
    expect(service.currentEvent()?.choices[0].label).toBe('We remember Aurora.');
    const snapshot = JSON.parse(JSON.stringify(state.serialise())) as ReturnType<GameStateService['serialise']>;
    expect(snapshot.cultureEventQueue).toHaveLength(2);
    state.hydrate(snapshot);
    service.showEvent(request('Aurora').occurrenceId);
    const choice = service.currentEvent()?.choices[0];
    if (!choice) throw new Error('Missing choice');
    const auroraAction = currentAction(service);
    service.applyChoice(choice, auroraAction);
    service.applyChoice(choice, auroraAction);
    service.queueOccurrence(request('Aurora'));
    expect(state.naturalistCount()).toBe(1);
    expect(state.cultureEventQueue().map(item => item.occurrenceId)).toEqual([request('Borealis').occurrenceId]);
    service.showEvent(request('Borealis').occurrenceId);
    expect(service.currentEvent()?.narratorText).toBe('We celebrate Borealis.');
    service.applyChoice(choice, auroraAction);
    expect(state.naturalistCount()).toBe(1);
    expect(service.currentOccurrence()?.occurrenceId).toBe(request('Borealis').occurrenceId);
    service.applyChoice(choice, currentAction(service));
    expect(state.naturalistCount()).toBe(2);
    expect(state.cultureEventHistory().map(item => [item.occurrenceId, item.resolved])).toEqual([
      [request('Aurora').occurrenceId, true], [request('Borealis').occurrenceId, true],
    ]);
    expect(state.cultureEventQueue()).toEqual([]);
    expect(template.title).toBe('{settlementName} Comes of Age');
    expect(template.choices[0].label).toBe('We remember {settlementName}.');
  });

  it('retains root history and queue without culture subscribers, then accepts feedback without double enqueue', () => {
    const { state, connect, bus } = setup();
    expect(bus.cultureEventRequested$.observed).toBe(false);
    state.recordColonizationWithCulture(state.colonization(), [entry('Aurora'), entry('Borealis')]);
    expect(state.cultureEventQueue()).toHaveLength(2);
    const service = connect();
    bus.cultureEventRequested$.next(request('Aurora'));
    expect(state.cultureEventQueue()).toHaveLength(2);
    expect(service.currentOccurrence()?.occurrenceId).toBe(request('Aurora').occurrenceId);
  });

  it('consumes only a durable occurrence and rejects forged or stale completion', () => {
    const { state } = setup();
    expect(state.completeCultureEvent('missing')).toBe(false);
    state.addToEventQueue(entry('Aurora'));
    expect(state.completeCultureEvent(request('Aurora').occurrenceId)).toBe(true);
    expect(state.completeCultureEvent(request('Aurora').occurrenceId)).toBe(false);
    state.addToEventQueue(entry('Aurora'));
    expect(state.cultureEventQueue()).toEqual([]);
    expect(state.cultureEventHistory()[0].context).toEqual(request('Aurora').context);
  });
});