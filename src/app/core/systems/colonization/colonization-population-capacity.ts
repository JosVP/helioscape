import type { OrdinaryPopulationCapacityResult } from '../../models/colonization-population-capacity.model';
import { isOrdinaryPopulationCapacityQuery } from '../../models/colonization-population-capacity.validation';
import { multiplyEconomyAmounts, withEconomyArithmetic } from '../../models/colonization-economy-arithmetic';

/** Sole ordinary capacity resolver; zero-star capacity is an authored sealed-pioneer value. */
export function resolveOrdinaryPopulationCapacity(input: unknown): OrdinaryPopulationCapacityResult {
  if (!isOrdinaryPopulationCapacityQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.populationTuning == null) return { status: 'approval_required', reason: 'population_tuning' };
  if (input.habitabilityStars === 0) {
    const capacity = input.populationTuning.zeroHabitabilitySealedCapacity;
    return { status: 'ready', softCapacity: capacity, factors: { kind: 'sealed_pioneer', capacity } };
  }
  if (input.regionSize.read.status === 'unavailable') return { status: 'approval_required', reason: 'region_size' };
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
  return { status: 'ready', softCapacity, factors: { kind: 'area_scaled', ...factors } };
}