import { hasContractKeys, isContractObject } from '../../models/colonization-contract-validation';
import type { SettlerTimingResult, SettlerTransitTimingProposal } from '../../models/colonization-settler-timing.model';
import { isSettlerTimingYear } from '../../models/colonization-settler-timing.validation';

/** launchedYear is an explicit hypothetical departure, not an unlock flag.
 * Positive supplied duration is retained for both propulsion modes, never inferred.
 */
export function getSettlerTransitTiming(input: unknown): SettlerTimingResult<SettlerTransitTimingProposal> {
  if (!isContractObject(input) || !hasContractKeys(input, ['launchedYear', 'propulsionMode'], ['durationYears'])
    || !isSettlerTimingYear(input['launchedYear'])
    || (input['propulsionMode'] !== 'chemical' && input['propulsionMode'] !== 'fusion')) {
    return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  }
  if (!Object.hasOwn(input, 'durationYears') || input['durationYears'] === null) {
    return Object.freeze({ status: 'approval_required', reason: 'transit_duration_tuning' });
  }
  const duration = input['durationYears'];
  if (!isSettlerTimingYear(duration)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  if (duration === 0) return Object.freeze({ status: 'approval_required', reason: 'instantaneous_transport' });
  const arrivalYear = input['launchedYear'] + duration;
  if (!Number.isFinite(arrivalYear) || arrivalYear > Number.MAX_SAFE_INTEGER) {
    return Object.freeze({ status: 'rejected', reason: 'arithmetic_overflow' });
  }
  if (arrivalYear === input['launchedYear'] || (input['launchedYear'] > 0 && arrivalYear === duration)) {
    return Object.freeze({ status: 'rejected', reason: 'unsupported_precision' });
  }
  return Object.freeze({ status: 'ready', proposal: Object.freeze({ launchedYear: input['launchedYear'],
    durationYears: duration, arrivalYear, propulsionMode: input['propulsionMode'] }) });
}

/** Immediate fusion departure requires this explicit commit query. Still not paid permission. */
export function prepareFusionCommit(input: unknown): SettlerTimingResult<SettlerTransitTimingProposal> {
  if (!isContractObject(input) || !hasContractKeys(input, ['commitYear'], ['duration'])) {
    return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  }
  return getSettlerTransitTiming({ launchedYear: input['commitYear'], propulsionMode: 'fusion',
    ...(Object.hasOwn(input, 'duration') ? { durationYears: input['duration'] } : {}) });
}