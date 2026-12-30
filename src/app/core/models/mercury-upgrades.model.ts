import type { ResourceStore } from './mercury-state.model';

export type MercuryUpgradeEffect =
  | 'mining_rate_multiplier'
  | 'refinery_yield_multiplier'
  | 'dyson_multiplier';

export interface MercuryUpgrade {
  id: string;
  displayName: string;
  description: string;
  cost: ResourceStore;
  prerequisites: string[];
  unlockCondition: string | null;
  effectType: MercuryUpgradeEffect;
  effectValue: number;
}

interface MercuryOverdriveTierData {
  label: string;
  cost: ResourceStore;
  outputMultiplier: number;
}

export type MercuryOverdriveTier = MercuryOverdriveTierData & (
  | { tier: 1; coveragePercent?: never; coverageMilestoneId?: never }
  | { tier: 2; coveragePercent: number; coverageMilestoneId: string }
);

export interface MercuryUpgradesData {
  upgrades: MercuryUpgrade[];
  overdrive: { tiers: MercuryOverdriveTier[] };
  molecularFabrication: { mercuryMinedResourceCostMultiplier: number };
}

export function isValidMercuryOverdriveTier(tier: MercuryOverdriveTier): boolean {
  if (!tier?.cost || typeof tier.label !== 'string' || !tier.label.trim()
    || !Number.isFinite(tier.outputMultiplier) || tier.outputMultiplier < 1) return false;
  const costs = [tier.cost.commonOre, tier.cost.rareMetals, tier.cost.polarVolatiles];
  if (!costs.every(cost => Number.isSafeInteger(cost) && cost >= 0)
    || !costs.some(cost => cost > 0)) return false;
  if (tier.tier === 1) return tier.coveragePercent === undefined && tier.coverageMilestoneId === undefined;
  return tier.tier === 2 && Number.isSafeInteger(tier.coveragePercent)
    && tier.coveragePercent > 0 && tier.coveragePercent <= 100
    && typeof tier.coverageMilestoneId === 'string' && tier.coverageMilestoneId.length > 0;
}
