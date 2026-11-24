import { hasContractKeys, isContractObject, isPopulationCount }
  from '../../models/colonization-contract-validation';
import type { SettlerAnnualAvailabilityProposal, SettlerTimingResult }
  from '../../models/colonization-settler-timing.model';

/** Proposed grants for (afterYear, throughYear], never credits an Earth pool.
 * Zero policy still describes annual grant opportunities, each with zero people.
 */
export function getSettlerAnnualAvailability(input: unknown): SettlerTimingResult<SettlerAnnualAvailabilityProposal> {
  if (!isContractObject(input) || !hasContractKeys(input, ['afterYear', 'throughYear'], ['policy'])
    || !isPopulationCount(input['afterYear']) || !isPopulationCount(input['throughYear'])
    || input['throughYear'] < input['afterYear']) {
    return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  }
  if (!Object.hasOwn(input, 'policy') || input['policy'] === null) {
    return Object.freeze({ status: 'approval_required', reason: 'annual_availability_tuning' });
  }
  const policy = input['policy'];
  if (!isContractObject(policy) || !hasContractKeys(policy, ['settlersPerYear'])
    || !isPopulationCount(policy['settlersPerYear'])) {
    return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  }
  const count = BigInt(input['throughYear']) - BigInt(input['afterYear']);
  const total = count * BigInt(policy['settlersPerYear']);
  if (count > BigInt(Number.MAX_SAFE_INTEGER) || total > BigInt(Number.MAX_SAFE_INTEGER)) {
    return Object.freeze({ status: 'rejected', reason: 'arithmetic_overflow' });
  }
  return Object.freeze({ status: 'ready', proposal: Object.freeze({
    firstGrantYear: count === 0n ? null : input['afterYear'] + 1,
    lastGrantYear: count === 0n ? null : input['throughYear'], grantCount: Number(count),
    totalSettlers: Number(total), settlersPerYear: policy['settlersPerYear'],
  }) });
}