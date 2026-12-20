import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { currentAction, makeCultureEvent, makeCultureEventEntry, processCultureYear, setup }
  from './culture-event.service.spec-helpers';

describe('culture completion and resume', () => {
  afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); });

  it('rejects completion with no displayed occurrence', () => {
    const { service, gameState } = setup({}, []);
    service.closeCurrentEvent({ occurrenceId: 'missing', timelineRevision: 0 });
    expect(gameState.completeCultureEvent).not.toHaveBeenCalled();
  });

  it('consumes the queue and clears the displayed occurrence immediately', () => {
    const { service, gameState } = setup({ queue: [makeCultureEventEntry()] }, [makeCultureEvent()]);
    service.showEvent('ce_test');
    service.closeCurrentEvent(currentAction(service));
    expect(gameState.removeEventFromQueue).toHaveBeenCalledWith('ce_test');
    expect(service.currentEvent()).toBeNull();
    expect(service.isDisplayingEvent()).toBe(false);
  });

  it.each([[false, 2000], [true, 750]])('uses interrupted=%s delay %s', (wasInterrupted, delay) => {
    const { service, gameLoop } = setup({ queue: [makeCultureEventEntry({ wasInterrupted })] }, [makeCultureEvent()]);
    service.showEvent('ce_test');
    service.closeCurrentEvent(currentAction(service));
    expect(gameLoop.scheduleRealTimeTask).toHaveBeenCalledWith(delay, expect.any(Function));
  });

  it('does not schedule a resume for an empty queue', () => {
    const { service, gameLoop } = setup({}, []);
    service.resumeQueueAfterLoad();
    expect(gameLoop.scheduleRealTimeTask).not.toHaveBeenCalled();
  });

  it('schedules a loaded pending queue after the normal interval', () => {
    const { service, gameLoop } = setup({ queue: [makeCultureEventEntry()] }, [makeCultureEvent()]);
    service.resumeQueueAfterLoad();
    expect(gameLoop.scheduleRealTimeTask).toHaveBeenCalledWith(2000, expect.any(Function));
  });

  it('does not repeat a year trigger on the same year', () => {
    const { gameState } = setup({ gameYear: 2040 }, [makeCultureEvent()]);
    processCultureYear(2040);
    const count = gameState.addToEventQueue.mock.calls.length;
    gameState._setYear(2040);
    TestBed.flushEffects();
    expect(count).toBe(1);
    expect(gameState.addToEventQueue).toHaveBeenCalledTimes(count);
  });

  it('does not repeat a Dyson trigger after its first threshold', () => {
    const { gameState } = setup({}, [makeCultureEvent({ trigger: { type: 'dyson_percent_reached', percent: 10 } })]);
    gameState._setDysonCoverage(10);
    TestBed.flushEffects();
    const count = gameState.addToEventQueue.mock.calls.length;
    gameState._setDysonCoverage(15);
    TestBed.flushEffects();
    expect(count).toBe(1);
    expect(gameState.addToEventQueue).toHaveBeenCalledTimes(count);
  });
});