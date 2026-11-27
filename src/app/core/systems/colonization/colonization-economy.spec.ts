import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationCommitment, ColonizationPlanetDefinition, ColonizationSharedData, PlanetColonizationState,
  SettlementState,
} from '@app/core/models';
import { canAffordResources, getDevelopmentEconomy,
  getFoundingEconomy } from './colonization-economy';

const definition = marsJson as unknown as ColonizationPlanetDefinition;
const tuning = sharedJson as unknown as ColonizationSharedData;
const standard = tuning.investmentPresets.find((preset) => preset.id === 'standard');

describe('colonization economy', () => {
  it('applies authored adjacency discount to cost and duration', () => {
    const region = definition.regions.find((item) => item.id === 'mars_arcadia');
    expect(region).toBeDefined();
    expect(standard).toBeDefined();
    if (!region || !standard) return;
    const projection = region.projections.find((item) => item.phaseId === 'mars_phase_1_warming');
    const economy = getFoundingEconomy(region, makeState({ elysium: makeSettlement() }),
      tuning, standard, 0, projection);
    expect(economy.isAdjacent).toBe(true);
    expect(economy.isStrategicLeap).toBe(false);
    expect(economy.mercuryCost).toEqual({ commonOre: 415, rareMetals: 72, polarVolatiles: 30 });
    expect(economy.durationYears).toBe(16);
  });

  it('charges the authored strategic-leap premium for disconnected territory', () => {
    const region = definition.regions.find((item) => item.id === 'mars_borealis');
    expect(region).toBeDefined();
    expect(standard).toBeDefined();
    if (!region || !standard) return;
    const economy = getFoundingEconomy(region, makeState({ elysium: makeSettlement() }), tuning, standard);
    expect(economy.isStrategicLeap).toBe(true);
    expect(economy.mercuryCost).toEqual({ commonOre: 1426, rareMetals: 246, polarVolatiles: 101 });
    expect(economy.mercuryCost.commonOre).toBeGreaterThan(standard.mercuryCost.commonOre);
  });

  it('charges a second simultaneous founding as a strategic leap', () => {
    const region = definition.regions.find((item) => item.id === 'mars_arcadia');
    if (!region || !standard) return;
    const commitment: ColonizationCommitment = {
      id: 'founding:elysium', kind: 'founding', planetId: 'mars', settlementId: 'elysium',
      settlementName: 'Elysium', settlementType: 'surface', regionId: 'mars_elysium',
      settlersCommitted: 10_000, investmentPresetId: 'standard', mercuryCost: standard.mercuryCost,
      startedYear: 2033, completionYear: 2053,
    };
    const economy = getFoundingEconomy(region,
      { ...makeState({}), commitments: [commitment] }, tuning, standard);
    expect(economy.isStrategicLeap).toBe(true);
    expect(economy.connectionCostMultiplier).toBe(tuning.strategicLeapCostMultiplier);
  });

  it('checks affordability across every typed Mercury resource', () => {
    const cost = { commonOre: 300, rareMetals: 50, polarVolatiles: 20 };
    expect(canAffordResources(cost, cost)).toBe(true);
    expect(canAffordResources({ ...cost, rareMetals: 49 }, cost)).toBe(false);
  });

  it('applies a transparent bounded Local Industry discount', () => {
    const region = definition.regions.find((item) => item.id === 'mars_arcadia');
    if (!region || !standard) return;
    const economy = getFoundingEconomy(region, makeState({ elysium: makeSettlement() }),
      tuning, standard, 100, region.projections[0]);
    expect(economy.industryDiscountRate).toBe(0.22);
    expect(economy.baseMercuryCost.commonOre).toBe(415);
    expect(economy.mercuryCost.commonOre).toBe(324);
  });

  it('makes high Habitability development faster at equal density', () => {
    if (!standard) return;
    const settlement = makeSettlement();
    const target = tuning.developmentStages[2];
    const harsh = getDevelopmentEconomy(settlement,
      { phaseId: 'harsh', mineralsStars: 1, fertilityStars: 1, habitabilityStars: 1,
        biome: 'harsh', surfaceState: 'land', flags: [] }, target, tuning, standard);
    const livable = getDevelopmentEconomy(settlement,
      { phaseId: 'livable', mineralsStars: 1, fertilityStars: 1, habitabilityStars: 5,
        biome: 'livable', surfaceState: 'land', flags: [] }, target, tuning, standard);
    expect(livable.durationYears).toBeLessThan(harsh.durationYears);
  });
});

function makeState(settlements: Record<string, SettlementState>): PlanetColonizationState {
  return { planetId: 'mars', isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'], availableSettlers: 420_000,
    earthSettlerReserve: 0, earthSettlerQueue: 0, earthSettlerTransits: [],
    settlements, commitments: [], lastSimulatedYear: 2033, lastSettlerGrantYear: 2033,
    lastProjectionPhaseId: null, completedTransitionIds: [], cloudSettlementProjects: {},
    historicalFacts: emptyHistory() };
}

function emptyHistory() {
  return { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null };
}

function makeSettlement(): SettlementState {
  return { id: 'elysium', name: 'Elysium', planetId: 'mars', regionId: 'mars_elysium',
    plannedRegionId: null, type: 'surface', foundedYear: 2033, population: 100_000,
    growthAnchorPopulation: 100_000, growthAnchorYear: 2033, developmentStage: 'established',
    completedDevelopmentInvestments: 1,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    isCapital: true, cloudSettlementState: null, transitionState: null };
}
