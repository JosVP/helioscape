import type { NumericRange, ResourceStore, TerraformingCost } from '@app/core/models';

export const EUROPA_REDIRECTION_COMPONENT_IDS = [
  'europa_anchoring_network',
  'europa_redirection_array',
  'europa_guidance_fleet',
] as const;

export function rollEuropaSolarDay(range: NumericRange): number {
  return range.min + Math.random() * (range.max - range.min);
}

export function canFundEuropaRedirection(
  available: ResourceStore,
  impactCost: TerraformingCost,
  componentCosts: readonly (ResourceStore | undefined)[],
): boolean {
  if (componentCosts.some((cost) => cost === undefined)) return false;
  const total = componentCosts.reduce<ResourceStore>((sum, cost) => ({
    commonOre: sum.commonOre + (cost?.commonOre ?? 0),
    rareMetals: sum.rareMetals + (cost?.rareMetals ?? 0),
    polarVolatiles: sum.polarVolatiles + (cost?.polarVolatiles ?? 0),
  }), {
    commonOre: impactCost.commonOre ?? 0,
    rareMetals: impactCost.rareMetals ?? 0,
    polarVolatiles: impactCost.polarVolatiles ?? 0,
  });
  return available.commonOre >= total.commonOre && available.rareMetals >= total.rareMetals &&
    available.polarVolatiles >= total.polarVolatiles;
}
