import type { ResourceStore } from '@app/core/models';

export const DYSON_ENERGY_PER_PANEL: Readonly<Record<'basic' | 'mid' | 'hardened', number>> = {
  basic: 1e12,
  mid: 2.5e12,
  hardened: 5e12,
};

export const TOTAL_PANELS_FOR_FULL_COVERAGE = 1000;
export const BASE_DYSON_PANELS_PER_YEAR = 2;
export const ORE_PER_DYSON_PANEL = 1;
export const DYSON_CME_CHANCE_PER_YEAR = 0.005;
export const DYSON_CME_DAMAGE_FRACTION = 0.02;

export const DYSON_UPGRADE_COST_MID: Readonly<ResourceStore> = {
  commonOre: 0,
  rareMetals: 50,
  polarVolatiles: 0,
};

export const DYSON_UPGRADE_COST_HARDENED: Readonly<ResourceStore> = {
  commonOre: 0,
  rareMetals: 150,
  polarVolatiles: 20,
};

export const DYSON_COVERAGE_MILESTONES: ReadonlyArray<{
  readonly percent: number;
  readonly milestoneId: string;
}> = [
  { percent: 10, milestoneId: 'dyson_10_percent' },
  { percent: 25, milestoneId: 'dyson_25_percent' },
  { percent: 50, milestoneId: 'dyson_50_percent' },
  { percent: 100, milestoneId: 'dyson_100_percent' },
];
