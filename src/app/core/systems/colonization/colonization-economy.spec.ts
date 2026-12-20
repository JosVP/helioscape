import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, OrdinarySettlementRecord,
  PlanetColonizationState, RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import { canAffordResources, getDevelopmentEconomy,
  getFoundingEconomy } from './colonization-economy';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';

const definition = marsJson as unknown as ColonizationPlanetDefinition;
const tuning = sharedJson as unknown as ColonizationSharedData;
const standard = tuning.investmentPresets.find((preset) => preset.id === 'standard');

describe('colonization economy', () => {
  it('keeps direct adjacency informational without changing cost or duration', () => {
    const region = definition.regions.find((item) => item.id === 'mars_arcadia');
    expect(region).toBeDefined();
    expect(standard).toBeDefined();
    if (!region || !standard) return;
    const projection = region.projections.find((item) => item.phaseId === 'mars_phase_1_warming');
    const empty = getFoundingEconomy(region, makeState({}), tuning, standard, projection);
    const adjacent = getFoundingEconomy(region,
      makeState({ elysium: { ...makeSettlement(), regionId: 'mars_utopia' } }),
      tuning, standard, projection);
    expect(adjacent.isAdjacent).toBe(true);
    expect(adjacent.mercuryCost).toEqual(empty.mercuryCost);
    expect(adjacent.durationYears).toBe(empty.durationYears);
  });

  it('does not charge a strategic-leap premium for disconnected territory', () => {
    const region = definition.regions.find((item) => item.id === 'mars_borealis');
    expect(region).toBeDefined();
    expect(standard).toBeDefined();
    if (!region || !standard) return;
    const isolated = getFoundingEconomy(region, makeState({}), tuning, standard);
    const afterSettlement = getFoundingEconomy(region,
      makeState({ elysium: makeSettlement() }), tuning, standard);
    expect(isolated.isAdjacent).toBe(false);
    expect(afterSettlement.isAdjacent).toBe(false);
    expect(afterSettlement.mercuryCost).toEqual(isolated.mercuryCost);
    expect(afterSettlement.durationYears).toBe(isolated.durationYears);
  });

  it('checks affordability across every typed Mercury resource', () => {
    const cost = { commonOre: 300, rareMetals: 50, polarVolatiles: 20 };
    expect(canAffordResources(cost, cost)).toBe(true);
    expect(canAffordResources({ ...cost, rareMetals: 49 }, cost)).toBe(false);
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

function makeState(settlements: Record<string, RegionalOrCloudSettlementRecord>): PlanetColonizationState {
  return { ...createColonizationPlanetTestState('mars'), isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'],
    earthSettlerTransits: [],
    settlements, commitments: [], lastSimulatedYear: 2033,
    lastProjectionPhaseId: null, completedTransitionIds: [], cloudSettlementProjects: {},
    historicalFacts: emptyHistory() };
}

function emptyHistory() {
  return { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null };
}

function makeSettlement(): OrdinarySettlementRecord {
  return { kind: 'ordinary', id: 'elysium', name: 'Elysium', planetId: 'mars',
    regionId: 'mars_elysium', environment: 'surface', primaryFocus: 'agriculture',
    secondaryFocus: null, foundedYear: 2033, population: 100_000,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}
