import { describe, expect, it } from 'vitest';
import type { PreparedSettlerLaunchSchedule, SettlerTimingResult } from '../../models/colonization-settler-timing.model';
import { buildEarthLaunchWindowState, findMostRecentOpenLaunchYear } from '../orrery-shipment-launch-window';
import { EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES, ORRERY_ORBIT_EPOCH_GAME_YEAR,
  ORRERY_ORBITAL_YEARS_PER_GAME_YEAR } from '../orrery-shipment-scheduling.config';
import type { VisualOrbitDefinitions } from '../orrery-shipment-scheduling.config';
import { getLaunchWindowStatus, getSettlerLaunchEventAt, getSettlerLaunchEvents } from './colonization-settler-launch-events';
import { prepareSettlerLaunchSchedule } from './colonization-settler-launch-schedule';

function ready<T>(result: SettlerTimingResult<T>): T {
  expect(result.status).toBe('ready');
  if (result.status !== 'ready') throw new Error(`Expected proposal: ${JSON.stringify(result)}`);
  return result.proposal;
}

/** Synthetic exact Kepler pairs, not production transport tuning or funding. */
function orbits(angle = 0): VisualOrbitDefinitions {
  return { mercury: { orbitalPeriodYears: 0.125, orbitalRadiusAu: 0.25, initialAngleRadians: angle },
    venus: { orbitalPeriodYears: 0.125, orbitalRadiusAu: 0.25, initialAngleRadians: angle },
    earth: { orbitalPeriodYears: 1, orbitalRadiusAu: 1, initialAngleRadians: angle },
    mars: { orbitalPeriodYears: 8, orbitalRadiusAu: 4, initialAngleRadians: angle } };
}

function analytical(planet: 'mars' | 'venus', eventDefinition: 'alignment' | 'window_close',
  definitions = orbits()): PreparedSettlerLaunchSchedule {
  return ready(prepareSettlerLaunchSchedule({ kind: 'analytical', routeId: `stress:earth:${planet}`,
    destinationPlanetId: planet, eventDefinition, orbits: definitions }));
}

describe('Plan06 pure analytical direction, provenance and event normalization stress', () => {
  it.each(['mars', 'venus'] as const)('%s close follows physical alignment for several cycles in either relative-rate direction', planet => {
    const definitions = orbits();
    const alignment = analytical(planet, 'alignment', definitions);
    const close = analytical(planet, 'window_close', definitions);
    // Independently known synodic physical periods: Mars 8/7, Venus 1/7 years.
    const expectedPeriod = (planet === 'mars' ? 8 / 7 : 1 / 7) / ORRERY_ORBITAL_YEARS_PER_GAME_YEAR;
    expect(alignment.periodYears).toBeCloseTo(expectedPeriod, 12);
    expect(close.periodYears).toBe(alignment.periodYears);
    for (const cycleIndex of [-2, 0, 3, 17]) {
      const alignmentYear = alignment.anchorYear + cycleIndex * alignment.periodYears;
      const closeYear = close.anchorYear + cycleIndex * close.periodYears;
      expect(findMostRecentOpenLaunchYear(alignment.routeId, planet,
        alignmentYear + alignment.periodYears / 4, alignment.periodYears, definitions))
        .toBeCloseTo(alignmentYear, 10);
      expect(closeYear - alignmentYear).toBeCloseTo(expectedPeriod * EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES / 360, 10);
      const physical = (year: number): boolean => buildEarthLaunchWindowState(alignment.routeId, planet, year, definitions).isOpen;
      expect(physical(alignmentYear)).toBe(true);
      expect(physical(closeYear - expectedPeriod / 1000)).toBe(true);
      expect(physical(closeYear + expectedPeriod / 1000)).toBe(false);
      const closeEvents = ready(getSettlerLaunchEvents({ schedule: close,
        afterYear: alignmentYear, throughYear: closeYear }));
      expect(closeEvents.eventCount).toBe(1);
      expect(ready(getSettlerLaunchEventAt(closeEvents, 0)))
        .toMatchObject({ eventYear: closeYear, cycleIndex });
      expect(ready(getLaunchWindowStatus({ schedule: close, year: alignmentYear })).nextEventYear).toBe(closeYear);
    }
  });

  it('common frame rotation preserves both physical windows and normalized schedules', () => {
    for (const planet of ['mars', 'venus'] as const) {
      for (const eventDefinition of ['alignment', 'window_close'] as const) {
        const baseline = analytical(planet, eventDefinition);
        const rotated = analytical(planet, eventDefinition, orbits(0.5));
        expect(rotated.anchorYear).toBe(baseline.anchorYear);
        expect(rotated.periodYears).toBe(baseline.periodYears);
        const year = baseline.anchorYear + baseline.periodYears * 5;
        expect(getLaunchWindowStatus({ schedule: rotated, year })).toEqual(getLaunchWindowStatus({ schedule: baseline, year }));
        expect(buildEarthLaunchWindowState(baseline.routeId, planet, year, orbits(0.5)).isOpen)
          .toBe(buildEarthLaunchWindowState(baseline.routeId, planet, year, orbits()).isOpen);
      }
    }
  });

  it('negative and positive analytical cycle random access agree with status after JSON normalization', () => {
    for (const planet of ['mars', 'venus'] as const) {
      for (const eventDefinition of ['alignment', 'window_close'] as const) {
        const schedule: unknown = JSON.parse(JSON.stringify(analytical(planet, eventDefinition)));
        const normalized = analytical(planet, eventDefinition);
        const afterYear = normalized.anchorYear - normalized.periodYears * 4.5;
        const throughYear = normalized.anchorYear + normalized.periodYears * 4.5;
        expect(afterYear).toBeGreaterThan(0);
        expect(throughYear).toBeGreaterThan(ORRERY_ORBIT_EPOCH_GAME_YEAR);
        const events = ready(getSettlerLaunchEvents({ schedule, afterYear, throughYear }));
        expect(events).toMatchObject({ eventCount: 9, firstCycleIndex: -4, lastCycleIndex: 4 });
        for (const index of [0, 4, 8]) {
          const event = ready(getSettlerLaunchEventAt(events, index));
          expect(event.cycleIndex).toBe(index - 4);
          expect(event.eventYear).toBe(normalized.anchorYear + (index - 4) * normalized.periodYears);
          expect(ready(getLaunchWindowStatus({ schedule, year: event.eventYear }))).toMatchObject({
            cycleIndex: index - 4, cycleId: event.cycleId, previousEventYear: event.eventYear, progress: 0,
          });
        }
      }
    }
  });
});