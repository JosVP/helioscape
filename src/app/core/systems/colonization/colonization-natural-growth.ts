import type { NaturalGrowthResult } from '../../models/colonization-natural-growth.model';
import { isNaturalGrowthQuery } from '../../models/colonization-natural-growth.validation';
import { resolveOrdinaryPopulationCapacity } from './colonization-population-capacity';
import { addEconomyAmounts, divideEconomyAmounts, multiplyEconomyAmounts,
  withEconomyArithmetic } from '../../models/colonization-economy-arithmetic';

/** One fractional year proposal only. Caller owns whole-resident credit and carry.
 * Focus-neutral approved square-root pressure; no hard cap, fees or birth funding gate.
 */
export function getNaturalGrowthIncrement(input: unknown): NaturalGrowthResult {
  if (!isNaturalGrowthQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  const capacity = resolveOrdinaryPopulationCapacity({ planetId: input.planetId, regionId: input.regionId,
    regionSize: input.regionSize, habitabilityStars: input.habitabilityStars,
    populationTuning: input.populationTuning ?? null });
  if (capacity.status !== 'ready') return capacity;
  if (input.growthTuning == null) return { status: 'approval_required', reason: 'natural_growth_tuning' };
  const tuning = input.growthTuning;
  return withEconomyArithmetic((): NaturalGrowthResult => {
    const ease = addEconomyAmounts(tuning.baseGrowthEase,
      multiplyEconomyAmounts(input.habitabilityStars, tuning.habitabilityEasePerStar));
    const ratio = input.population / capacity.softCapacity;
    const pressure = Number.isFinite(ratio) ? Math.sqrt(ratio)
      : divideEconomyAmounts(Math.sqrt(input.population), Math.sqrt(capacity.softCapacity));
    // Dimensionless pressure permits ordinary IEEE rounding of 1 + huge pressure;
    // this is not spendable accounting or a lost resident/resource credit.
    const annualGrowthRate = divideEconomyAmounts(multiplyEconomyAmounts(tuning.baseAnnualGrowthRate, ease),
      1 + pressure);
    const increment = multiplyEconomyAmounts(input.population, annualGrowthRate);
    if (increment > Number.MAX_SAFE_INTEGER - input.population) {
      return { status: 'rejected', reason: 'arithmetic_overflow' };
    }
    return { status: 'proposed', increment, annualGrowthRate, softCapacity: capacity.softCapacity };
  });
}