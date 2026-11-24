import { describe, expect, it } from 'vitest';
import type { PreparedSettlerLaunchSchedule } from '../../models/colonization-settler-timing.model';
import { prepareSettlerLaunchSchedule } from './colonization-settler-launch-schedule';
import { getLaunchWindowStatus, getSettlerLaunchEventAt, getSettlerLaunchEvents } from './colonization-settler-launch-events';

function periodic(intervalYears = 10, offsetYear = 5): PreparedSettlerLaunchSchedule {
  const result = prepareSettlerLaunchSchedule({ kind: 'periodic', routeId: 'explicit-test-route',
    destinationPlanetId: 'mars', intervalYears, offsetYear });
  if (result.status !== 'ready') throw new Error('Expected schedule');
  return result.proposal;
}

describe('shared exact periodic launch status/events', () => {
  it('has no previous cycle before first event; exact event starts next cycle', () => {
    const schedule = periodic();
    expect(getLaunchWindowStatus({ schedule, year: 4 })).toEqual({ status: 'ready', proposal: {
      previousEventYear: null, nextEventYear: 5, progress: 0, cycleIndex: null, cycleId: null } });
    for (const [year, previous, next, progress, index] of [[5, 5, 15, 0, 0], [10, 5, 15, 0.5, 0],
      [15, 15, 25, 0, 1], [15.25, 15, 25, 0.025, 1]]) {
      const status = getLaunchWindowStatus({ schedule, year });
      if (status.status !== 'ready') throw new Error('Expected status');
      expect(status.proposal).toMatchObject({ previousEventYear: previous, nextEventYear: next,
        progress, cycleIndex: index });
    }
  });

  it('counts exclusive left/inclusive right once with shared cycle identities and progress', () => {
    const schedule = periodic();
    const events = getSettlerLaunchEvents({ schedule, afterYear: 5, throughYear: 25 });
    if (events.status !== 'ready') throw new Error('Expected range');
    expect(events.proposal).toMatchObject({ firstEventYear: 15, lastEventYear: 25,
      eventCount: 2, firstCycleIndex: 1, lastCycleIndex: 2 });
    const event = getSettlerLaunchEventAt(events.proposal, 0);
    const status = getLaunchWindowStatus({ schedule, year: 15 });
    if (event.status !== 'ready' || status.status !== 'ready') throw new Error('Expected event/status');
    expect(event.proposal.eventYear).toBe(status.proposal.previousEventYear);
    expect(event.proposal.cycleId).toBe(status.proposal.cycleId);
    expect(status.proposal.progress).toBe(0);
  });

  it('split ranges compose exactly; empty/early ranges stay empty', () => {
    const schedule = periodic(0.25, 0);
    const ranges = [[0, 100], [0, 5], [5, 100], [5, 5]].map(([afterYear, throughYear]) =>
      getSettlerLaunchEvents({ schedule, afterYear, throughYear }));
    if (ranges.some(item => item.status !== 'ready')) throw new Error('Expected ranges');
    const counts = ranges.map(item => item.status === 'ready' ? item.proposal.eventCount : -1);
    expect(counts).toEqual([400, 20, 380, 0]);
    expect(getSettlerLaunchEvents({ schedule: periodic(), afterYear: 0, throughYear: 4 }))
      .toMatchObject({ status: 'ready', proposal: { eventCount: 0, firstEventYear: null,
        lastEventYear: null, firstCycleIndex: null, lastCycleIndex: null } });
  });

  it('keeps fractional offsets and negative historical anchors', () => {
    const schedule = periodic(0.5, -0.25);
    const events = getSettlerLaunchEvents({ schedule, afterYear: 0, throughYear: 1 });
    expect(events).toMatchObject({ status: 'ready', proposal: { firstEventYear: 0.25,
      lastEventYear: 0.75, eventCount: 2, firstCycleIndex: 1, lastCycleIndex: 2 } });
  });

  it('compressed trillion-event range has bounded output and constant-cost random access', () => {
    const schedule = periodic(1, 0);
    const events = getSettlerLaunchEvents({ schedule, afterYear: 0, throughYear: 1e12 });
    if (events.status !== 'ready') throw new Error('Expected range');
    expect(events.proposal.eventCount).toBe(1e12);
    expect(Object.keys(events.proposal)).toHaveLength(8);
    expect(getSettlerLaunchEventAt(events.proposal, 1e12 - 1)).toMatchObject({ status: 'ready',
      proposal: { eventYear: 1e12, cycleIndex: 1e12 } });
    expect(Object.isFrozen(events)).toBe(true);
    expect(Object.isFrozen(events.proposal)).toBe(true);
    expect(Object.isFrozen(events.proposal.schedule.source)).toBe(true);
  });

  it('rejects unsafe/forged indices, ranges, schedules, invalid intervals and getters', () => {
    const schedule = periodic();
    const events = getSettlerLaunchEvents({ schedule, afterYear: 0, throughYear: 25 });
    if (events.status !== 'ready') throw new Error('Expected range');
    for (const index of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, 3, '0']) {
      expect(getSettlerLaunchEventAt(events.proposal, index).status).toBe('rejected');
    }
    expect(getSettlerLaunchEventAt({ ...events.proposal, eventCount: 4 }, 0).status).toBe('rejected');
    for (const forged of [{ ...schedule, periodYears: 2 }, { ...schedule, anchorYear: 0 },
      { ...schedule, approved: true }, { approved: true }, { ...schedule, destinationPlanetId: 'venus' }]) {
      expect(getLaunchWindowStatus({ schedule: forged, year: 10 }).status).toBe('rejected');
    }
    for (const year of [-1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(getLaunchWindowStatus({ schedule, year }).status).toBe('rejected');
    }
    expect(getSettlerLaunchEvents({ schedule, afterYear: 10, throughYear: 9 }).status).toBe('rejected');
    let reads = 0;
    const getter = Object.defineProperty({ ...schedule }, 'anchorYear', { enumerable: true,
      get: () => { reads++; return 5; } });
    expect(getLaunchWindowStatus({ schedule: getter, year: 10 }).status).toBe('rejected');
    expect(reads).toBe(0);
  });

  it('rejects absorbed/repeated dates and unsafe quotient rather than hanging', () => {
    for (const [interval, year] of [[Number.MIN_VALUE, 1], [0.25, 2 ** 52], [1e-9, 1e12]]) {
      const schedule = periodic(interval, 0);
      expect(getLaunchWindowStatus({ schedule, year })).toEqual({ status: 'rejected', reason: 'unsupported_precision' });
      expect(getSettlerLaunchEvents({ schedule, afterYear: 0, throughYear: year }).status).toBe('rejected');
    }
  });

  it('never admits the next event by epsilon', () => {
    const schedule = periodic(0.5, 0.25);
    expect(getSettlerLaunchEvents({ schedule, afterYear: 0, throughYear: 0.25 - Number.EPSILON }))
      .toMatchObject({ status: 'ready', proposal: { eventCount: 0 } });
    expect(getSettlerLaunchEvents({ schedule, afterYear: 0, throughYear: 0.25 }))
      .toMatchObject({ status: 'ready', proposal: { eventCount: 1 } });
  });

  it('rejects interior duplicate risk even when immediate endpoint neighbours differ', () => {
    const schedule = periodic(0.75, 0);
    expect(getSettlerLaunchEvents({ schedule, afterYear: 2 ** 52, throughYear: 2 ** 52 + 100 }))
      .toEqual({ status: 'rejected', reason: 'unsupported_precision' });
    const fractionalAnchor = periodic(1, 0.75);
    expect(getLaunchWindowStatus({ schedule: fractionalAnchor, year: 2 ** 52 }))
      .toEqual({ status: 'rejected', reason: 'unsupported_precision' });
  });
});