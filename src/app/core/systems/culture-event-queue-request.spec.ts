import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { globalCultureEventRequest } from '@app/core/models';
import { makeCultureEvent, setup } from './culture-event.service.spec-helpers';

describe('dated culture requests', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it.each([false, true])('retains supplied occurrence year for priority %s', priority => {
    const { service, gameState } = setup({ gameYear: 2050 }, [makeCultureEvent({ trigger: { type: 'scripted' } })]);
    service.queueOccurrence({ ...globalCultureEventRequest('ce_test', priority), queuedAtYear: 2042 });
    expect(gameState.cultureEventQueue()[0]).toMatchObject({ queuedAtYear: 2042, priority });
    expect(Object.keys(gameState.cultureEventQueue()[0]).sort()).toEqual([
      'context', 'eventId', 'occurrenceId', 'priority', 'queuedAtYear', 'wasInterrupted',
    ]);
  });

  it.each([0, 2042.5, 2051, NaN])('rejects invalid occurrence date %s without enqueueing', queuedAtYear => {
    const { service, gameState } = setup({ gameYear: 2050 }, [makeCultureEvent({ trigger: { type: 'scripted' } })]);
    expect(() => service.queueOccurrence({ ...globalCultureEventRequest('ce_test'), queuedAtYear }))
      .toThrow('Invalid culture occurrence year');
    expect(gameState.cultureEventQueue()).toEqual([]);
  });
});
