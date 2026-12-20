const REFERENCE_POPULATION = 10_000_000;

/** Presentation-only, continuous growth with diminishing visual returns. */
export function getColonizationPopulationFraction(population: number): number {
  if (!Number.isFinite(population) || population < 0) {
    throw new RangeError('Settlement population must be nonnegative and finite');
  }
  return Math.min(1, Math.log1p(population) / Math.log1p(REFERENCE_POPULATION));
}

export function getColonizationMarkerScale(population: number): number {
  return 0.8 + 0.8 * getColonizationPopulationFraction(population);
}
