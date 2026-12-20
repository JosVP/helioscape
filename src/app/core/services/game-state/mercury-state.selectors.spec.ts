import { describe, expect, it, vi } from 'vitest';
import type { MercuryBuilding } from '@app/core/services/data.service';
import type { DataService } from '@app/core/services/data.service';
import type { MercuryMinerState, MercuryMiningLocation, PlacedBuilding } from '@app/core/models';
import { computeMercuryResourceRates } from './mercury-state.selectors';

const rig: MercuryBuilding = {
  id: 'mining_outpost', displayName: 'Mining Rig', description: '', category: 'buildings',
  cost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, energyDrawGw: 2,
  buildTimeYears: 3, repeatable: true, maxInstances: null, unlockCondition: null,
  placementRule: 'flat', minerCapacity: 3,
  effects: [{ type: 'resource_rate', resourceId: 'commonOre', rate: 5 }],
};

const placed: PlacedBuilding = {
  id: 'rig-1', buildingId: 'mining_outpost', col: 10, row: 10,
  paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
  status: 'operational', buildProgressYears: 3, totalBuildYears: 3,
};

function dataFake() {
  return {
    getMercuryMapData: vi.fn(() => ({
      slots: [{ id: 'ore-slot', col: 10, row: 10 }, { id: 'second-slot', col: 11, row: 10 }],
    })),
    getMercuryBuilding: vi.fn(() => rig),
    getMercuryOverdriveTier: vi.fn((tier: 1 | 2) => ({
      tier, label: '', cost: { commonOre: 1, rareMetals: 1, polarVolatiles: 0 },
      coveragePercent: tier === 1 ? 25 : 50, coverageMilestoneId: '',
      outputMultiplier: tier === 1 ? 1.25 : 1.5,
    })),
    getMercuryMiningLocation: vi.fn((): MercuryMiningLocation | undefined => undefined),
  };
}

describe('computeMercuryResourceRates', () => {
  it('produces nothing from a refinery with no assigned miners', () => {
    const miners: MercuryMinerState = { poolCount: 1, assignments: {} };

    expect(computeMercuryResourceRates(
      [placed], miners, {}, {}, dataFake() as unknown as DataService,
    ))
      .toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
  });

  it('multiplies refinery output by assigned miners and upgrades', () => {
    const miners: MercuryMinerState = { poolCount: 0, assignments: { 'ore-slot': 2 } };

    expect(computeMercuryResourceRates([placed], miners, {
      mining_rate_multiplier: 1.25,
      refinery_yield_multiplier: 1.2,
    }, {}, dataFake() as unknown as DataService).commonOre).toBe(15);
  });

  it('applies purchased overdrive only to the upgraded refinery', () => {
    const miners: MercuryMinerState = { poolCount: 0,
      assignments: { 'ore-slot': 2, 'second-slot': 2 } };
    const second = { ...placed, id: 'rig-2', col: 11 };

    expect(computeMercuryResourceRates([placed, second], miners, {},
      { 'rig-1': 1 }, dataFake() as unknown as DataService).commonOre).toBe(22.5);
  });

  it('splits mining output using the resource field ore ratios', () => {
    const miners: MercuryMinerState = { poolCount: 0, assignments: { 'ore-slot': 1 } };
    const data = dataFake();
    data.getMercuryMiningLocation.mockReturnValue({
      slotId: 'ore-slot',
      resourceType: 'commonOre',
      oreRatios: { commonOre: 0.7, rareMetals: 0.3, polarVolatiles: 0 },
      oreRatioDisplay: '70% common ore · 30% rare metals',
      adjacentRefinerySlots: [],
    });

    expect(computeMercuryResourceRates(
      [placed], miners, {}, {}, data as unknown as DataService,
    )).toEqual({ commonOre: 3.5, rareMetals: 1.5, polarVolatiles: 0 });
  });
});
