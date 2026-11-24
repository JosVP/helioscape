import { describe, expect, it } from 'vitest';
import { ORRERY_SHIPMENT_ORBIT_DEFINITIONS } from '../../../features/orrery/orrery-scene.config';
import { findMostRecentOpenLaunchYear, getTargetPhaseAngleDegrees, buildEarthLaunchWindowState }
  from '../orrery-shipment-launch-window';
import { EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES, ORRERY_ORBIT_EPOCH_GAME_YEAR,
  ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR } from '../orrery-shipment-scheduling.config';
import { prepareSettlerLaunchSchedule, isPreparedSettlerLaunchSchedule } from './colonization-settler-launch-schedule';
import { getLaunchWindowStatus, getSettlerLaunchEvents } from './colonization-settler-launch-events';

function analytical(destinationPlanetId: 'mars' | 'venus' = 'mars', eventDefinition: 'alignment' | 'window_close' = 'alignment') {
  const actual = ORRERY_SHIPMENT_ORBIT_DEFINITIONS;
  return { kind: 'analytical' as const, routeId: `explicit:${destinationPlanetId}`,
    destinationPlanetId, orbits: { mercury: { ...actual.mercury }, venus: { ...actual.venus },
      earth: { ...actual.earth }, mars: { ...actual.mars } }, eventDefinition };
}

describe('prepared analytical/periodic settler source contracts', () => {
  it.each(['mars', 'venus'] as const)('reuses actual %s physics, epoch, period and fractional alignment', planet => {
    const input = analytical(planet);
    const result = prepareSettlerLaunchSchedule(input);
    if (result.status !== 'ready') throw new Error('Expected analytical proposal');
    const schedule = result.proposal;
    expect(schedule.anchorYear).toBe(findMostRecentOpenLaunchYear(input.routeId, planet,
      ORRERY_ORBIT_EPOCH_GAME_YEAR, Number.MAX_SAFE_INTEGER, input.orbits));
    const rate = Math.abs(ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR / input.orbits.earth.orbitalPeriodYears
      - ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR / input.orbits[planet].orbitalPeriodYears);
    expect(schedule.periodYears).toBe(Math.PI * 2 / rate);
    expect(Number.isInteger(schedule.anchorYear)).toBe(false);
    expect(buildEarthLaunchWindowState(input.routeId, planet, schedule.anchorYear, input.orbits).isOpen).toBe(true);
    expect(Number.isFinite(getTargetPhaseAngleDegrees(planet, input.orbits))).toBe(true);
    const eventYear = schedule.anchorYear + schedule.periodYears * 2;
    const status = getLaunchWindowStatus({ schedule, year: eventYear });
    const events = getSettlerLaunchEvents({ schedule, afterYear: eventYear - 0.5, throughYear: eventYear });
    expect(status).toMatchObject({ status: 'ready', proposal: { previousEventYear: eventYear, progress: 0, cycleIndex: 2 } });
    expect(events).toMatchObject({ status: 'ready', proposal: { firstEventYear: eventYear, lastEventYear: eventYear, eventCount: 1 } });
    expect(getSettlerLaunchEvents({ schedule, afterYear: eventYear, throughYear: eventYear }))
      .toMatchObject({ status: 'ready', proposal: { eventCount: 0 } });
  });

  it.each(['mars', 'venus'] as const)('%s window close is explicit tolerance/rate offset, not inclusive countdown', planet => {
    const alignment = prepareSettlerLaunchSchedule(analytical(planet));
    const close = prepareSettlerLaunchSchedule(analytical(planet, 'window_close'));
    if (alignment.status !== 'ready' || close.status !== 'ready') throw new Error('Expected schedules');
    expect(close.proposal.anchorYear).toBe(alignment.proposal.anchorYear
      + EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES / 360 * alignment.proposal.periodYears);
    expect(close.proposal.periodYears).toBe(alignment.proposal.periodYears);
    expect(close.proposal.eventDefinition).toBe('window_close');
    const year = alignment.proposal.anchorYear + alignment.proposal.periodYears;
    expect(getSettlerLaunchEvents({ schedule: close.proposal, afterYear: year - 1, throughYear: year }))
      .toMatchObject({ status: 'ready', proposal: { eventCount: 0 } });
  });

  it('deeply freezes an owned source copy and validates normalized metadata against it', () => {
    const source = analytical();
    const result = prepareSettlerLaunchSchedule(source);
    if (result.status !== 'ready') throw new Error('Expected schedule');
    const before = structuredClone(result.proposal);
    source.orbits.earth = { ...source.orbits.earth, initialAngleRadians: 1 };
    expect(result.proposal).toEqual(before);
    expect(Object.isFrozen(result.proposal.source)).toBe(true);
    if (result.proposal.source.kind !== 'analytical') throw new Error('Expected analytical source');
    expect(Object.isFrozen(result.proposal.source.orbits)).toBe(true);
    expect(Object.values(result.proposal.source.orbits).every(Object.isFrozen)).toBe(true);
    expect(isPreparedSettlerLaunchSchedule(result.proposal)).toBe(true);
    expect(isPreparedSettlerLaunchSchedule({ ...result.proposal, periodYears: 80 })).toBe(false);
  });

  it('rejects equal/near-equal rates, underflow/overflow and unresolved huge angles', () => {
    for (const period of [1, 1 + Number.EPSILON, 1 + 1e-14]) {
      const source = analytical();
      source.orbits.earth = { ...source.orbits.earth, orbitalPeriodYears: 1 };
      source.orbits.mars = { ...source.orbits.mars, orbitalPeriodYears: period };
      expect(prepareSettlerLaunchSchedule(source)).toEqual({ status: 'rejected', reason: 'degenerate_orbits' });
    }
    const overflow = analytical();
    overflow.orbits.mars = { ...overflow.orbits.mars, orbitalRadiusAu: Number.MAX_VALUE };
    expect(prepareSettlerLaunchSchedule(overflow).status).toBe('rejected');
    overflow.orbits.mars = { ...overflow.orbits.mars, orbitalPeriodYears: Number.MIN_VALUE };
    expect(prepareSettlerLaunchSchedule(overflow).status).toBe('rejected');
    const hugeAngle = analytical();
    hugeAngle.orbits.earth = { ...hugeAngle.orbits.earth, initialAngleRadians: 1e100 };
    expect(prepareSettlerLaunchSchedule(hugeAngle)).toEqual({ status: 'rejected', reason: 'unsupported_precision' });
    const underflow = analytical();
    underflow.orbits.earth = { ...underflow.orbits.earth, orbitalRadiusAu: Number.MIN_VALUE };
    underflow.orbits.mars = { ...underflow.orbits.mars, orbitalRadiusAu: Number.MIN_VALUE };
    expect(prepareSettlerLaunchSchedule(underflow)).toEqual({ status: 'rejected', reason: 'unsupported_precision' });
  });

  it('strictly validates all four orbits, not just selected route, without reading getters', () => {
    let reads = 0;
    for (const planet of ['mercury', 'venus', 'earth', 'mars'] as const) {
      const valid = analytical();
      for (const field of ['orbitalPeriodYears', 'orbitalRadiusAu', 'initialAngleRadians']) {
        const bad = { ...valid.orbits, [planet]: { ...valid.orbits[planet], [field]: NaN } };
        expect(prepareSettlerLaunchSchedule({ ...valid, orbits: bad }).status).toBe('rejected');
        const accessor = Object.defineProperty({ ...valid.orbits[planet] }, field, { enumerable: true,
          get: () => { reads++; return 1; } });
        expect(prepareSettlerLaunchSchedule({ ...valid, orbits: { ...valid.orbits, [planet]: accessor } }).status).toBe('rejected');
      }
      const missing = { ...valid.orbits } as Record<string, unknown>;
      delete missing[planet];
      expect(prepareSettlerLaunchSchedule({ ...valid, orbits: missing }).status).toBe('rejected');
      expect(prepareSettlerLaunchSchedule({ ...valid, orbits: Object.defineProperty({ ...valid.orbits }, planet,
        { enumerable: false, value: valid.orbits[planet] }) }).status).toBe('rejected');
    }
    expect(reads).toBe(0);
  });

  it('no default/mapping approval, foreign keys/worlds/prototypes or fake flags', () => {
    expect(prepareSettlerLaunchSchedule(null)).toEqual({ status: 'approval_required', reason: 'launch_schedule_tuning' });
    const source = analytical();
    for (const bad of [[], Object.create(source), { ...source, destinationPlanetId: 'earth' },
      { ...source, eventDefinition: 'countdown' }, { ...source, approved: true },
      { ...source, eventDefinition: undefined }, { ...source, orbits: [] },
      { ...source, orbits: { ...source.orbits, jupiter: source.orbits.earth } },
      { ...source, orbits: Object.create(source.orbits) },
      { ...source, orbits: { ...source.orbits, [Symbol('x')]: 1 } }]) {
      expect(prepareSettlerLaunchSchedule(bad).status).toBe('rejected');
    }
    const periodic = { kind: 'periodic', routeId: 'test', destinationPlanetId: 'venus', intervalYears: 7, offsetYear: 2.5 };
    for (const fields of [{ intervalYears: 0 }, { intervalYears: -1 }, { intervalYears: NaN },
      { intervalYears: Infinity }, { offsetYear: NaN }, { offsetYear: Infinity }, { routeId: '' }]) {
      expect(prepareSettlerLaunchSchedule({ ...periodic, ...fields }).status).toBe('rejected');
    }
    expect(prepareSettlerLaunchSchedule({ ...periodic, offsetYear: 1e20 }).status).toBe('rejected');
    expect(prepareSettlerLaunchSchedule({ ...periodic, offsetYear: 2 ** 52, intervalYears: 0.1 }))
      .toEqual({ status: 'rejected', reason: 'unsupported_precision' });
  });
});