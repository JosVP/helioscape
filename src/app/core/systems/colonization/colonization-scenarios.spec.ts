import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData,
  OrdinarySettlementRecord, PlanetColonizationState, RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import { getFoundingEconomy } from './colonization-economy';
import { advancePlanetColonization } from './colonization-simulation';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';

const definition = marsJson as unknown as ColonizationPlanetDefinition;
const tuning = sharedJson as unknown as ColonizationSharedData;
const standard = tuning.investmentPresets[1];

interface OpeningResult {
  readonly regionId: string;
  readonly population: number;
}

describe('Milestone 6 Mars strategy scenarios', () => {
  it('keeps geography trade-offs in regional traits rather than reach-based premiums', () => {
    const state = makeState(makeSettlement('mars_poc_sector_01', 100_000));
    const arcadia = getRegion('mars_arcadia');
    const borealis = getRegion('mars_borealis');
    const nearby = getFoundingEconomy(arcadia, state, tuning, standard,
      getProjection(arcadia, 'mars_phase_1_warming'));
    const remote = getFoundingEconomy(borealis, state, tuning, standard,
      getProjection(borealis, 'mars_phase_1_warming'));
    expect(nearby.isAdjacent).toBe(true);
    expect(remote.isAdjacent).toBe(false);
    expect(nearby.mercuryCost.commonOre).toBeLessThan(remote.mercuryCost.commonOre);
    expect(nearby.durationYears).toBeLessThan(remote.durationYears);
  });

  it('does not create a support receipt from a legacy founding commitment', () => {
    const state = createColonizationPlanetTestState('mars');
    const commitment = {
      id: 'founding:receipt-test:2033', kind: 'founding' as const, planetId: 'mars' as const,
      settlementId: 'receipt-test', settlementName: 'Receipt Test', regionId: 'mars_elysium',
      environment: 'surface' as const, primaryFocus: 'agriculture' as const,
      settlersCommitted: 10_000, investmentPresetId: 'standard' as const,
      mercuryCost: standard.mercuryCost, startedYear: 2033, completionYear: 2034,
    };
    const first = advancePlanetColonization({ ...state, commitments: [commitment] }, 2034,
      definition, tuning, 'mars_phase_1_warming');
    expect(first.state.fundedSupportCohorts).toEqual([]);
    expect(first.state.settlements['receipt-test']).toBeUndefined();
    const repeated = advancePlanetColonization(first.state, 2034, definition, tuning,
      'mars_phase_1_warming');
    expect(repeated.state.fundedSupportCohorts).toEqual(first.state.fundedSupportCohorts);
  });

  it('keeps Borealis founding cost independent from future projection values', () => {
    const state = makeState(makeSettlement('mars_elysium', 100_000));
    const borealis = getRegion('mars_borealis');
    const current = getFoundingEconomy(borealis, state, tuning, standard,
      getProjection(borealis, 'mars_phase_1_warming'));
    const future = getFoundingEconomy(borealis, state, tuning, standard,
      getProjection(borealis, 'mars_phase_bio'));
    expect(current.isAdjacent).toBe(false);
    expect(future.mercuryCost).toEqual(current.mercuryCost);
  });

  it('does not credit unfunded natural growth during annual simulation', () => {
    const results = ['mars_elysium', 'mars_arcadia', 'mars_utopia', 'mars_olympus']
      .map((regionId) => runOpening(regionId));
    expect(results.map((result) => result.population)).toEqual([100_000, 100_000, 100_000, 100_000]);
  });
});

function runOpening(regionId: string): OpeningResult {
  const settlement = makeSettlement(regionId, 100_000);
  const result = advancePlanetColonization(makeState(settlement), 2133,
    definition, tuning, 'mars_phase_1_warming');
  const grown = result.state.settlements[regionId];
  if (!grown) throw new Error(`Missing simulated settlement ${regionId}`);
  return { regionId, population: grown.population };
}

function getRegion(id: string) {
  const region = definition.regions.find((item) => item.id === id);
  if (!region) throw new Error(`Missing region ${id}`);
  return region;
}

function getProjection(region: ReturnType<typeof getRegion>, phaseId: string) {
  return region.projections.find((item) => item.phaseId === phaseId);
}

function makeState(settlement: RegionalOrCloudSettlementRecord): PlanetColonizationState {
  return { ...createColonizationPlanetTestState('mars'), isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'],
    earthSettlerTransits: [],
    settlements: { [settlement.id]: settlement }, commitments: [], lastSimulatedYear: 2033,
    lastProjectionPhaseId: 'mars_phase_1_warming',
    completedTransitionIds: [], cloudSettlementProjects: {}, historicalFacts: emptyHistory() };
}

function emptyHistory() {
  return { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null };
}

function makeSettlement(regionId: string, population: number): OrdinarySettlementRecord {
  return { kind: 'ordinary', id: regionId, name: regionId, planetId: 'mars', regionId,
    environment: 'surface', primaryFocus: 'agriculture', foundedYear: 2033, population,
    secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}
