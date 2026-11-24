import type { NaturalGrowthResult } from '../../models/colonization-natural-growth.model';
import { isNaturalGrowthQuery } from '../../models/colonization-natural-growth.validation';
import { getOrdinarySoftCapacity } from './colonization-tier';

/** One incremental year only. Caller owns checkpoints, role policy and eventual funding. */
export function getNaturalGrowthIncrement(input: unknown): NaturalGrowthResult {
  if (!isNaturalGrowthQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.habitabilityStars === 0) return { status: 'approval_required', reason: 'zero_habitability' };
  if (input.populationTuning == null) return { status: 'approval_required', reason: 'population_tuning' };
  if (input.growthTuning == null) return { status: 'approval_required', reason: 'natural_growth_tuning' };
  if (input.roleModifier == null) return { status: 'approval_required', reason: 'role_modifier' };
  const capacity = getOrdinarySoftCapacity(input.habitabilityStars, input.populationTuning);
  if (capacity === null) return { status: 'rejected', reason: 'arithmetic_overflow' };
  const tuning = input.growthTuning;
  const contribution = input.habitabilityStars * tuning.habitabilityEasePerStar;
  const ease = tuning.baseGrowthEase + contribution;
  const pressure = Math.pow(input.population / capacity, tuning.diminishingExponent);
  const denominator = 1 + pressure;
  const baseRate = tuning.baseAnnualGrowthRate * ease;
  const focusRate = baseRate * tuning.growthByFocus[input.primaryFocus];
  const adjustedRate = focusRate * input.roleModifier;
  const annualGrowthRate = adjustedRate / denominator;
  const proposed = input.population * annualGrowthRate;
  const intermediate = [contribution, ease, pressure, denominator, baseRate, focusRate,
    adjustedRate, annualGrowthRate, proposed];
  if (!intermediate.every(Number.isFinite) || annualGrowthRate <= 0) {
    return { status: 'rejected', reason: 'arithmetic_overflow' };
  }
  // Flooring may yield zero for tiny populations; never round up a free resident.
  const increment = Math.floor(proposed);
  if (!Number.isSafeInteger(increment) || increment < 0
    || increment > Number.MAX_SAFE_INTEGER - input.population) {
    return { status: 'rejected', reason: 'arithmetic_overflow' };
  }
  return { status: 'proposed', increment, annualGrowthRate, softCapacity: capacity };
}