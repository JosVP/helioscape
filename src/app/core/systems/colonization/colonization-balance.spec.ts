import { describe, expect, it } from 'vitest';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, ColonizationState,
  DevelopmentCommitment, PlanetColonizationState, SettlementState,
} from '@app/core/models';
import { commitColonization } from '@app/core/services/game-state/colonization-state.reducer';
import { getDiminishingReturns, getGrowthEase } from './colonization-growth';
import { getFoundingEconomy } from './colonization-economy';

const tuning = sharedJson as unknown as ColonizationSharedData;
const mars = marsJson as unknown as ColonizationPlanetDefinition;
const venus = venusJson as unknown as ColonizationPlanetDefinition;

describe('Colonization Milestone 10 balance guardrails', () => {
  it('returns settlers on a low-attention cadence without changing long-run throughput', () => {
    const cadence = tuning.settlerCadence;
    expect(cadence.cadenceYears).toBeGreaterThanOrEqual(25);
    expect(cadence.cadenceYears).toBeLessThanOrEqual(40);
    expect(cadence.settlersPerCadence / cadence.cadenceYears).toBe(2000);
  });

  it('keeps stage thresholds spaced across city-scale decisions', () => {
    expect(tuning.developmentStages.map((stage) => stage.minimumPopulation))
      .toEqual([0, 100_000, 450_000, 1_500_000]);
    expect(tuning.developmentStages.map((stage) => stage.minimumCompletedInvestments))
      .toEqual([0, 1, 2, 3]);
  });

  it('keeps investment speed, cost, adjacency, and leap tradeoffs ordered', () => {
    const region = mars.regions.find((item) => item.id === 'mars_arcadia');
    if (!region) throw new Error('Arcadia missing');
    const empty = state({});
    const durations = tuning.investmentPresets.map((preset) =>
      getFoundingEconomy(region, empty, tuning, preset).durationYears);
    const costs = tuning.investmentPresets.map((preset) => preset.mercuryCost.commonOre);
    expect(durations[0]).toBeGreaterThan(durations[1]);
    expect(durations[1]).toBeGreaterThan(durations[2]);
    expect(costs[0]).toBeLessThan(costs[1]);
    expect(costs[1]).toBeLessThan(costs[2]);
    expect(tuning.adjacentCostMultiplier).toBeLessThan(1);
    expect(tuning.strategicLeapCostMultiplier).toBeGreaterThan(1);
    expect(tuning.regionalEconomy.maximumIndustryDiscount).toBeLessThanOrEqual(0.3);
  });

  it('keeps growth slow but positive under extreme density pressure', () => {
    const stage = tuning.developmentStages[3];
    expect(getDiminishingReturns(10_000_000, 0, tuning)).toBeGreaterThan(0);
    expect(tuning.growth.baseAnnualGrowthRate * getGrowthEase(0, stage, tuning)).toBeGreaterThan(0);
  });

  it('uses multi-year Venus transition commitments on both opening paths', () => {
    const durations = venus.cloudSettlements?.transitionCapabilities.map((item) => item.durationYears);
    expect(durations).toEqual([10, 15, 5, 20]);
    expect(durations?.every((years) => years >= 5 && years <= 20)).toBe(true);
  });

  it('allows zero-settler consolidation after natural growth crosses a threshold', () => {
    const settlement = city();
    const commitment: DevelopmentCommitment = { id: 'development:elysium:established:2100',
      kind: 'development', planetId: 'mars', settlementId: settlement.id,
      targetStage: 'established', settlersCommitted: 0, investmentPresetId: 'standard',
      mercuryCost: { commonOre: 640, rareMetals: 110, polarVolatiles: 45 },
      startedYear: 2100, completionYear: 2120 };
    const resources = { commonOre: 1000, rareMetals: 500, polarVolatiles: 200 };
    const result = commitColonization({ mars: state({ [settlement.id]: settlement }),
      venus: { ...state({}), planetId: 'venus' } } as ColonizationState,
    resources, resources, commitment);
    expect(result.queued).toBe(true);
    expect(result.state.mars.availableSettlers).toBe(0);
  });
});

function state(settlements: Record<string, SettlementState>): PlanetColonizationState {
  return { planetId: 'mars', isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'], availableSettlers: 0,
    earthSettlerReserve: 0, earthSettlerQueue: 0, earthSettlerTransits: [], settlements, commitments: [],
    lastSimulatedYear: 2100, lastSettlerGrantYear: 2100, lastProjectionPhaseId: null,
    completedTransitionIds: [], cloudSettlementProjects: {}, historicalFacts: { firstMillion: null,
      centennials: {}, firstSurfaceDescent: null, formerCapitalSettlementIds: [],
      capitalOvertaking: null } };
}

function city(): SettlementState {
  return { id: 'elysium', name: 'Elysium', planetId: 'mars', regionId: 'mars_elysium',
    plannedRegionId: null, type: 'surface', foundedYear: 2033, population: 100_000,
    growthAnchorPopulation: 100_000, growthAnchorYear: 2100, developmentStage: 'pioneer',
    completedDevelopmentInvestments: 0, investedMercuryResources: { commonOre: 0,
      rareMetals: 0, polarVolatiles: 0 }, isCapital: true, cloudSettlementState: null,
    transitionState: null };
}
