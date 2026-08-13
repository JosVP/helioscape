import { describe, expect, it } from 'vitest';
import marsJson from '../../../../../public/data/colonization/mars.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, DevelopmentCommitment,
  PlanetColonizationState, SettlementState,
} from '@app/core/models';
import { getFoundingEconomy } from './colonization-economy';
import { calculateRegionalOutput } from './colonization-output';
import { advancePlanetColonization } from './colonization-simulation';

const definition = marsJson as unknown as ColonizationPlanetDefinition;
const tuning = sharedJson as unknown as ColonizationSharedData;
const standard = tuning.investmentPresets[1];

describe('Milestone 4 strategic choice scenarios', () => {
  it('keeps nearby connected expansion cheaper than a strategic leap', () => {
    const state = makeState(makeSettlement('mars_elysium', 100_000, 'established', 1));
    const arcadia = getRegion('mars_arcadia');
    const borealis = getRegion('mars_borealis');
    const nearby = getFoundingEconomy(arcadia, state, tuning, standard, 10,
      getProjection(arcadia, 'mars_phase_1_warming'));
    const leap = getFoundingEconomy(borealis, state, tuning, standard, 10,
      getProjection(borealis, 'mars_phase_1_warming'));
    expect(nearby.isAdjacent).toBe(true);
    expect(leap.isStrategicLeap).toBe(true);
    expect(nearby.mercuryCost.commonOre).toBeLessThan(leap.mercuryCost.commonOre);
    expect(nearby.durationYears).toBeLessThan(leap.durationYears);
  });

  it('makes consolidation across a threshold raise regional output', () => {
    const settlement = makeSettlement('mars_elysium', 490_000, 'established', 1);
    const state = makeState(settlement);
    const before = calculateRegionalOutput(settlement, definition, tuning,
      'mars_phase_1_warming');
    const commitment: DevelopmentCommitment = {
      id: 'development:elysium:developed:2033', kind: 'development', planetId: 'mars',
      settlementId: settlement.id, targetStage: 'developed', settlersCommitted: 10_000,
      investmentPresetId: 'standard', mercuryCost: standard.mercuryCost,
      startedYear: 2033, completionYear: 2033,
    };
    const result = advancePlanetColonization({ ...state, commitments: [commitment] },
      2033, definition, tuning, 'mars_phase_1_warming');
    const developed = result.state.settlements[settlement.id];
    const after = calculateRegionalOutput(developed, definition, tuning,
      'mars_phase_1_warming');
    expect(developed.developmentStage).toBe('developed');
    expect(after.localIndustry).toBe(before.localIndustry * 2);
  });

  it('keeps Borealis expensive now while exposing its authored future value', () => {
    const state = makeState(makeSettlement('mars_elysium', 100_000, 'established', 1));
    const borealis = getRegion('mars_borealis');
    const leap = getFoundingEconomy(borealis, state, tuning, standard, 0,
      getProjection(borealis, 'mars_phase_1_warming'));
    const futureSettlement = makeSettlement('mars_borealis', 2_000_000,
      'highly_developed', 3);
    const current = calculateRegionalOutput(futureSettlement, definition, tuning,
      'mars_phase_1_warming');
    const future = calculateRegionalOutput(futureSettlement, definition, tuning,
      'mars_phase_bio');
    expect(leap.isStrategicLeap).toBe(true);
    expect(leap.connectionCostMultiplier).toBe(tuning.strategicLeapCostMultiplier);
    expect(future.selfSufficiency).toBeGreaterThan(current.selfSufficiency * 2);
  });
});

function getRegion(id: string) {
  const region = definition.regions.find((item) => item.id === id);
  if (!region) throw new Error(`Missing region ${id}`);
  return region;
}

function getProjection(region: ReturnType<typeof getRegion>, phaseId: string) {
  return region.projections.find((item) => item.phaseId === phaseId);
}

function makeState(settlement: SettlementState): PlanetColonizationState {
  return { planetId: 'mars', isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'], availableSettlers: 500_000,
    settlements: { [settlement.id]: settlement }, commitments: [], lastSimulatedYear: 2033,
    lastSettlerGrantYear: 2033, lastProjectionPhaseId: 'mars_phase_1_warming',
    completedTransitionIds: [] };
}

function makeSettlement(regionId: string, population: number,
  developmentStage: SettlementState['developmentStage'],
  completedDevelopmentInvestments: number): SettlementState {
  return { id: regionId, name: regionId, planetId: 'mars', regionId, plannedRegionId: null,
    type: 'surface', foundedYear: 2033, population, growthAnchorPopulation: population,
    growthAnchorYear: 2033, developmentStage, completedDevelopmentInvestments,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    identityTags: [], isCapital: true };
}
