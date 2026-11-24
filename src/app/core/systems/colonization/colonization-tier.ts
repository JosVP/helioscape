import type { ColonyPopulationTuning } from '../../models/colonization-population-tuning.model';
import type { SettlementTier } from '../../models/colonization-settlement.model';
import type { SettlementTierResult } from '../../models/colonization-tier.model';
import { isColonyPopulationTuning } from '../../models/colonization-economy.validation';
import { isHabitabilityStarCount, isOrdinaryTierQuery, isSettlementTierQuery } from '../../models/colonization-tier.validation';
import { ceilPopulationThreshold } from './colonization-population-math';

/** Derived capacity may be fractional; only actual resident counts must be safe integers.
 * Safe arithmetic only, not a finite ordinary population limit.
 */
export function getOrdinarySoftCapacity(stars: number, tuning: ColonyPopulationTuning): number | null {
  if (!isHabitabilityStarCount(stars) || stars === 0 || !isColonyPopulationTuning(tuning)) return null;
  const capacity = stars * tuning.softCapacityPerHabitabilityStar;
  return Number.isFinite(capacity) && capacity > 0 && capacity <= Number.MAX_SAFE_INTEGER ? capacity : null;
}

export function getOrdinarySettlementTier(input: unknown): SettlementTierResult {
  if (!isOrdinaryTierQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.habitabilityStars === 0) return { status: 'approval_required', reason: 'zero_habitability' };
  if (input.populationTuning == null) return { status: 'approval_required', reason: 'population_tuning' };
  if (input.economyTuning == null) return { status: 'approval_required', reason: 'economy_tuning' };
  const capacity = getOrdinarySoftCapacity(input.habitabilityStars, input.populationTuning);
  if (capacity === null) return { status: 'rejected', reason: 'arithmetic_overflow' };
  let tier: SettlementTier = 'pioneer';
  const tiers = ['established', 'developed', 'highly_developed'] as const;
  for (const candidate of tiers) {
    const threshold = ceilPopulationThreshold(input.habitabilityStars,
      input.populationTuning.softCapacityPerHabitabilityStar, input.populationTuning.tierThresholds[candidate]);
    if (threshold === null) {
      return { status: 'rejected', reason: 'arithmetic_overflow' };
    }
    if (input.population >= threshold) tier = candidate;
  }
  return { status: 'ready', tier, softCapacity: capacity,
    outputModifier: input.economyTuning.tierModifiers[tier] };
}

/** Record adapter validates identity/environment and prevents cloud reuse of ordinary rules. */
export function getSettlementTier(input: unknown): SettlementTierResult {
  if (!isSettlementTierQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.settlement.kind === 'cloud') return { status: 'approval_required', reason: 'cloud_development' };
  return getOrdinarySettlementTier({ population: input.settlement.population,
    habitabilityStars: input.habitabilityStars, populationTuning: input.populationTuning ?? null,
    economyTuning: input.economyTuning ?? null });
}