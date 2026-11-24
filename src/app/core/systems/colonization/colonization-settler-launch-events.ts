import { hasContractKeys, isContractObject, isPopulationCount } from '../../models/colonization-contract-validation';
import type { SettlerLaunchEvent, SettlerLaunchEventRange, SettlerLaunchWindowStatus, SettlerTimingResult }
  from '../../models/colonization-settler-timing.model';
import { isSettlerTimingYear } from '../../models/colonization-settler-timing.validation';
import { isPreparedSettlerLaunchSchedule, prepareSettlerLaunchSchedule } from './colonization-settler-launch-schedule';
import { getSettlerCycleBounds, getSettlerCycleId, getSettlerCycleYear } from './colonization-settler-launch-math';
import { getSettlerAnalyticalErrorBoundRadians } from './colonization-settler-analytical-precision';

export function getLaunchWindowStatus(input: unknown): SettlerTimingResult<SettlerLaunchWindowStatus> {
  if (!isContractObject(input) || !hasContractKeys(input, ['schedule', 'year'])
    || !isPreparedSettlerLaunchSchedule(input['schedule']) || !isSettlerTimingYear(input['year'])) {
    return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  }
  const bounds = getSettlerCycleBounds(input['schedule'], input['year']);
  if (bounds === null) return Object.freeze({ status: 'rejected', reason: 'unsupported_precision' });
  // Before the first explicit periodic event there is no active cycle/progress.
  const progress = bounds.previousYear === null ? 0
    : (input['year'] - bounds.previousYear) / (bounds.nextYear - bounds.previousYear);
  if (!Number.isFinite(progress) || progress < 0 || progress >= 1) {
    return Object.freeze({ status: 'rejected', reason: 'unsupported_precision' });
  }
  return Object.freeze({ status: 'ready', proposal: Object.freeze({ previousEventYear: bounds.previousYear,
    nextEventYear: bounds.nextYear, progress, cycleIndex: bounds.previousIndex,
    cycleId: bounds.previousIndex === null ? null : getSettlerCycleId(input['schedule'], bounds.previousIndex) }) });
}

/** Compressed departures in (afterYear, throughYear]. No payment, enumeration or dispatch. */
export function getSettlerLaunchEvents(input: unknown): SettlerTimingResult<SettlerLaunchEventRange> {
  if (!isContractObject(input) || !hasContractKeys(input, ['schedule', 'afterYear', 'throughYear'])
    || !isPreparedSettlerLaunchSchedule(input['schedule']) || !isSettlerTimingYear(input['afterYear'])
    || !isSettlerTimingYear(input['throughYear']) || input['throughYear'] < input['afterYear']) {
    return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  }
  // Retain an immutable owned snapshot even when caller supplies a valid mutable reconstruction.
  const prepared = prepareSettlerLaunchSchedule(input['schedule'].source);
  if (prepared.status !== 'ready') return prepared;
  const schedule = prepared.proposal;
  if (schedule.source.kind === 'analytical' && getSettlerAnalyticalErrorBoundRadians(schedule.source,
    input['afterYear'], input['throughYear'], schedule.anchorYear) === null) {
    return Object.freeze({ status: 'rejected', reason: 'unsupported_precision' });
  }
  const start = getSettlerCycleBounds(schedule, input['afterYear']);
  const end = getSettlerCycleBounds(schedule, input['throughYear']);
  if (start === null || end === null) return Object.freeze({ status: 'rejected', reason: 'unsupported_precision' });
  const first = start.nextIndex;
  const last = end.previousIndex;
  const count = last === null || last < first ? 0n : BigInt(last) - BigInt(first) + 1n;
  if (count > BigInt(Number.MAX_SAFE_INTEGER)) return Object.freeze({ status: 'rejected', reason: 'arithmetic_overflow' });
  return Object.freeze({ status: 'ready', proposal: Object.freeze({ schedule,
    afterYear: input['afterYear'], throughYear: input['throughYear'],
    firstEventYear: count === 0n ? null : start.nextYear,
    lastEventYear: count === 0n ? null : end.previousYear, eventCount: Number(count),
    firstCycleIndex: count === 0n ? null : first, lastCycleIndex: count === 0n ? null : last }) });
}

/** Random access with full compressed-range validation; never trusts forged counts/dates. */
export function getSettlerLaunchEventAt(range: unknown, index: unknown): SettlerTimingResult<SettlerLaunchEvent> {
  if (!isContractObject(range) || !hasContractKeys(range, ['schedule', 'afterYear', 'throughYear',
    'firstEventYear', 'lastEventYear', 'eventCount', 'firstCycleIndex', 'lastCycleIndex'])
    || !isPopulationCount(index)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  const checked = getSettlerLaunchEvents({ schedule: range['schedule'], afterYear: range['afterYear'],
    throughYear: range['throughYear'] });
  if (checked.status !== 'ready') return checked;
  const expected = checked.proposal;
  if (!['firstEventYear', 'lastEventYear', 'eventCount', 'firstCycleIndex', 'lastCycleIndex']
    .every(key => range[key] === Reflect.get(expected, key)) || index >= expected.eventCount
    || expected.firstCycleIndex === null) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  const cycleIndexBig = BigInt(expected.firstCycleIndex) + BigInt(index);
  if (cycleIndexBig > BigInt(Number.MAX_SAFE_INTEGER) || cycleIndexBig < -BigInt(Number.MAX_SAFE_INTEGER)) {
    return Object.freeze({ status: 'rejected', reason: 'arithmetic_overflow' });
  }
  const cycleIndex = Number(cycleIndexBig);
  const eventYear = getSettlerCycleYear(expected.schedule, cycleIndex);
  const previous = getSettlerCycleYear(expected.schedule, cycleIndex - 1);
  const next = getSettlerCycleYear(expected.schedule, cycleIndex + 1);
  if (eventYear === null || next === null || next <= eventYear
    || (previous === null && !(expected.schedule.kind === 'periodic' && cycleIndex === 0))
    || (previous !== null && previous >= eventYear)
    || eventYear <= expected.afterYear || eventYear > expected.throughYear) {
    return Object.freeze({ status: 'rejected', reason: 'unsupported_precision' });
  }
  return Object.freeze({ status: 'ready', proposal: Object.freeze({ eventYear, cycleIndex,
    cycleId: getSettlerCycleId(expected.schedule, cycleIndex) }) });
}