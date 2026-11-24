import type { PreparedSettlerLaunchSchedule } from '../../models/colonization-settler-timing.model';
import { getSettlerAnalyticalErrorBoundRadians, isSettlerAnalyticalAlignmentPrecise }
  from './colonization-settler-analytical-precision';
import { EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES } from '../orrery-shipment-scheduling.config';

export interface SettlerCycleBounds {
  readonly previousIndex: number | null;
  readonly previousYear: number | null;
  readonly nextIndex: number;
  readonly nextYear: number;
}

/** Null means unsafe index, absorbed arithmetic, or unrepresentable date. */
export function getSettlerCycleYear(schedule: PreparedSettlerLaunchSchedule, index: number): number | null {
  if (!Number.isSafeInteger(index) || (schedule.kind === 'periodic' && index < 0)) return null;
  const offset = index * schedule.periodYears;
  const year = schedule.anchorYear + offset;
  if (!Number.isFinite(offset) || !Number.isFinite(year) || Math.abs(year) > Number.MAX_SAFE_INTEGER
    || (index !== 0 && (offset === 0 || year === schedule.anchorYear))
    || (schedule.anchorYear !== 0 && year === offset)
    || schedule.periodYears < Math.max(getRepresentableSpacing(offset), getRepresentableSpacing(year))
    || (!Number.isInteger(schedule.anchorYear) && Number.isInteger(offset) && Number.isInteger(year))) return null;
  if (schedule.source.kind === 'analytical') {
    if (getSettlerAnalyticalErrorBoundRadians(schedule.source, year, year, schedule.anchorYear) === null) return null;
    const closingOffset = schedule.eventDefinition === 'window_close'
      ? EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES / 360 * schedule.periodYears : 0;
    if (!isSettlerAnalyticalAlignmentPrecise(schedule.source, year - closingOffset, schedule.anchorYear)) return null;
  }
  return year;
}

/** Conservative spacing bound prevents hidden interior duplicate dates in compressed ranges.
 * Checking only endpoint neighbours misses alternating 0/1-year increments after rounding.
 */
function getRepresentableSpacing(value: number): number {
  const magnitude = Math.abs(value);
  if (magnitude === 0) return Number.MIN_VALUE;
  let exponent = Math.floor(Math.log2(magnitude));
  // Math.log2 can round a value just below a power of two up to that power.
  if (magnitude < 2 ** exponent) exponent -= 1;
  return Math.max(Number.MIN_VALUE, 2 ** (exponent - 52));
}

/** Constant-cost boundary reconciliation. Never epsilon-promotes a future event.
 * Division can round an index at a boundary; exact represented event dates decide.
 * More than one neighbouring correction signals unsupported precision, not a loop.
 */
export function getSettlerCycleBounds(schedule: PreparedSettlerLaunchSchedule, year: number): SettlerCycleBounds | null {
  // Check the requested horizon even for point/empty queries, before reconciling event dates.
  if (schedule.source.kind === 'analytical'
    && getSettlerAnalyticalErrorBoundRadians(schedule.source, year, year, schedule.anchorYear) === null) return null;
  if (schedule.kind === 'periodic' && year < schedule.anchorYear) {
    const successor = getSettlerCycleYear(schedule, 1);
    return successor !== null && successor > schedule.anchorYear
      ? { previousIndex: null, previousYear: null, nextIndex: 0, nextYear: schedule.anchorYear } : null;
  }
  const elapsed = year - schedule.anchorYear;
  if (!Number.isFinite(elapsed) || (schedule.anchorYear !== 0 && elapsed === year)) return null;
  let index = Math.floor(elapsed / schedule.periodYears);
  let previous = getSettlerCycleYear(schedule, index);
  if (previous === null) return null;
  if (previous > year) {
    index -= 1;
    previous = getSettlerCycleYear(schedule, index);
  } else {
    const candidate = getSettlerCycleYear(schedule, index + 1);
    if (candidate === null || candidate <= previous) return null;
    if (candidate <= year) {
      index += 1;
      previous = candidate;
    }
  }
  const next = getSettlerCycleYear(schedule, index + 1);
  const predecessor = getSettlerCycleYear(schedule, index - 1);
  if (previous === null || next === null || previous > year || next <= year || next <= previous
    || (predecessor === null && !(schedule.kind === 'periodic' && index === 0))
    || (predecessor !== null && predecessor >= previous)) return null;
  return { previousIndex: index, previousYear: previous, nextIndex: index + 1, nextYear: next };
}

export function getSettlerCycleId(schedule: PreparedSettlerLaunchSchedule, index: number): string {
  return JSON.stringify([schedule.routeId, schedule.destinationPlanetId, schedule.kind,
    schedule.eventDefinition, schedule.anchorYear, schedule.periodYears, index]);
}