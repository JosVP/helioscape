import type { NumericRange, ResourceStore, TerraformingCost } from '@app/core/models';
import { quoteMercuryPayment } from '../../models/mercury-payment';

export const EUROPA_REDIRECTION_COMPONENT_IDS = [
  'europa_anchoring_network',
  'europa_redirection_array',
  'europa_guidance_fleet',
] as const;

export function rollEuropaSolarDay(range: NumericRange): number {
  return range.min + Math.random() * (range.max - range.min);
}

export function rollEuropaOceanCoverage(range: NumericRange): number {
  if (!Number.isSafeInteger(range.min) || !Number.isSafeInteger(range.max)
    || range.min < 0 || range.max > 100 || range.max < range.min) {
    throw new RangeError('Invalid impact ocean coverage range');
  }
  return range.min + Math.floor(Math.random() * (range.max - range.min + 1));
}

export function canFundEuropaRedirection(
  available: ResourceStore,
  impactCost: TerraformingCost,
  componentCosts: readonly (ResourceStore | undefined)[],
  multiplier = 1,
  paidCosts: readonly ResourceStore[] = [],
): boolean {
  const total = getEuropaRedirectionCost(impactCost, componentCosts, multiplier, paidCosts);
  return total !== null && available.commonOre >= total.commonOre && available.rareMetals >= total.rareMetals &&
    available.polarVolatiles >= total.polarVolatiles;
}

export function getEuropaRedirectionCost(
  impactCost: TerraformingCost,
  componentCosts: readonly (ResourceStore | undefined)[],
  multiplier = 1,
  paidCosts: readonly ResourceStore[] = [],
  paymentMultiplier = 1,
): ResourceStore | null {
  if (impactCost.mercuryComponents !== undefined || impactCost.dysonPercent !== undefined
    || !Number.isFinite(multiplier) || multiplier < 1
    || componentCosts.some((cost) => cost === undefined)) return null;
  const amounts = [impactCost.commonOre ?? 0, impactCost.rareMetals ?? 0,
    impactCost.polarVolatiles ?? 0, ...componentCosts.flatMap(cost =>
      cost ? [cost.commonOre, cost.rareMetals, cost.polarVolatiles] : []),
    ...paidCosts.flatMap(cost => [cost.commonOre, cost.rareMetals, cost.polarVolatiles])];
  if (!amounts.every(value => Number.isSafeInteger(value) && value >= 0)) return null;
  const total = componentCosts.reduce<ResourceStore>((sum, cost) => ({
    commonOre: sum.commonOre + (cost?.commonOre ?? 0),
    rareMetals: sum.rareMetals + (cost?.rareMetals ?? 0),
    polarVolatiles: sum.polarVolatiles + (cost?.polarVolatiles ?? 0),
  }), {
    commonOre: impactCost.commonOre ?? 0,
    rareMetals: impactCost.rareMetals ?? 0,
    polarVolatiles: impactCost.polarVolatiles ?? 0,
  });
  const paid = paidCosts.reduce<ResourceStore>((sum, cost) => ({
    commonOre: sum.commonOre + cost.commonOre,
    rareMetals: sum.rareMetals + cost.rareMetals,
    polarVolatiles: sum.polarVolatiles + cost.polarVolatiles,
  }), { commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
  const due = {
    commonOre: total.commonOre * multiplier - paid.commonOre,
    rareMetals: total.rareMetals * multiplier - paid.rareMetals,
    polarVolatiles: total.polarVolatiles * multiplier - paid.polarVolatiles,
  };
  if (!Object.values(due).every(value => Number.isFinite(value) && value >= 0)) return null;
  try { return quoteMercuryPayment(due, paymentMultiplier); }
  catch (error) { if (error instanceof RangeError) return null; throw error; }
}
