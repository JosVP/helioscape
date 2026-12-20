import type { MercuryOverdriveTier, PlacedBuilding, ResourceStore } from '@app/core/models';

export type MercuryOverdrivePurchaseBlocker =
  | 'unknown_building'
  | 'ineligible_building'
  | 'building_not_operational'
  | 'research_required'
  | 'maximum_tier'
  | 'configuration_unavailable'
  | 'coverage_required'
  | 'insufficient_resources';

export type MercuryOverdrivePurchaseEvaluation =
  | { readonly status: 'ready'; readonly tier: MercuryOverdriveTier }
  | { readonly status: 'rejected'; readonly reason: MercuryOverdrivePurchaseBlocker;
    readonly tier: MercuryOverdriveTier | null };

export interface MercuryOverdrivePurchaseQuery {
  readonly building: PlacedBuilding | undefined;
  readonly eligibleBuilding: boolean;
  readonly currentTier: 0 | 1 | 2;
  readonly researched: boolean;
  readonly completedMilestones: readonly string[];
  readonly availableResources: Readonly<ResourceStore>;
  readonly tiers: readonly MercuryOverdriveTier[];
}

export function evaluateMercuryOverdrivePurchase(
  query: MercuryOverdrivePurchaseQuery,
): MercuryOverdrivePurchaseEvaluation {
  if (!query.building) return rejected('unknown_building');
  if (!query.eligibleBuilding) return rejected('ineligible_building');
  const tier = query.tiers.find(item => item.tier === query.currentTier + 1) ?? null;
  if (query.building.status !== 'operational') return rejected('building_not_operational', tier);
  if (!query.researched) return rejected('research_required', tier);
  if (query.currentTier === 2) return rejected('maximum_tier');
  if (!tier || !isValidTier(tier)) return rejected('configuration_unavailable');
  if (!query.completedMilestones.includes(tier.coverageMilestoneId)) {
    return rejected('coverage_required', tier);
  }
  if (!canAfford(query.availableResources, tier.cost)) {
    return rejected('insufficient_resources', tier);
  }
  return { status: 'ready', tier };
}

function isValidTier(tier: MercuryOverdriveTier): boolean {
  const costs = [tier.cost.commonOre, tier.cost.rareMetals, tier.cost.polarVolatiles];
  return Number.isFinite(tier.outputMultiplier) && tier.outputMultiplier >= 1
    && Number.isSafeInteger(tier.coveragePercent) && tier.coveragePercent > 0
    && tier.coverageMilestoneId.length > 0
    && costs.every(cost => Number.isSafeInteger(cost) && cost >= 0)
    && costs.some(cost => cost > 0);
}

function canAfford(available: Readonly<ResourceStore>, cost: Readonly<ResourceStore>): boolean {
  return available.commonOre >= cost.commonOre
    && available.rareMetals >= cost.rareMetals
    && available.polarVolatiles >= cost.polarVolatiles;
}

function rejected(
  reason: MercuryOverdrivePurchaseBlocker,
  tier: MercuryOverdriveTier | null = null,
): MercuryOverdrivePurchaseEvaluation {
  return { status: 'rejected', reason, tier };
}
