import { describe, expect, it } from 'vitest';
import type { MercuryOverdriveTier, PlacedBuilding, ResourceStore } from '@app/core/models';
import { evaluateMercuryOverdrivePurchase } from './mercury-overdrive-purchase';

const zero: ResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
const tiers: MercuryOverdriveTier[] = [
  { tier: 1, label: 'Tier 1', cost: { commonOre: 20, rareMetals: 10, polarVolatiles: 0 },
    coveragePercent: 25, coverageMilestoneId: 'dyson_25_percent', outputMultiplier: 1.25 },
  { tier: 2, label: 'Tier 2', cost: { commonOre: 40, rareMetals: 20, polarVolatiles: 0 },
    coveragePercent: 50, coverageMilestoneId: 'dyson_50_percent', outputMultiplier: 1.5 },
];
const factory: PlacedBuilding = { id: 'factory-1', buildingId: 'factory', col: 0, row: 0,
  paidCost: zero, status: 'operational', buildProgressYears: 1, totalBuildYears: 1 };

function query(overrides: Partial<Parameters<typeof evaluateMercuryOverdrivePurchase>[0]> = {}) {
  return {
    building: factory, eligibleBuilding: true, currentTier: 0 as const, researched: true,
    completedMilestones: ['dyson_25_percent'], availableResources: {
      commonOre: 20, rareMetals: 10, polarVolatiles: 0,
    }, tiers, ...overrides,
  };
}

describe('evaluateMercuryOverdrivePurchase', () => {
  it('quotes the next sequential tier when coverage and unreserved stock are ready', () => {
    expect(evaluateMercuryOverdrivePurchase(query())).toEqual({ status: 'ready', tier: tiers[0] });
  });

  it('blocks purchases until the required milestone while retaining the next-tier quote', () => {
    expect(evaluateMercuryOverdrivePurchase(query({ completedMilestones: [] })))
      .toEqual({ status: 'rejected', reason: 'coverage_required', tier: tiers[0] });
  });

  it('rejects unaffordable purchases without treating reservations as available', () => {
    expect(evaluateMercuryOverdrivePurchase(query({ availableResources: zero })))
      .toEqual({ status: 'rejected', reason: 'insufficient_resources', tier: tiers[0] });
  });

  it('requires research and an operational eligible building', () => {
    expect(evaluateMercuryOverdrivePurchase(query({ researched: false })))
      .toMatchObject({ status: 'rejected', reason: 'research_required' });
    expect(evaluateMercuryOverdrivePurchase(query({ building: { ...factory, status: 'building' } })))
      .toMatchObject({ status: 'rejected', reason: 'building_not_operational' });
    expect(evaluateMercuryOverdrivePurchase(query({ eligibleBuilding: false })))
      .toMatchObject({ status: 'rejected', reason: 'ineligible_building' });
  });

  it('requires tier 1 before tier 2 and applies the second coverage milestone', () => {
    expect(evaluateMercuryOverdrivePurchase(query({
      currentTier: 1, completedMilestones: ['dyson_25_percent', 'dyson_50_percent'],
      availableResources: { commonOre: 40, rareMetals: 20, polarVolatiles: 0 },
    }))).toEqual({ status: 'ready', tier: tiers[1] });
    expect(evaluateMercuryOverdrivePurchase(query({
      currentTier: 1, completedMilestones: ['dyson_25_percent'],
      availableResources: { commonOre: 40, rareMetals: 20, polarVolatiles: 0 },
    }))).toMatchObject({ status: 'rejected', reason: 'coverage_required' });
  });
});
