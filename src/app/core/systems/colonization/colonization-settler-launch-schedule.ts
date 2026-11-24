import { hasContractKeys, isContractObject } from '../../models/colonization-contract-validation';
import type { PreparedSettlerLaunchSchedule, SettlerLaunchDefinition, SettlerTimingResult }
  from '../../models/colonization-settler-timing.model';
import { isSettlerLaunchDefinition } from '../../models/colonization-settler-timing.validation';
import { findMostRecentOpenLaunchYear, getTargetPhaseAngleDegrees } from '../orrery-shipment-launch-window';
import { getHohmannTransferDurationYears } from '../orrery-shipment-physics';
import { EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES, ORRERY_ORBIT_EPOCH_GAME_YEAR,
  ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR } from '../orrery-shipment-scheduling.config';
import { getSettlerAnalyticalErrorBoundRadians, isSettlerAnalyticalAlignmentPrecise }
  from './colonization-settler-analytical-precision';

/** Explicit source proposal, not authoring approval. No default route mapping or physics clone.
 * The existing helper supplies the alignment anchor; config supplies its identical period.
 */
export function prepareSettlerLaunchSchedule(input: unknown): SettlerTimingResult<PreparedSettlerLaunchSchedule> {
  if (input === null || input === undefined) {
    return Object.freeze({ status: 'approval_required', reason: 'launch_schedule_tuning' });
  }
  if (!isSettlerLaunchDefinition(input)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  let anchorYear: number;
  let periodYears: number;
  if (input.kind === 'periodic') {
    anchorYear = input.offsetYear;
    periodYears = input.intervalYears;
  } else {
    const toleranceRadians = EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES * Math.PI / 180;
    if (Object.values(input.orbits).some(orbit => Math.abs(orbit.initialAngleRadians) * Number.EPSILON
      >= toleranceRadians)) return Object.freeze({ status: 'rejected', reason: 'unsupported_precision' });
    const earthRate = ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR / input.orbits.earth.orbitalPeriodYears;
    const destinationRate = ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR
      / input.orbits[input.destinationPlanetId].orbitalPeriodYears;
    const relativeRate = Math.abs(earthRate - destinationRate);
    if (![earthRate, destinationRate, relativeRate].every(Number.isFinite)) {
      return Object.freeze({ status: 'rejected', reason: 'arithmetic_overflow' });
    }
    // Numerical cancellation guard, not gameplay tolerance or an invented orbit cadence.
    if (relativeRate < Number.EPSILON || relativeRate <= Number.EPSILON * 64 * Math.max(earthRate, destinationRate)) {
      return Object.freeze({ status: 'rejected', reason: 'degenerate_orbits' });
    }
    const transferYears = getHohmannTransferDurationYears(input.orbits, 'earth', input.destinationPlanetId);
    const phaseAdvance = destinationRate * transferYears;
    if (!Number.isFinite(transferYears) || !Number.isFinite(phaseAdvance)
      || !Number.isFinite(getTargetPhaseAngleDegrees(input.destinationPlanetId, input.orbits))) {
      return Object.freeze({ status: 'rejected', reason: 'arithmetic_overflow' });
    }
    if (transferYears === 0 || phaseAdvance === 0 || phaseAdvance - Math.PI === -Math.PI
      || Math.abs(phaseAdvance) * Number.EPSILON >= toleranceRadians) {
      return Object.freeze({ status: 'rejected', reason: 'unsupported_precision' });
    }
    if (getSettlerAnalyticalErrorBoundRadians(input, ORRERY_ORBIT_EPOCH_GAME_YEAR) === null) {
      return Object.freeze({ status: 'rejected', reason: 'unsupported_precision' });
    }
    const alignment = findMostRecentOpenLaunchYear(input.routeId, input.destinationPlanetId,
      ORRERY_ORBIT_EPOCH_GAME_YEAR, Number.MAX_SAFE_INTEGER, input.orbits);
    if (alignment === null || !isSettlerAnalyticalAlignmentPrecise(input, alignment)) {
      return Object.freeze({ status: 'rejected', reason: 'unsupported_precision' });
    }
    periodYears = Math.PI * 2 / relativeRate;
    const closingOffset = input.eventDefinition === 'window_close'
      ? EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES * Math.PI / 180 / relativeRate : 0;
    anchorYear = alignment + closingOffset;
    if (closingOffset > 0 && anchorYear === alignment) {
      return Object.freeze({ status: 'rejected', reason: 'unsupported_precision' });
    }
  }
  if (!Number.isFinite(anchorYear) || !Number.isFinite(periodYears)
    || Math.abs(anchorYear) > Number.MAX_SAFE_INTEGER || periodYears > Number.MAX_SAFE_INTEGER) {
    return Object.freeze({ status: 'rejected', reason: 'arithmetic_overflow' });
  }
  if (periodYears <= 0 || anchorYear + periodYears === anchorYear || anchorYear - periodYears === anchorYear) {
    return Object.freeze({ status: 'rejected', reason: 'unsupported_precision' });
  }
  return Object.freeze({ status: 'ready', proposal: Object.freeze({ source: copySource(input),
    routeId: input.routeId, originPlanetId: 'earth', destinationPlanetId: input.destinationPlanetId,
    kind: input.kind, eventDefinition: input.kind === 'periodic' ? 'periodic' : input.eventDefinition,
    anchorYear, periodYears }) });
}

/** Validate complete provenance/semantics, not a caller's `approved: true` flag.
 * Reconstruction costs four orbit records, independent of elapsed years/event count.
 */
export function isPreparedSettlerLaunchSchedule(value: unknown): value is PreparedSettlerLaunchSchedule {
  if (!isContractObject(value) || !hasContractKeys(value, ['source', 'routeId', 'originPlanetId',
    'destinationPlanetId', 'kind', 'eventDefinition', 'anchorYear', 'periodYears'])) return false;
  const prepared = prepareSettlerLaunchSchedule(value['source']);
  if (prepared.status !== 'ready') return false;
  const expected = prepared.proposal;
  return value['routeId'] === expected.routeId && value['originPlanetId'] === expected.originPlanetId
    && value['destinationPlanetId'] === expected.destinationPlanetId && value['kind'] === expected.kind
    && value['eventDefinition'] === expected.eventDefinition && value['anchorYear'] === expected.anchorYear
    && value['periodYears'] === expected.periodYears;
}

function copySource(source: SettlerLaunchDefinition): SettlerLaunchDefinition {
  if (source.kind === 'periodic') return Object.freeze({ ...source });
  const orbits = Object.freeze({ mercury: Object.freeze({ ...source.orbits.mercury }),
    venus: Object.freeze({ ...source.orbits.venus }), earth: Object.freeze({ ...source.orbits.earth }),
    mars: Object.freeze({ ...source.orbits.mars }) });
  return Object.freeze({ ...source, orbits });
}