import { describe, expect, it } from 'vitest';
import marsJson from '../../../../../public/data/colonization/mars.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetColonizationState,
  SettlementDevelopmentStage, SettlementState,
} from '@app/core/models';
import { calculateIndustryDiscount, calculatePlanetOutput,
  calculateRegionalOutput } from './colonization-output';

const definition = marsJson as unknown as ColonizationPlanetDefinition;
const tuning = sharedJson as unknown as ColonizationSharedData;

describe('colonization regional output', () => {
  it.each([
    ['pioneer', 0, 0.1], ['established', 1, 0.35],
    ['developed', 2, 0.7], ['highly_developed', 3, 1],
  ] as const)('unlocks authored %s output multiplier', (stage, investments, multiplier) => {
    const output = calculateRegionalOutput(makeSettlement(stage, investments),
      definition, tuning, 'mars_phase_4_water');
    expect(output.unlockedMultiplier).toBe(multiplier);
    expect(output.localIndustry).toBeCloseTo(5 * 20 * multiplier * 1.15);
  });

  it('derives Self-Sufficiency from Fertility, Livability, development, and support', () => {
    const output = calculateRegionalOutput(makeSettlement('highly_developed', 3),
      definition, tuning, 'mars_phase_4_water');
    expect(output.fertilitySelfSufficiency).toBeCloseTo(3 * 3 * 0.9);
    expect(output.livabilitySelfSufficiency).toBeCloseTo(3 * 1.2 * 0.9);
    expect(output.engineeredSelfSufficiency).toBe(3);
    expect(output.selfSufficiency).toBeCloseTo(14.34);
  });

  it('sums derived planet output and bounds the Mercury discount', () => {
    const settlements = Object.fromEntries(['a', 'b', 'c', 'd'].map((id) =>
      [id, { ...makeSettlement('highly_developed', 3), id }]));
    const state = makeState(settlements);
    const output = calculatePlanetOutput(state, definition, tuning, 'mars_phase_4_water');
    expect(output.localIndustry).toBeCloseTo(460);
    expect(output.selfSufficiency).toBeCloseTo(57.36);
    expect(output.industryDiscountRate).toBe(tuning.regionalEconomy.maximumIndustryDiscount);
    expect(calculateIndustryDiscount(0, tuning)).toBe(0);
  });
});

function makeSettlement(stage: SettlementDevelopmentStage,
  investments: number): SettlementState {
  return { id: 'elysium', name: 'Elysium', planetId: 'mars', regionId: 'mars_elysium',
    plannedRegionId: null, type: 'surface', foundedYear: 2033, population: 2_000_000,
    growthAnchorPopulation: 2_000_000, growthAnchorYear: 2033, developmentStage: stage,
    completedDevelopmentInvestments: investments,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    identityTags: [], isCapital: true };
}

function makeState(settlements: Record<string, SettlementState>): PlanetColonizationState {
  return { planetId: 'mars', isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'], availableSettlers: 0, settlements, commitments: [],
    lastSimulatedYear: 2033, lastSettlerGrantYear: 2033, lastProjectionPhaseId: null,
    completedTransitionIds: [] };
}
