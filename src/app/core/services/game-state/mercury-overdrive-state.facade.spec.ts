import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import type { MercuryOverdriveTier, ResourceStore } from '@app/core/models';
import { marsColonization, preparedColonizationContracts, venusColonization } from '@app/core/testing/colonization-test-data';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';

const tiers: MercuryOverdriveTier[] = [
  { tier: 1, label: 'Tier 1', cost: { commonOre: 20, rareMetals: 10, polarVolatiles: 0 },
    outputMultiplier: 1.25 },
  { tier: 2, label: 'Tier 2', cost: { commonOre: 40, rareMetals: 20, polarVolatiles: 0 },
    coveragePercent: 50, coverageMilestoneId: 'dyson_50_percent', outputMultiplier: 1.5 },
];
const zero: ResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

afterEach(() => TestBed.resetTestingModule());

function createState(): GameStateService {
  TestBed.configureTestingModule({ providers: [
    GameStateService,
    { provide: DataService, useValue: {
      getAllPlanets: () => [],
      getAllColonizationPlanets: () => [marsColonization, venusColonization],
      getColonizationShared: () => ({ developmentStages: [] }),
      getColonizationContractDefinitions: () => preparedColonizationContracts,
      getAllMercuryOverdriveTiers: () => tiers,
      getMercuryBuilding: (id: string) => ({ id, minerCapacity: 0, cost: zero,
        maxInstances: null, unlockCondition: null }),
      getMercuryOverdriveTier: (tier: 1 | 2) => tiers.find(item => item.tier === tier),
    } },
  ] });
  const state = TestBed.inject(GameStateService);
  state.reset();
  return state;
}

describe('Mercury overdrive state facade', () => {
  it('charges each retrofit once, records annual actuals, and retains per-building tiers', () => {
    const state = createState();
    state.updateMercuryResources({ commonOre: 100, rareMetals: 100 });
    state.unlockTech('overdrive');
    for (const id of ['factory-1', 'factory-2']) {
      expect(state.placeMercuryBuilding({ id, buildingId: 'factory', col: 0, row: 0,
        paidCost: zero, status: 'operational', buildProgressYears: 1, totalBuildYears: 1 })).toBe(true);
    }

    expect(state.purchaseMercuryBuildingOverdrive('factory-1', 1)).toBe(true);
    expect(state.purchaseMercuryBuildingOverdrive('factory-1', 1)).toBe(false);
    expect(state.mercuryBuildingOverdriveTiers()).toEqual({ 'factory-1': 1 });
    expect(state.mercuryResources()).toEqual({ commonOre: 80, rareMetals: 90, polarVolatiles: 0 });
    expect(state.mercuryFabricationSpeedMultiplier()).toBeCloseTo(Math.sqrt(2) * 1.125);

    expect(state.purchaseMercuryBuildingOverdrive('factory-1', 2)).toBe(false);
    state.completeMilestone('dyson_50_percent');
    expect(state.purchaseMercuryBuildingOverdrive('factory-2', 2)).toBe(false);
    expect(state.purchaseMercuryBuildingOverdrive('factory-1', 1)).toBe(false);
    expect(state.mercuryResources()).toEqual({ commonOre: 80, rareMetals: 90, polarVolatiles: 0 });
    expect(state.purchaseMercuryBuildingOverdrive('factory-1', 2)).toBe(true);
    expect(state.purchaseMercuryBuildingOverdrive('factory-2', 1)).toBe(true);
    expect(state.mercuryBuildingOverdriveTiers()).toEqual({ 'factory-1': 2, 'factory-2': 1 });
    expect(state.mercuryFabricationSpeedMultiplier()).toBeCloseTo(Math.sqrt(2) * 1.375);
    expect(state.colonization().annualResourceLedger?.oneTimePurchases).toEqual({
      commonOre: 80, rareMetals: 40, polarVolatiles: 0,
    });
    state.enqueueMercuryComponent({ id: 'work', componentId: 'odn', targetPlanet: 'mars',
      paidCost: zero, progressYears: 0, totalYears: 24 });
    state.advanceMercuryBuildProgress();
    expect(state.mercuryBuildQueue()[0]?.progressYears)
      .toBeCloseTo(Math.sqrt(2) * 1.375 / 12);
    expect(state.serialise().mercuryBuildingOverdriveTiers).toEqual({
      'factory-1': 2, 'factory-2': 1,
    });
  });

  it('rejects insufficient available funds without charging or installing Tier 1', () => {
    const state = createState();
    state.updateMercuryResources({ commonOre: 19, rareMetals: 10 });
    state.unlockTech('overdrive');
    state.placeMercuryBuilding({ id: 'factory-1', buildingId: 'factory', col: 0, row: 0,
      paidCost: zero, status: 'operational', buildProgressYears: 1, totalBuildYears: 1 });
    expect(state.purchaseMercuryBuildingOverdrive('factory-1', 1)).toBe(false);
    expect(state.mercuryResources()).toEqual({ commonOre: 19, rareMetals: 10, polarVolatiles: 0 });

    expect(state.mercuryBuildingOverdriveTiers()).toEqual({});
    expect(state.colonization().annualResourceLedger?.oneTimePurchases).toEqual(zero);
  });
});
