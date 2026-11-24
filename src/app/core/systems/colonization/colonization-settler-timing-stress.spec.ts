import { describe, expect, it } from 'vitest';
import type { PreparedSettlerLaunchSchedule, SettlerLaunchEventRange, SettlerTimingResult }
  from '../../models/colonization-settler-timing.model';
import { getLaunchWindowStatus, getSettlerLaunchEventAt, getSettlerLaunchEvents } from './colonization-settler-launch-events';
import { getSettlerCycleYear } from './colonization-settler-launch-math';
import { prepareSettlerLaunchSchedule } from './colonization-settler-launch-schedule';
import { prepareFusionCommit } from './colonization-settler-transit-timing';

function ready<T>(result: SettlerTimingResult<T>): T {
  expect(result.status).toBe('ready');
  if (result.status !== 'ready') throw new Error(`Expected proposal: ${JSON.stringify(result)}`);
  return result.proposal;
}

function periodic(intervalYears: number, offsetYear: number): PreparedSettlerLaunchSchedule {
  return ready(prepareSettlerLaunchSchedule({ kind: 'periodic', routeId: 'stress:rational',
    destinationPlanetId: 'venus', intervalYears, offsetYear }));
}

function range(schedule: PreparedSettlerLaunchSchedule, afterYear: number, throughYear: number): SettlerLaunchEventRange {
  return ready(getSettlerLaunchEvents({ schedule, afterYear, throughYear }));
}

describe('Plan06 pure rational schedule and representability stress', () => {
  it('fractional partition counts and event identities compose across before/exact/after boundaries', () => {
    // Independent integer-eighth oracle: event units are -3 + 6*k, k >= 0.
    const schedule = periodic(6 / 8, -3 / 8);
    const a = 1 / 8;
    const c = 99 / 8;
    const expectedUnits = Array.from({ length: 18 }, (_, k) => -3 + 6 * k).filter(unit => unit > 1 && unit <= 99);
    const whole = range(schedule, a, c);
    expect(whole.eventCount).toBe(expectedUnits.length);
    for (const splitUnits of [1, 2, 3, 4, 8, 9, 10, 98, 99]) {
      const left = range(schedule, a, splitUnits / 8);
      const right = range(schedule, splitUnits / 8, c);
      expect(left.eventCount).toBe(expectedUnits.filter(unit => unit <= splitUnits).length);
      expect(right.eventCount).toBe(expectedUnits.filter(unit => unit > splitUnits).length);
      expect(left.eventCount + right.eventCount).toBe(whole.eventCount);
      const splitEvents = [left, right].flatMap(part => Array.from({ length: part.eventCount }, (_, index) =>
        ready(getSettlerLaunchEventAt(part, index))));
      expect(splitEvents.map(event => event.eventYear)).toEqual(expectedUnits.map(unit => unit / 8));
      splitEvents.forEach((event, index) => {
        expect(event).toEqual(ready(getSettlerLaunchEventAt(whole, index)));
        expect(ready(getLaunchWindowStatus({ schedule, year: event.eventYear }))).toMatchObject({
          previousEventYear: event.eventYear, nextEventYear: event.eventYear + 6 / 8,
          cycleIndex: event.cycleIndex, cycleId: event.cycleId, progress: 0,
        });
      });
    }
  });

  it('near-MAX_SAFE compressed count supports first/middle/last without materializing events', () => {
    const schedule = periodic(1, -1);
    const throughYear = Number.MAX_SAFE_INTEGER - 3;
    const result = range(schedule, 0, throughYear);
    expect(result).toMatchObject({ eventCount: throughYear, firstEventYear: 1, lastEventYear: throughYear,
      firstCycleIndex: 2, lastCycleIndex: throughYear + 1 });
    expect(Object.keys(result)).toHaveLength(8);
    expect(JSON.stringify(result).length).toBeLessThan(1000);
    for (const index of [0, 2 ** 51, throughYear - 1]) {
      const event = ready(getSettlerLaunchEventAt(result, index));
      expect(event.eventYear).toBe(index + 1);
      expect(event.cycleIndex).toBe(index + 2);
      expect(ready(getLaunchWindowStatus({ schedule, year: event.eventYear })))
        .toMatchObject({ previousEventYear: index + 1, nextEventYear: index + 2, cycleId: event.cycleId, progress: 0 });
    }
  });

  it('tiny binary periods remain usable at representable years before rejecting absorbed large-year dates', () => {
    const period = 2 ** -30;
    const schedule = periodic(period, 0);
    const afterYear = 2 ** 20;
    const throughYear = afterYear + period * 16;
    const result = range(schedule, afterYear, throughYear);
    expect(result.eventCount).toBe(16);
    for (const index of [0, 7, 15]) {
      const event = ready(getSettlerLaunchEventAt(result, index));
      expect(event.eventYear).toBe(afterYear + (index + 1) * period);
      expect(event.cycleIndex).toBe(2 ** 50 + index + 1);
    }
    expect(getSettlerCycleYear(schedule, 2 ** 53)).toBeNull();
    expect(getLaunchWindowStatus({ schedule, year: 2 ** 24 }))
      .toEqual({ status: 'rejected', reason: 'unsupported_precision' });
    expect(getSettlerLaunchEvents({ schedule, afterYear, throughYear: 2 ** 24 }))
      .toEqual({ status: 'rejected', reason: 'unsupported_precision' });
  });

  it('adjacent represented numbers around a fractional event never merge its exclusive/inclusive sides', () => {
    const schedule = periodic(3 / 8, 1 / 8);
    const index = 2 ** 22;
    const eventYear = 1 / 8 + index * (3 / 8);
    // Event lies in [2^20, 2^21): IEEE-754 spacing is 2^-32, not arbitrary epsilon.
    const spacing = 2 ** -32;
    expect(range(schedule, eventYear - spacing, eventYear).eventCount).toBe(1);
    expect(range(schedule, eventYear, eventYear + spacing).eventCount).toBe(0);
    expect(range(schedule, eventYear - spacing, eventYear - spacing).eventCount).toBe(0);
    expect(ready(getLaunchWindowStatus({ schedule, year: eventYear - spacing })).nextEventYear).toBe(eventYear);
    expect(ready(getLaunchWindowStatus({ schedule, year: eventYear + spacing })).previousEventYear).toBe(eventYear);
  });

  it('repeated explicit fusion queries leave frozen commit input unchanged at a large representable fraction', () => {
    const input = Object.freeze({ commitYear: 2 ** 50 + 0.25, duration: 0.5 });
    const first = ready(prepareFusionCommit(input));
    const second = ready(prepareFusionCommit(input));
    expect(first).toEqual({ launchedYear: 2 ** 50 + 0.25, durationYears: 0.5,
      arrivalYear: 2 ** 50 + 0.75, propulsionMode: 'fusion' });
    expect(second).toEqual(first);
    expect(second).not.toBe(first);
    expect(input).toEqual({ commitYear: 2 ** 50 + 0.25, duration: 0.5 });
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.keys(first).sort()).toEqual(['arrivalYear', 'durationYears', 'launchedYear', 'propulsionMode']);
  });
});