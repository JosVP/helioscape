import type {
  SecondaryFocusActivationQuery, SecondaryFocusEligibilityResult, SecondaryFocusMutationResult,
  SecondaryFocusPopulationRules, SecondaryFocusPopulationViewResult, SecondaryFocusRejectionReason,
} from '../../models/colonization-secondary-focus.model';
import { isCloudSettlementRecord, isOrdinarySettlementRecord } from '../../models/colonization-settlement.validation';
import { isPopulationIncrementQuery, isSecondaryFocusActivationQuery } from '../../models/colonization-secondary-focus.validation';
import { getSettlementTier } from './colonization-tier';

/** Assignment ratios, not output multipliers/caps or authored economic prices. */
export const SECONDARY_FOCUS_POPULATION_RULES: SecondaryFocusPopulationRules = Object.freeze({
  targetDivisor: 2, primaryShares: 2, secondaryShares: 1, splitDivisor: 3,
});

function reject(input: unknown, reason: SecondaryFocusRejectionReason): SecondaryFocusMutationResult {
  // Rejected envelopes need not be plain contracts. Preserve own data without reading getters/inheritance.
  const descriptor = input !== null && (typeof input === 'object' || typeof input === 'function')
    ? Object.getOwnPropertyDescriptor(input, 'settlement') : undefined;
  const settlement: unknown = descriptor && Object.hasOwn(descriptor, 'value') ? descriptor.value : undefined;
  return { status: 'rejected', reason, settlement };
}

function evaluate(query: SecondaryFocusActivationQuery): SecondaryFocusEligibilityResult {
  const settlement = query.settlement;
  if (settlement.kind === 'cloud') return { status: 'rejected', reason: 'cloud_development' };
  if (settlement.secondaryFocus !== null) return { status: 'rejected', reason: 'secondary_exists' };
  if (query.focus === settlement.primaryFocus) return { status: 'rejected', reason: 'same_focus' };
  if (query.focus === 'mining' && (query.mineralsStars === 0 || settlement.environment === 'underwater')) {
    return { status: 'rejected', reason: 'mining_unavailable' };
  }
  if (settlement.environment === 'underwater') return { status: 'rejected', reason: 'underwater_single_focus' };
  // No caller tier accepted; identity/environment and authored tuning go through the shared adapter.
  const tier = getSettlementTier({ settlement, habitabilityStars: query.habitabilityStars,
    regionSize: query.regionSize,
    populationTuning: query.populationTuning ?? null, economyTuning: query.economyTuning ?? null });
  if (tier.status !== 'ready') {
    // This adapter cannot return natural-growth-specific gates.
    if (tier.reason === 'natural_growth_tuning') {
      return { status: 'rejected', reason: 'invalid_input' };
    }
    return { status: 'rejected', reason: tier.reason };
  }
  if (tier.tier !== 'developed' && tier.tier !== 'highly_developed') {
    return { status: 'rejected', reason: 'tier_required' };
  }
  return query.fundingConfirmed === true ? { status: 'eligible' }
    : { status: 'rejected', reason: 'funding_required' };
}

/** Prepared explanation only, never a free-action UI permission or funding quote. */
export function getSecondaryFocusEligibility(input: unknown): SecondaryFocusEligibilityResult {
  return isSecondaryFocusActivationQuery(input) ? evaluate(input)
    : { status: 'rejected', reason: 'invalid_input' };
}

export function activateSecondaryFocus(input: unknown): SecondaryFocusMutationResult {
  if (!isSecondaryFocusActivationQuery(input)) return reject(input, 'invalid_input');
  const eligibility = evaluate(input);
  if (eligibility.status === 'rejected') return reject(input, eligibility.reason);
  if (input.settlement.kind !== 'ordinary') return reject(input, 'cloud_development');
  return { status: 'applied', settlement: Object.freeze({ ...input.settlement,
    secondaryFocus: Object.freeze({ focus: input.focus, assignedPopulation: 0,
      activationPrimaryPopulation: input.settlement.population, splitRemainder: 0 }) }) };
}

/** Accounting only: no tiers, environment approvals, checkpoint, event, price or funding debit.
 * Zero funded increment is a documented no-op retaining the exact (possibly unfrozen) input record.
 */
export function allocatePopulationIncrement(input: unknown): SecondaryFocusMutationResult {
  if (!isPopulationIncrementQuery(input)) return reject(input, 'invalid_input');
  const { settlement, increment } = input;
  if (settlement.kind !== 'ordinary') return reject(input, 'cloud_development');
  if (input.fundingConfirmed !== true) return reject(input, 'funding_required');
  if (increment > Number.MAX_SAFE_INTEGER - settlement.population) return reject(input, 'arithmetic_overflow');
  if (increment === 0) return { status: 'applied', settlement };
  let secondaryFocus = settlement.secondaryFocus;
  if (secondaryFocus !== null) {
    const target = Math.ceil(secondaryFocus.activationPrimaryPopulation / SECONDARY_FOCUS_POPULATION_RULES.targetDivisor);
    const fill = Math.min(increment, Math.max(0, target - secondaryFocus.assignedPopulation));
    // BigInt protects increment + carry even at MAX_SAFE_INTEGER; no floating-point thirds.
    const carried = BigInt(increment - fill) + BigInt(secondaryFocus.splitRemainder);
    const divisor = BigInt(SECONDARY_FOCUS_POPULATION_RULES.splitDivisor);
    const remainder = Number(carried % divisor);
    secondaryFocus = Object.freeze({ ...secondaryFocus,
      assignedPopulation: secondaryFocus.assignedPopulation + fill + Number(carried / divisor),
      splitRemainder: remainder === 0 ? 0 : remainder === 1 ? 1 : 2 });
  }
  const result = Object.freeze({ ...settlement, population: settlement.population + increment, secondaryFocus });
  // Shared guard verifies the complete fixed-P history, not just local bounds.
  return isOrdinarySettlementRecord(result) ? { status: 'applied', settlement: result }
    : reject(input, 'arithmetic_overflow');
}

/** Current allocation facts only; no player-facing copy, slider or secondary output cap. */
export function getSecondaryFocusPopulationView(input: unknown): SecondaryFocusPopulationViewResult {
  if (isCloudSettlementRecord(input)) return { status: 'rejected', reason: 'cloud_development' };
  if (!isOrdinarySettlementRecord(input)) return { status: 'rejected', reason: 'invalid_input' };
  const secondary = input.secondaryFocus;
  const target = secondary === null ? null
    : Math.ceil(secondary.activationPrimaryPopulation / SECONDARY_FOCUS_POPULATION_RULES.targetDivisor);
  return { status: 'ready', view: Object.freeze({ totalPopulation: input.population,
    primaryPopulation: input.population - (secondary?.assignedPopulation ?? 0), primaryFocus: input.primaryFocus,
    secondaryFocus: secondary?.focus ?? null, secondaryPopulation: secondary?.assignedPopulation ?? 0,
    activationPrimaryPopulation: secondary?.activationPrimaryPopulation ?? null, activationTarget: target,
    fillRemaining: target === null || secondary === null ? 0 : Math.max(0, target - secondary.assignedPopulation),
    splitRemainder: secondary?.splitRemainder ?? 0, rules: SECONDARY_FOCUS_POPULATION_RULES }) };
}