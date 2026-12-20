import { describe, expect, it } from 'vitest';
import marsPocMap from '../../../../../public/data/ai/colonization/poc-geography/mars.json';
import { marsColonization } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, OrdinarySettlementRecord,
  PlanetColonizationState, RegionalOrCloudSettlementRecord } from '@app/core/models';
import { parsePocGeographyMap } from '@app/core/models/colonization-poc-geography.validation';
import type { RegionReachGraph } from '../../models/colonization-reach.model';
import { getCurrentOrdinaryRegionEligibility } from './colonization-current-reach';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';

const marsDefinition = marsColonization as unknown as ColonizationPlanetDefinition;
const marsPocGeography = parsePocGeographyMap(marsPocMap, marsDefinition);
const definition = {
  planetId: 'mars',
  regions: [
    { id: 'a', planetId: 'mars', neighborRegionIds: ['b'] },
    { id: 'b', planetId: 'mars', neighborRegionIds: ['a', 'c'] },
    { id: 'c', planetId: 'mars', neighborRegionIds: ['b', 'd'] },
    { id: 'd', planetId: 'mars', neighborRegionIds: ['c'] },
  ],
} satisfies RegionReachGraph;

describe('current ordinary founding reach adapter', () => {
  it('uses Pioneer settlements as anchors and allows exactly two graph steps', () => {
    const state = stateWith(settlement('pioneer'));
    expect(getCurrentOrdinaryRegionEligibility(definition, state, 'c'))
      .toEqual({ eligible: true, hops: 2 });
    expect(getCurrentOrdinaryRegionEligibility(definition, state, 'd'))
      .toEqual({ eligible: false, reason: 'unreachable' });
  });

  it('applies the provisional Mars map graph to ordinary reach', () => {
    const graph: RegionReachGraph = {
      planetId: marsPocGeography.planetId,
      regions: marsPocGeography.regions,
    };
    const anchor = { ...settlement('pioneer'), regionId: 'mars_arcadia' };
    const state = stateWith(anchor);
    expect(getCurrentOrdinaryRegionEligibility(graph, state, 'mars_borealis'))
      .toEqual({ eligible: true, hops: 2 });
    expect(getCurrentOrdinaryRegionEligibility(graph, state, 'mars_elysium'))
      .toEqual({ eligible: false, reason: 'unreachable' });
  });

  it('allows any otherwise valid first root but blocks another while that root is pending', () => {
    expect(getCurrentOrdinaryRegionEligibility(definition, stateWith(), 'd'))
      .toEqual({ eligible: true, hops: null });
    const state = { ...stateWith(), commitments: [{
      id: 'founding:pending', kind: 'founding' as const, planetId: 'mars' as const,
      settlementId: 'pending', settlementName: 'Pending', environment: 'surface' as const,
      primaryFocus: 'agriculture' as const,
      regionId: 'a', settlersCommitted: 10_000, investmentPresetId: 'standard' as const,
      mercuryCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      startedYear: 1, completionYear: 2,
    }] };
    expect(getCurrentOrdinaryRegionEligibility(definition, state, 'c'))
      .toEqual({ eligible: false, reason: 'pending_network_root' });
  });

  it('treats a planned Venus surface descent as a root reservation, not an anchor', () => {
    const state = { ...createColonizationPlanetTestState('venus'),
      venusTransitions: { cloudCity: { capabilityId: 'terrestrial-route',
        path: 'terrestrial' as const, status: 'planned' as const, destinationRegionId: 'a',
        destinationEnvironment: 'surface' as const,
        committedYear: null, completionYear: null, completedYear: null,
        cost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 } } } };
    expect(getCurrentOrdinaryRegionEligibility(definition, state, 'c'))
      .toEqual({ eligible: false, reason: 'pending_network_root' });
    expect(getCurrentOrdinaryRegionEligibility(definition, state, 'd', 'cloudCity'))
      .toEqual({ eligible: true, hops: null });
  });
});

function stateWith(...settlements: RegionalOrCloudSettlementRecord[]): PlanetColonizationState {
  return { ...createColonizationPlanetTestState('mars'),
    planetId: 'mars', isUnlocked: true, unlockedByPolicyId: null,
    unlockedSettlementTypes: ['surface'], earthSettlerTransits: [],
    settlements: Object.fromEntries(settlements.map(item => [item.id, item])),
    commitments: [], lastSimulatedYear: 1,
    lastProjectionPhaseId: null, completedTransitionIds: [], cloudSettlementProjects: {},
    historicalFacts: { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
      formerCapitalSettlementIds: [], capitalOvertaking: null },
  };
}

function settlement(_stage: 'pioneer' | 'established' | 'developed' | 'highly_developed'): OrdinarySettlementRecord {
  return {
    kind: 'ordinary', id: 'resident-a', name: 'Resident', planetId: 'mars',
    regionId: 'a', environment: 'surface', primaryFocus: 'agriculture', foundedYear: 1,
    population: 10_000, secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
  };
}
