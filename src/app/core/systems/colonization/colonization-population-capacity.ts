import type { OrdinaryPopulationCapacityResult } from '../../models/colonization-population-capacity.model';
import { isOrdinaryPopulationCapacityQuery } from '../../models/colonization-population-capacity.validation';
import { multiplyEconomyAmounts, withEconomyArithmetic } from '../../models/colonization-economy-arithmetic';

/** Sole ordinary capacity formula. No focus, matching-role stars or exceptional baseline. */
export function resolveOrdinaryPopulationCapacity(input: unknown): OrdinaryPopulationCapacityResult {
  if (!isOrdinaryPopulationCapacityQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.regionSize.read.status === 'unavailable') return { status: 'approval_required', reason: 'region_size' };
  if (input.habitabilityStars === 0) return { status: 'approval_required', reason: 'zero_star_size_policy' };
  if (input.populationTuning == null) return { status: 'approval_required', reason: 'population_tuning' };
  const factors = { habitabilityStars: input.habitabilityStars,
    perStarCapacity: input.populationTuning.softCapacityPerHabitabilityStar,
    sizeMultiplier: input.regionSize.read.multiplier };
  // Recover all original factors before final rounding; intermediate range loss
  // must not reject a positive representable final capacity.
  const product = withEconomyArithmetic(() => multiplyEconomyAmounts(
    factors.perStarCapacity, factors.sizeMultiplier, factors.habitabilityStars));
  if (typeof product !== 'number') return product;
  const softCapacity = product;
  if (!Number.isFinite(softCapacity) || softCapacity > Number.MAX_SAFE_INTEGER) {
    return { status: 'rejected', reason: 'arithmetic_overflow' };
  }
  return { status: 'ready', softCapacity, factors };
}