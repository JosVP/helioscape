import type { CloudNaturalGrowthResult, ColonyNaturalGrowthTuning,
  NaturalGrowthResult, TerminatorNaturalGrowthResult } from '../../models/colonization-natural-growth.model';
import { isCloudNaturalGrowthQuery, isNaturalGrowthQuery,
  isTerminatorNaturalGrowthQuery } from '../../models/colonization-natural-growth.validation';
import { resolveOrdinaryPopulationCapacity } from './colonization-population-capacity';
import { addEconomyAmounts, divideEconomyAmounts, multiplyEconomyAmounts,
  withEconomyArithmetic } from '../../models/colonization-economy-arithmetic';

export function getNaturalGrowthIncrement(input: unknown): NaturalGrowthResult {
  if (!isNaturalGrowthQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  const capacity = resolveOrdinaryPopulationCapacity({ planetId: input.planetId, regionId: input.regionId,
    regionSize: input.regionSize, habitabilityStars: input.habitabilityStars,
    populationTuning: input.populationTuning ?? null });
  if (capacity.status !== 'ready') return capacity;
  if (input.growthTuning == null) return { status: 'approval_required', reason: 'natural_growth_tuning' };
  const curve = calculateGrowthCurve(input.population, capacity.softCapacity,
    input.habitabilityStars, input.growthTuning);
  return curve.status === 'ready'
    ? { status: 'proposed', increment: curve.increment, annualGrowthRate: curve.annualGrowthRate,
      softCapacity: capacity.softCapacity }
    : curve;
}

export function getCloudNaturalGrowthIncrement(input: unknown): CloudNaturalGrowthResult {
  if (!isCloudNaturalGrowthQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.growthTuning == null) return { status: 'approval_required', reason: 'natural_growth_tuning' };
  const curve = calculateGrowthCurve(input.population, input.hardCapacity, 3, input.growthTuning);
  return curve.status === 'ready'
    ? { status: 'proposed', increment: curve.increment, annualGrowthRate: curve.annualGrowthRate,
      hardCapacity: input.hardCapacity }
    : curve;
}

export function getTerminatorNaturalGrowthIncrement(input: unknown): TerminatorNaturalGrowthResult {
  if (!isTerminatorNaturalGrowthQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.growthTuning == null) return { status: 'approval_required', reason: 'natural_growth_tuning' };
  const curve = calculateGrowthCurve(input.population, input.capacity, 3, input.growthTuning);
  return curve.status === 'ready'
    ? { status: 'proposed', increment: curve.increment, annualGrowthRate: curve.annualGrowthRate,
      capacity: input.capacity }
    : curve;
}

type GrowthCurveResult = { readonly status: 'ready'; readonly increment: number;
  readonly annualGrowthRate: number } | { readonly status: 'rejected';
  readonly reason: 'arithmetic_overflow' | 'arithmetic_precision' };

function calculateGrowthCurve(population: number, capacity: number, habitabilityStars: number,
  tuning: ColonyNaturalGrowthTuning): GrowthCurveResult {
  return withEconomyArithmetic((): GrowthCurveResult => {
    const ease = addEconomyAmounts(tuning.baseGrowthEase,
      multiplyEconomyAmounts(habitabilityStars, tuning.habitabilityEasePerStar));
    const ratio = population / capacity;
    const pressure = Number.isFinite(ratio) ? Math.sqrt(ratio)
      : divideEconomyAmounts(Math.sqrt(population), Math.sqrt(capacity));
    const annualGrowthRate = divideEconomyAmounts(multiplyEconomyAmounts(tuning.baseAnnualGrowthRate, ease),
      1 + pressure);
    const increment = multiplyEconomyAmounts(population, annualGrowthRate);
    if (increment > Number.MAX_SAFE_INTEGER - population) {
      return { status: 'rejected', reason: 'arithmetic_overflow' };
    }
    return { status: 'ready', increment, annualGrowthRate };
  });
}