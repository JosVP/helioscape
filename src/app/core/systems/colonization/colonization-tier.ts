import type { OrdinaryPopulationCapacityQuery } from '../../models/colonization-population-capacity.model';
import type { OrdinaryPopulationCapacityFactors } from '../../models/colonization-population-capacity.model';
import type { ColonyPopulationTuning } from '../../models/colonization-population-tuning.model';
import type { SettlementTier } from '../../models/colonization-settlement.model';
import type { CloudSettlementTierResult, SettlementTierResult } from '../../models/colonization-tier.model';
import { isCloudSettlementTierQuery, isOrdinaryTierQuery, isSettlementTierQuery } from '../../models/colonization-tier.validation';
import { ceilPopulationThreshold } from './colonization-population-math';
import { resolveOrdinaryPopulationCapacity } from './colonization-population-capacity';

/** Derived capacity may be fractional; only actual resident counts must be safe integers.
 * Safe arithmetic only, not a finite ordinary population limit.
 */
export function getOrdinarySoftCapacity(query: OrdinaryPopulationCapacityQuery): number | null {
  const result = resolveOrdinaryPopulationCapacity(query);
  return result.status === 'ready' ? result.softCapacity : null;
}

export function getOrdinarySettlementTier(input: unknown): SettlementTierResult {
  if (!isOrdinaryTierQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  const capacity = resolveOrdinaryPopulationCapacity({ planetId: input.planetId, regionId: input.regionId,
    habitabilityStars: input.habitabilityStars, regionSize: input.regionSize,
    populationTuning: input.populationTuning ?? null });
  if (capacity.status !== 'ready') return capacity;
  if (input.populationTuning == null) return { status: 'approval_required', reason: 'population_tuning' };
  if (input.economyTuning == null) return { status: 'approval_required', reason: 'economy_tuning' };
  let tier: SettlementTier = 'pioneer';
  const tiers = ['established', 'developed', 'highly_developed'] as const;
  for (const candidate of tiers) {
    const threshold = getSettlementTierThreshold(capacity.factors, input.populationTuning, candidate);
    if (threshold === null) {
      return { status: 'rejected', reason: 'arithmetic_overflow' };
    }
    if (input.population >= threshold) tier = candidate;
  }
  return { status: 'ready', tier, softCapacity: capacity.softCapacity, capacityFactors: capacity.factors,
    outputModifier: input.economyTuning.tierModifiers[tier] };
}

export function getCloudSettlementTier(input: unknown): CloudSettlementTierResult {
  if (!isCloudSettlementTierQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  const { population, populationConfig } = input;
  const { establishedThreshold, developedThreshold, highlyDevelopedThreshold, hardCapacity } = populationConfig;
  const tier = population >= highlyDevelopedThreshold ? 'highly_developed'
    : population >= developedThreshold ? 'developed'
      : population >= establishedThreshold ? 'established' : 'pioneer';
  const nextThreshold = tier === 'pioneer' ? establishedThreshold
    : tier === 'established' ? developedThreshold
      : tier === 'developed' ? highlyDevelopedThreshold : null;
  return { status: 'ready', tier, hardCapacity, nextThreshold };
}

export function getNextSettlementTier(tier: SettlementTier): Exclude<SettlementTier, 'pioneer'> | null {
  switch (tier) {
    case 'pioneer': return 'established';
    case 'established': return 'developed';
    case 'developed': return 'highly_developed';
    case 'highly_developed': return null;
  }
}

export function getSettlementTierThreshold(factors: OrdinaryPopulationCapacityFactors,
  tuning: ColonyPopulationTuning, tier: Exclude<SettlementTier, 'pioneer'>): number | null {
  return factors.kind === 'sealed_pioneer'
    ? ceilPopulationThreshold(1, factors.capacity, tuning.tierThresholds[tier], 1)
    : ceilPopulationThreshold(factors.habitabilityStars, factors.perStarCapacity,
      tuning.tierThresholds[tier], factors.sizeMultiplier);
}

/** Record adapter validates identity/environment and prevents cloud reuse of ordinary rules. */
export function getSettlementTier(input: unknown): SettlementTierResult {
  if (!isSettlementTierQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.settlement.kind === 'cloud') return { status: 'approval_required', reason: 'cloud_development' };
  return getOrdinarySettlementTier({ population: input.settlement.population,
    planetId: input.settlement.planetId, regionId: input.settlement.regionId, regionSize: input.regionSize,
    habitabilityStars: input.habitabilityStars, populationTuning: input.populationTuning ?? null,
    economyTuning: input.economyTuning ?? null });
}