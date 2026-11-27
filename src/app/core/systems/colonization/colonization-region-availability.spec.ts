import { describe, expect, it } from 'vitest';
import type {
  ColonizationPlanetDefinition, FoundingCommitment, PlanetColonizationState, SettlementState,
} from '@app/core/models';
import { marsColonization } from '@app/core/testing/colonization-test-data';
import { getRelevantColonizationRegions } from './colonization-region-availability';

describe('Mars expansion opportunity filtering', () => {
  const definition = marsColonization as unknown as ColonizationPlanetDefinition;

  it('offers the full authored roster before the first settlement', () => {
    expect(getRelevantColonizationRegions(definition, makeState()).length)
      .toBe(14);
  });

  it('shows only occupied sites and explicit leaps from a pioneer settlement', () => {
    const state = makeState(makeSettlement('mars_elysium', 'pioneer'));
    const relevant = getRelevantColonizationRegions(definition, state);
    expect(relevant.map((region) => region.id).sort()).toEqual([
      'mars_borealis', 'mars_elysium', 'mars_hellas', 'mars_tharsis',
    ]);
  });

  it('does not expose normal regions during the first founding commitment', () => {
    const state = { ...makeState(), commitments: [makeFoundingCommitment('mars_elysium')] };
    const relevant = getRelevantColonizationRegions(definition, state);
    expect(relevant.map((region) => region.id).sort()).toEqual([
      'mars_borealis', 'mars_elysium', 'mars_hellas', 'mars_tharsis',
    ]);
  });

  it('opens adjacent regions after establishment without exposing blocked candidates', () => {
    const state = makeState(makeSettlement('mars_elysium', 'established'));
    const relevant = getRelevantColonizationRegions(definition, state);
    const relevantIds = new Set(relevant.map((region) => region.id));
    expect(relevantIds).toEqual(new Set([
      'mars_arcadia', 'mars_borealis', 'mars_cimmeria', 'mars_elysium',
      'mars_hellas', 'mars_isidis', 'mars_tharsis', 'mars_utopia',
    ]));
    expect(relevantIds.has('mars_olympus')).toBe(false);
  });
});

function makeState(settlement?: SettlementState): PlanetColonizationState {
  return { planetId: 'mars', isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'], availableSettlers: 420_000,
    earthSettlerReserve: 0, earthSettlerQueue: 0, earthSettlerTransits: [],
    settlements: settlement ? { [settlement.id]: settlement } : {}, commitments: [],
    lastSimulatedYear: 2033, lastSettlerGrantYear: 2033,
    lastProjectionPhaseId: 'mars_phase_1_warming', completedTransitionIds: [], cloudSettlementProjects: {},
    historicalFacts: emptyHistory() };
}

function emptyHistory() {
  return { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null };
}

function makeSettlement(regionId: string,
  stage: SettlementState['developmentStage']): SettlementState {
  return { id: regionId, name: regionId, planetId: 'mars', regionId, plannedRegionId: null,
    type: 'surface', foundedYear: 2033, population: 100_000, growthAnchorPopulation: 100_000,
    growthAnchorYear: 2033, developmentStage: stage,
    completedDevelopmentInvestments: stage === 'pioneer' ? 0 : 1,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    isCapital: true, cloudSettlementState: null, transitionState: null };
}

function makeFoundingCommitment(regionId: string): FoundingCommitment {
  return { id: `founding:${regionId}`, kind: 'founding', planetId: 'mars',
    settlementId: `${regionId}_settlement`, settlementName: regionId, settlementType: 'surface',
    regionId, settlersCommitted: 10_000, investmentPresetId: 'standard',
    mercuryCost: { commonOre: 600, rareMetals: 100, polarVolatiles: 40 },
    startedYear: 2033, completionYear: 2053 };
}
