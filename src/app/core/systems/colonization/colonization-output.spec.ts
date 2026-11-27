import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetColonizationState,
  SettlementDevelopmentStage, SettlementState,
} from '@app/core/models';
import { calculateIndustryDiscount, calculatePlanetOutput,
  calculateRegionalOutput } from './colonization-output';

const definition = marsJson as unknown as ColonizationPlanetDefinition;
const tuning = sharedJson as unknown as ColonizationSharedData;
const elysium = getRegion('mars_elysium');
const waterProjection = elysium.projections.find((item) =>
  item.phaseId === 'mars_phase_4_water');
if (!waterProjection) throw new Error('Missing Elysium water projection');

describe('colonization regional output', () => {
  it.each([
    ['pioneer', 0, 0.1], ['established', 1, 0.35],
    ['developed', 2, 0.7], ['highly_developed', 3, 1],
  ] as const)('unlocks authored %s output multiplier', (stage, investments, multiplier) => {
    const output = calculateRegionalOutput(makeSettlement(stage, investments),
      definition, tuning, 'mars_phase_4_water');
    expect(output.unlockedMultiplier).toBe(multiplier);
    expect(output.localIndustry).toBeCloseTo(waterProjection.mineralsStars *
      tuning.regionalEconomy.industryPerMineralStar * multiplier *
      elysium.economyModifiers.industryMultiplier);
  });

  it('derives Self-Sufficiency from Fertility, Habitability, development, and support', () => {
    const output = calculateRegionalOutput(makeSettlement('highly_developed', 3),
      definition, tuning, 'mars_phase_4_water');
    expect(output.fertilitySelfSufficiency).toBeCloseTo(waterProjection.fertilityStars *
      tuning.regionalEconomy.selfSufficiencyPerFertilityStar *
      elysium.economyModifiers.selfSufficiencyMultiplier);
    expect(output.habitabilitySelfSufficiency).toBeCloseTo(waterProjection.habitabilityStars *
      tuning.regionalEconomy.selfSufficiencyPerHabitabilityStar *
      elysium.economyModifiers.selfSufficiencyMultiplier);
    expect(output.engineeredSelfSufficiency).toBe(
      tuning.regionalEconomy.engineeredSupportBySettlementType.surface +
      elysium.economyModifiers.engineeredSupport);
    expect(output.selfSufficiency).toBeCloseTo(output.fertilitySelfSufficiency +
      output.habitabilitySelfSufficiency + output.engineeredSelfSufficiency);
  });

  it('sums derived planet output and bounds the Mercury discount', () => {
    const settlements = Object.fromEntries(['a', 'b', 'c', 'd'].map((id) =>
      [id, { ...makeSettlement('highly_developed', 3), id }]));
    const state = makeState(settlements);
    const output = calculatePlanetOutput(state, definition, tuning, 'mars_phase_4_water');
    const single = calculateRegionalOutput(makeSettlement('highly_developed', 3),
      definition, tuning, 'mars_phase_4_water');
    expect(output.localIndustry).toBeCloseTo(single.localIndustry * 4);
    expect(output.selfSufficiency).toBeCloseTo(single.selfSufficiency * 4);
    expect(output.industryDiscountRate).toBe(tuning.regionalEconomy.maximumIndustryDiscount);
    expect(calculateIndustryDiscount(0, tuning)).toBe(0);
  });
});

function getRegion(id: string) {
  const region = definition.regions.find((item) => item.id === id);
  if (!region) throw new Error(`Missing region ${id}`);
  return region;
}

function makeSettlement(stage: SettlementDevelopmentStage,
  investments: number): SettlementState {
  return { id: 'elysium', name: 'Elysium', planetId: 'mars', regionId: 'mars_elysium',
    plannedRegionId: null, type: 'surface', foundedYear: 2033, population: 2_000_000,
    growthAnchorPopulation: 2_000_000, growthAnchorYear: 2033, developmentStage: stage,
    completedDevelopmentInvestments: investments,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    isCapital: true, cloudSettlementState: null, transitionState: null };
}

function makeState(settlements: Record<string, SettlementState>): PlanetColonizationState {
  return { planetId: 'mars', isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'], availableSettlers: 0,
    earthSettlerReserve: 0, earthSettlerQueue: 0, earthSettlerTransits: [], settlements, commitments: [],
    lastSimulatedYear: 2033, lastSettlerGrantYear: 2033, lastProjectionPhaseId: null,
    completedTransitionIds: [], cloudSettlementProjects: {}, historicalFacts: {
      firstMillion: null, centennials: {}, firstSurfaceDescent: null,
      formerCapitalSettlementIds: [], capitalOvertaking: null,
    } };
}
