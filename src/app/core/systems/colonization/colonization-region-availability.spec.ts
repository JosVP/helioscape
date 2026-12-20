import { describe, expect, it } from 'vitest';
import type {
  ColonizationPlanetDefinition, FoundingCommitment, OrdinarySettlementRecord,
  PlanetColonizationState, RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import { marsColonization } from '@app/core/testing/colonization-test-data';
import { getRelevantColonizationRegions } from './colonization-region-availability';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';

describe('Mars region inspection availability', () => {
  const definition = marsColonization as unknown as ColonizationPlanetDefinition;

  it('offers the full authored roster before the first settlement', () => {
    expect(getRelevantColonizationRegions(definition, makeState()).length)
      .toBe(50);
  });

  it('keeps every region inspectable from a pioneer settlement', () => {
    const state = makeState(makeSettlement('mars_elysium', 'pioneer'));
    const relevant = getRelevantColonizationRegions(definition, state);
    expect(relevant.map((region) => region.id)).toEqual(definition.regions.map(region => region.id));
  });

  it('keeps every region inspectable during the first founding commitment', () => {
    const state = { ...makeState(), commitments: [makeFoundingCommitment('mars_elysium')] };
    const relevant = getRelevantColonizationRegions(definition, state);
    expect(relevant.map((region) => region.id)).toEqual(definition.regions.map(region => region.id));
  });

  it('keeps unreachable regions inspectable after establishment', () => {
    const state = makeState(makeSettlement('mars_elysium', 'established'));
    const relevant = getRelevantColonizationRegions(definition, state);
    const relevantIds = new Set(relevant.map((region) => region.id));
    expect(relevantIds.size).toBe(50);
    expect(relevantIds.has('mars_olympus')).toBe(true);
  });
});

function makeState(settlement?: RegionalOrCloudSettlementRecord): PlanetColonizationState {
  return { ...createColonizationPlanetTestState('mars'), isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'],
    earthSettlerTransits: [],
    settlements: settlement ? { [settlement.id]: settlement } : {}, commitments: [],
    lastSimulatedYear: 2033,
    lastProjectionPhaseId: 'mars_phase_1_warming', completedTransitionIds: [],
    cloudSettlementProjects: {},
    historicalFacts: emptyHistory() };
}

function emptyHistory() {
  return { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null };
}

function makeSettlement(regionId: string, _stage: 'pioneer' | 'established' | 'developed' |
  'highly_developed'): OrdinarySettlementRecord {
  return { kind: 'ordinary', id: regionId, name: regionId, planetId: 'mars', regionId,
    environment: 'surface', primaryFocus: 'agriculture', foundedYear: 2033,
    population: 100_000, secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}

function makeFoundingCommitment(regionId: string): FoundingCommitment {
  return { id: `founding:${regionId}`, kind: 'founding', planetId: 'mars',
    settlementId: `${regionId}_settlement`, settlementName: regionId,
    environment: 'surface', primaryFocus: 'agriculture',
    regionId, settlersCommitted: 10_000, investmentPresetId: 'standard',
    mercuryCost: { commonOre: 600, rareMetals: 100, polarVolatiles: 40 },
    startedYear: 2033, completionYear: 2053 };
}
