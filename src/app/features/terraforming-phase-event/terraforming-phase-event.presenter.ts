import type { TerraformingCost } from '@app/core/models';

export function formatTerraformingCost(cost: TerraformingCost): string {
  const parts: string[] = [];
  if (cost.commonOre) parts.push(`${cost.commonOre} ore`);
  if (cost.rareMetals) parts.push(`${cost.rareMetals} metals`);
  if (cost.polarVolatiles) parts.push(`${cost.polarVolatiles} volatiles`);
  if (cost.dysonPercent) parts.push(`${cost.dysonPercent}% Dyson`);
  if (cost.mercuryComponents) parts.push(`${cost.mercuryComponents} components`);
  return parts.join(' + ') || 'Free';
}
