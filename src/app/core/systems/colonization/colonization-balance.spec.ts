import { describe, expect, it } from 'vitest';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData,
  OrdinarySettlementRecord, PlanetColonizationState,
  RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import { commitColonization } from '@app/core/services/game-state/colonization-state.reducer';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';
import { createInitialOuterResearchOutposts } from '@app/core/models/colonization-outpost-world';
import { getDiminishingReturns, getGrowthEase } from './colonization-growth';
import { getFoundingEconomy } from './colonization-economy';

const tuning = sharedJson as unknown as ColonizationSharedData;
const mars = marsJson as unknown as ColonizationPlanetDefinition;
const venus = venusJson as unknown as ColonizationPlanetDefinition;

describe('Colonization Milestone 10 balance guardrails', () => {
  it('uses the approved shared opening and annual settler grants', () => {
    expect(tuning.settlerPool).toEqual({ startingGrant: 60_000, settlersPerYear: 3_000 });
  });

  it('keeps stage thresholds spaced across city-scale decisions', () => {
    expect(tuning.developmentStages.map((stage) => stage.minimumPopulation))
      .toEqual([0, 100_000, 450_000, 1_500_000]);
  });

  it('keeps investment preset trade-offs while reach no longer changes founding quotes', () => {
    const region = mars.regions.find((item) => item.id === 'mars_arcadia');
    if (!region) throw new Error('Arcadia missing');
    const empty = state({});
    const adjacent = state({ elysium: { ...city(), regionId: 'mars_utopia' } });
    const durations = tuning.investmentPresets.map((preset) =>
      getFoundingEconomy(region, empty, tuning, preset).durationYears);
    const costs = tuning.investmentPresets.map((preset) => preset.mercuryCost.commonOre);
    const noReachDiscount = getFoundingEconomy(region, empty, tuning, tuning.investmentPresets[1]);
    const withReach = getFoundingEconomy(region, adjacent, tuning, tuning.investmentPresets[1]);
    expect(durations[0]).toBeGreaterThan(durations[1]);
    expect(durations[1]).toBeGreaterThan(durations[2]);
    expect(costs[0]).toBeLessThan(costs[1]);
    expect(costs[1]).toBeLessThan(costs[2]);
    expect(withReach.isAdjacent).toBe(true);
    expect(withReach.durationYears).toBe(noReachDiscount.durationYears);
    expect(withReach.mercuryCost).toEqual(noReachDiscount.mercuryCost);
  });

  it('keeps growth slow but positive under extreme density pressure', () => {
    const stage = tuning.developmentStages[3];
    expect(getDiminishingReturns(10_000_000, 0, tuning)).toBeGreaterThan(0);
    expect(tuning.growth.baseAnnualGrowthRate * getGrowthEase(0, stage, tuning)).toBeGreaterThan(0);
  });

  it('uses only the supported multi-year Venus cloud transition paths', () => {
    const durations = venus.cloudSettlements?.transitionCapabilities.map((item) => item.durationYears);
    expect(durations).toEqual([10, 15, 5]);
    expect(durations?.every((years) => years >= 5 && years <= 20)).toBe(true);
  });

  it('rejects direct founding commitments before funded target transport', () => {
    const settlement = city();
    const commitment = { id: 'founding:elysium:2100', kind: 'founding' as const,
      planetId: 'mars' as const, settlementId: 'elysium', settlementName: 'Elysium',
      regionId: 'mars_elysium', environment: 'surface' as const, primaryFocus: 'agriculture' as const,
      settlersCommitted: 10_000, investmentPresetId: 'standard' as const,
      mercuryCost: { commonOre: 640, rareMetals: 110, polarVolatiles: 45 },
      startedYear: 2100, completionYear: 2120 };
    const resources = { commonOre: 1000, rareMetals: 500, polarVolatiles: 200 };
    const result = commitColonization({ mars: state({ [settlement.id]: settlement }),
      venus: { ...state({}), planetId: 'venus' },
      earthSettlerPool: { availableSettlers: 0, allocations: [],
        firstUnlockYear: null, lastGrantYear: null }, annualResourceLedger: null,
      outerWorldResearchOutposts: createInitialOuterResearchOutposts() },
    resources, resources, commitment);
    expect(result.queued).toBe(false);
    expect(result.state.mars.commitments).toHaveLength(0);
  });
});

function state(settlements: Record<string, RegionalOrCloudSettlementRecord>): PlanetColonizationState {
  return { ...createColonizationPlanetTestState('mars'), isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'],
    earthSettlerTransits: [], settlements, commitments: [],
    lastSimulatedYear: 2100, lastProjectionPhaseId: null,
    completedTransitionIds: [], cloudSettlementProjects: {}, historicalFacts: { firstMillion: null,
      centennials: {}, firstSurfaceDescent: null, formerCapitalSettlementIds: [],
      capitalOvertaking: null } };
}

function city(): OrdinarySettlementRecord {
  return { kind: 'ordinary', id: 'elysium', name: 'Elysium', planetId: 'mars',
    regionId: 'mars_elysium', environment: 'surface', primaryFocus: 'agriculture',
    secondaryFocus: null, foundedYear: 2033, population: 100_000,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}
