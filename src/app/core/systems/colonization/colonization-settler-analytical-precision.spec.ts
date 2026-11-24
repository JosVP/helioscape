import { describe, expect, it } from 'vitest';
import { ORRERY_SHIPMENT_ORBIT_DEFINITIONS } from '../../../features/orrery/orrery-scene.config';
import type { AnalyticalSettlerLaunchDefinition, SettlerTimingResult }
  from '../../models/colonization-settler-timing.model';
import { buildEarthLaunchWindowState, findMostRecentOpenLaunchYear } from '../orrery-shipment-launch-window';
import { EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES, ORRERY_ORBIT_EPOCH_GAME_YEAR }
  from '../orrery-shipment-scheduling.config';
import { getSettlerAnalyticalErrorBoundRadians, isSettlerAnalyticalAlignmentPrecise }
  from './colonization-settler-analytical-precision';
import { getLaunchWindowStatus, getSettlerLaunchEventAt, getSettlerLaunchEvents } from './colonization-settler-launch-events';
import { getSettlerCycleBounds, getSettlerCycleYear } from './colonization-settler-launch-math';
import { isPreparedSettlerLaunchSchedule, prepareSettlerLaunchSchedule } from './colonization-settler-launch-schedule';

const unsupported = { status: 'rejected', reason: 'unsupported_precision' };

function ready<T>(result: SettlerTimingResult<T>): T {
  if (result.status !== 'ready') throw new Error(`Expected ready: ${JSON.stringify(result)}`);
  return result.proposal;
}

/** Reconstruct the configured production orbits from their actual import, not new tuning. */
function source(destinationPlanetId: 'mars' | 'venus', eventDefinition: 'alignment' | 'window_close' = 'alignment',
  rotation = 0): AnalyticalSettlerLaunchDefinition {
  const actual = ORRERY_SHIPMENT_ORBIT_DEFINITIONS;
  const orbit = (planet: keyof typeof actual) => ({ ...actual[planet],
    initialAngleRadians: actual[planet].initialAngleRadians + rotation });
  return { kind: 'analytical', routeId: `precision:${destinationPlanetId}`, destinationPlanetId, eventDefinition,
    orbits: { mercury: orbit('mercury'), venus: orbit('venus'), earth: orbit('earth'), mars: orbit('mars') } };
}

describe('Plan06 production analytical precision envelope', () => {
  it('rejects combined source subtraction/anchor error even when each former angle guard passes', () => {
    const original = source('mars');
    const input = { ...original, orbits: { ...original.orbits,
      earth: { ...original.orbits.earth, initialAngleRadians: 2e14 },
      mars: { ...original.orbits.mars, initialAngleRadians: -2e14 } } };
    const toleranceRadians = EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES * Math.PI / 180;
    expect(Math.abs(input.orbits.earth.initialAngleRadians) * Number.EPSILON).toBeLessThan(toleranceRadians);
    expect(Math.abs(input.orbits.mars.initialAngleRadians) * Number.EPSILON).toBeLessThan(toleranceRadians);
    const anchor = findMostRecentOpenLaunchYear(input.routeId, 'mars', ORRERY_ORBIT_EPOCH_GAME_YEAR,
      Number.MAX_SAFE_INTEGER, input.orbits);
    expect(anchor).toBe(1990);
    if (anchor === null) throw new Error('Expected reviewer anchor');
    const physical = buildEarthLaunchWindowState(input.routeId, 'mars', anchor, input.orbits);
    expect(physical.isOpen).toBe(false);
    expect(physical.currentAngleDeltaDegrees).toBeCloseTo(18.9055, 4);
    expect(physical.targetAngleDeltaDegrees).toBeCloseTo(23.0162, 4);
    expect(getSettlerAnalyticalErrorBoundRadians(input, anchor)).toBeNull();
    expect(isSettlerAnalyticalAlignmentPrecise(input, anchor)).toBe(false);
    for (const eventDefinition of ['alignment', 'window_close'] as const) {
      expect(prepareSettlerLaunchSchedule({ ...input, eventDefinition })).toEqual(unsupported);
    }
  });

  it('checks actual recovered target difference, not just an OPEN window before adding close offset', () => {
    const input = source('mars');
    const schedule = ready(prepareSettlerLaunchSchedule(input));
    const displaced = schedule.anchorYear + schedule.periodYears * EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES / 720;
    expect(buildEarthLaunchWindowState(input.routeId, 'mars', displaced, input.orbits).isOpen).toBe(true);
    expect(isSettlerAnalyticalAlignmentPrecise(input, schedule.anchorYear)).toBe(true);
    expect(isSettlerAnalyticalAlignmentPrecise(input, displaced)).toBe(false);
  });

  it('rejects reviewer Venus far event, point, empty/ranged queries and random access with the same horizon guard', () => {
    const input = source('venus');
    const schedule = ready(prepareSettlerLaunchSchedule(input));
    expect(schedule.anchorYear).toBe(2004.2199808565686);
    expect(schedule.periodYears).toBe(39.828478351010666);
    const index = 18000000000000;
    const eventYear = schedule.anchorYear + index * schedule.periodYears;
    expect(eventYear).toBe(716912610320196.2);
    const physical = buildEarthLaunchWindowState(input.routeId, 'venus', eventYear, input.orbits);
    expect(physical.isOpen).toBe(false);
    expect(physical.currentAngleDeltaDegrees).toBeCloseTo(165.813448, 5);
    expect(physical.targetAngleDeltaDegrees).toBeCloseTo(170.135645, 5);
    expect(getSettlerAnalyticalErrorBoundRadians(input, eventYear, eventYear, schedule.anchorYear)).toBeNull();
    expect(getSettlerCycleYear(schedule, index)).toBeNull();
    expect(getSettlerCycleBounds(schedule, eventYear)).toBeNull();
    expect(getLaunchWindowStatus({ schedule, year: eventYear })).toEqual(unsupported);
    for (const afterYear of [ORRERY_ORBIT_EPOCH_GAME_YEAR, eventYear - 1, eventYear]) {
      expect(getSettlerLaunchEvents({ schedule, afterYear, throughYear: eventYear })).toEqual(unsupported);
    }
    expect(getSettlerLaunchEventAt({ schedule, afterYear: eventYear - 1, throughYear: eventYear,
      firstEventYear: eventYear, lastEventYear: eventYear, eventCount: 1,
      firstCycleIndex: index, lastCycleIndex: index }, 0)).toEqual(unsupported);
    const close = ready(prepareSettlerLaunchSchedule(source('venus', 'window_close')));
    expect(getSettlerCycleYear(close, index)).toBeNull();
    expect(getLaunchWindowStatus({ schedule: close, year: eventYear })).toEqual(unsupported);
  });

  it.each(['mars', 'venus'] as const)('%s ordinary alignment/close, exact partitions and common-frame rotations remain supported', planet => {
    for (const eventDefinition of ['alignment', 'window_close'] as const) {
      const original = source(planet, eventDefinition);
      const schedule = ready(prepareSettlerLaunchSchedule(original));
      const start = schedule.anchorYear;
      const middle = start + schedule.periodYears * 50;
      const end = start + schedule.periodYears * 100;
      const all = ready(getSettlerLaunchEvents({ schedule, afterYear: start, throughYear: end }));
      const left = ready(getSettlerLaunchEvents({ schedule, afterYear: start, throughYear: middle }));
      const right = ready(getSettlerLaunchEvents({ schedule, afterYear: middle, throughYear: end }));
      expect(all.eventCount).toBe(100);
      expect(left.eventCount + right.eventCount).toBe(all.eventCount);
      for (const index of [0, 49, 99]) {
        const event = ready(getSettlerLaunchEventAt(all, index));
        expect(event.eventYear).toBe(start + (index + 1) * schedule.periodYears);
        expect(ready(getLaunchWindowStatus({ schedule, year: event.eventYear })))
          .toMatchObject({ previousEventYear: event.eventYear, progress: 0, cycleId: event.cycleId });
      }
      for (const rotation of [0.5, 1000, 1e6]) {
        const rotated = source(planet, eventDefinition, rotation);
        const recovered = ready(prepareSettlerLaunchSchedule(rotated));
        expect(recovered.anchorYear).toBeCloseTo(schedule.anchorYear, 7);
        expect(recovered.periodYears).toBe(schedule.periodYears);
        expect(getLaunchWindowStatus({ schedule: recovered, year: middle }).status).toBe('ready');
      }
      const earlyBound = getSettlerAnalyticalErrorBoundRadians(original, start, start, start);
      const spanBound = getSettlerAnalyticalErrorBoundRadians(original, start, end, start);
      expect(earlyBound).not.toBeNull();
      expect(spanBound).not.toBeNull();
      if (spanBound === null) throw new Error('Expected supported span');
      for (const year of [start, middle, end]) {
        expect(getSettlerAnalyticalErrorBoundRadians(original, year, year, start)).toBeLessThanOrEqual(spanBound);
      }
    }
  });

  it('bounds individual fast-orbit arithmetic even when relative motion nearly cancels', () => {
    const original = source('mars');
    const input = { ...original, orbits: { ...original.orbits, mars: { ...original.orbits.mars,
      orbitalPeriodYears: original.orbits.earth.orbitalPeriodYears * (1 + 1e-6) } } };
    const schedule = ready(prepareSettlerLaunchSchedule(input));
    expect(getSettlerAnalyticalErrorBoundRadians(input, 1e12, 1e12, schedule.anchorYear)).toBeNull();
    expect(getLaunchWindowStatus({ schedule, year: 1e12 })).toEqual(unsupported);
    for (const year of [NaN, Infinity, Number.MAX_VALUE]) {
      expect(getSettlerAnalyticalErrorBoundRadians(input, year)).toBeNull();
    }
    expect(isPreparedSettlerLaunchSchedule({ ...schedule, approved: true })).toBe(false);
    expect(isPreparedSettlerLaunchSchedule({ ...schedule, anchorYear: schedule.anchorYear + 1 })).toBe(false);
  });

  it('leaves huge exact periodic compressed ranges and random access unchanged', () => {
    const schedule = ready(prepareSettlerLaunchSchedule({ kind: 'periodic', routeId: 'precision:periodic',
      destinationPlanetId: 'mars', intervalYears: 1, offsetYear: 0 }));
    const range = ready(getSettlerLaunchEvents({ schedule, afterYear: 0, throughYear: 1e12 }));
    expect(range.eventCount).toBe(1e12);
    expect(ready(getSettlerLaunchEventAt(range, 1e12 - 1))).toMatchObject({ eventYear: 1e12, cycleIndex: 1e12 });
    expect(ready(getLaunchWindowStatus({ schedule, year: 1e12 }))).toMatchObject({ progress: 0, cycleIndex: 1e12 });
  });
});