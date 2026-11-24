import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { currentAction, makeCultureEvent, makeCultureEventEntry, setup } from './culture-event.service.spec-helpers';
import { CULTURE_EVENT_INTERVAL_MS } from './culture-event-timing';

describe('culture campaign replacement', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { TestBed.resetTestingModule(); vi.useRealTimers(); });

  it('cancels delayed trigger feedback synchronously before effects flush and can trigger in the new campaign', () => {
    const event = makeCultureEvent({ trigger: { type: 'tech_completed', techId: 'tech' }, triggerDelay: 'queue_interval' });
    const { gameState, eventBus } = setup({}, [event]);
    TestBed.flushEffects();
    eventBus.techUnlocked$.next({ planetId: 'mars', nodeId: 'tech' });
    gameState._replaceTimeline();
    vi.advanceTimersByTime(CULTURE_EVENT_INTERVAL_MS);
    expect(gameState.cultureEventQueue()).toEqual([]);
    eventBus.techUnlocked$.next({ planetId: 'mars', nodeId: 'tech' });
    vi.advanceTimersByTime(CULTURE_EVENT_INTERVAL_MS);
    expect(gameState.cultureEventQueue()).toHaveLength(1);
  });

  it('cancels old queue/resume callbacks, clears the old card and preserves loaded pending context', () => {
    const event = makeCultureEvent({ pauseGame: true, presentation: 'modal' });
    const { service, gameState, gameLoop } = setup({ queue: [makeCultureEventEntry()] }, [event]);
    service.showEvent('ce_test');
    service.closeCurrentEvent(currentAction(service));
    service.resumeQueueAfterLoad();
    gameState._replaceTimeline();
    const pending = makeCultureEventEntry({ occurrenceId: 'new-campaign',
      context: { kind: 'settlement', planetId: 'mars', settlementId: 'new', settlementName: 'New' } });
    gameState._setQueue([pending]);
    gameState._setHistory([]);
    vi.advanceTimersByTime(CULTURE_EVENT_INTERVAL_MS);
    expect(service.currentOccurrence()).toBeNull();
    service.showEvent('new-campaign');
    expect(service.currentOccurrence()?.context).toEqual(pending.context);
    expect(gameLoop.resumeFor).toHaveBeenCalledWith('culture-event');
  });

  it('releases a displaced pause owner and restores it only when interrupted card resumes', () => {
    const paused = makeCultureEvent({ id: 'paused', pauseGame: true });
    const priority = makeCultureEvent({ id: 'priority' });
    const { service, gameLoop } = setup({}, [paused, priority]);
    service.queueEvent('paused');
    service.showEvent('paused');
    service.queueEvent('priority', true);
    expect(gameLoop.resumeFor).toHaveBeenCalledWith('culture-event');
    service.closeCurrentEvent(currentAction(service));
    vi.advanceTimersByTime(CULTURE_EVENT_INTERVAL_MS);
    service.showEvent('paused');
    expect(gameLoop.pauseFor).toHaveBeenCalledTimes(2);
  });
});