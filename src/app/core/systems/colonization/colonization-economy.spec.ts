import { describe, expect, it } from 'vitest';
import marsJson from '../../../../../public/data/colonization/mars.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetColonizationState,
  SettlementState,
} from '@app/core/models';
import { canAffordResources, getFoundingEconomy } from './colonization-economy';

const definition = marsJson as unknown as ColonizationPlanetDefinition;
const tuning = sharedJson as unknown as ColonizationSharedData;
const standard = tuning.investmentPresets.find((preset) => preset.id === 'standard');

describe('colonization economy', () => {
  it('applies authored adjacency discount to cost and duration', () => {
    const region = definition.regions.find((item) => item.id === 'mars_arcadia');
    expect(region).toBeDefined();
    expect(standard).toBeDefined();
    if (!region || !standard) return;
    const economy = getFoundingEconomy(region, makeState({ elysium: makeSettlement() }), tuning, standard);
    expect(economy.isAdjacent).toBe(true);
    expect(economy.isStrategicLeap).toBe(false);
    expect(economy.mercuryCost).toEqual({ commonOre: 405, rareMetals: 68, polarVolatiles: 27 });
    expect(economy.durationYears).toBe(12);
  });

  it('charges the authored strategic-leap premium for disconnected territory', () => {
    const region = definition.regions.find((item) => item.id === 'mars_borealis');
    expect(region).toBeDefined();
    expect(standard).toBeDefined();
    if (!region || !standard) return;
    const economy = getFoundingEconomy(region, makeState({ elysium: makeSettlement() }), tuning, standard);
    expect(economy.isStrategicLeap).toBe(true);
    expect(economy.mercuryCost).toEqual({ commonOre: 1248, rareMetals: 208, polarVolatiles: 84 });
    expect(economy.mercuryCost.commonOre).toBeGreaterThan(standard.mercuryCost.commonOre);
  });

  it('checks affordability across every typed Mercury resource', () => {
    const cost = { commonOre: 300, rareMetals: 50, polarVolatiles: 20 };
    expect(canAffordResources(cost, cost)).toBe(true);
    expect(canAffordResources({ ...cost, rareMetals: 49 }, cost)).toBe(false);
  });
});

function makeState(settlements: Record<string, SettlementState>): PlanetColonizationState {
  return { planetId: 'mars', isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'], availableSettlers: 420_000, selfSufficiency: 0,
    settlements, commitments: [], lastSimulatedYear: 2033 };
}

function makeSettlement(): SettlementState {
  return { id: 'elysium', name: 'Elysium', planetId: 'mars', regionId: 'mars_elysium',
    plannedRegionId: null, type: 'surface', foundedYear: 2033, population: 10_000,
    growthAnchorPopulation: 10_000, growthAnchorYear: 2033, developmentStage: 'pioneer',
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    identityTags: ['first_settlement'], isCapital: true };
}
