import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, FoundingCommitment,
  OrdinarySettlementRecord, PlanetColonizationState, RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import { getCommitmentProgress } from './colonization-growth';
import { advancePlanetColonization } from './colonization-simulation';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';

const definition = marsJson as unknown as ColonizationPlanetDefinition;
const tuning = sharedJson as unknown as ColonizationSharedData;

describe('colonization deterministic simulation', () => {
  it('keeps unpaid natural growth out of annual state across tick grouping', () => {
    const start = makeState({ mars_elysium_city: makeSettlement() });
    const direct = advancePlanetColonization(start, 2083, definition, tuning, 'mars_phase_1_warming').state;
    let yearly = start;
    for (let year = 2034; year <= 2083; year += 1) {
      yearly = advancePlanetColonization(yearly, year, definition, tuning, 'mars_phase_1_warming').state;
    }
    expect(yearly).toEqual(direct);
    expect(direct.settlements['mars_elysium_city'].population).toBe(10_000);
    expect(direct.settlements['mars_elysium_city'].progress.naturalGrowth).toBe(0);
  });

  it('segments growth at a terraforming phase boundary across skipped years', () => {
    const start: PlanetColonizationState = { ...makeState({ mars_elysium_city: makeSettlement() }),
      lastProjectionPhaseId: 'mars_phase_1_warming' };
    const direct = advancePlanetColonization(start, 2083, definition, tuning,
      'mars_phase_4_water', 2050).state;
    let yearly: PlanetColonizationState = start;
    for (let year = 2034; year <= 2083; year += 1) {
      const phaseId = year <= 2050 ? 'mars_phase_1_warming' : 'mars_phase_4_water';
      yearly = advancePlanetColonization(yearly, year, definition, tuning, phaseId,
        phaseId === 'mars_phase_4_water' ? 2050 : 2033).state;
    }
    expect(yearly).toEqual(direct);
  });

  it('does not complete legacy founding commitments without a target flight', () => {
    const commitment = makeFoundingCommitment();
    const start: PlanetColonizationState = { ...makeState({}), commitments: [commitment] };
    const before = advancePlanetColonization(start, 2042, definition, tuning, 'mars_phase_1_warming').state;
    expect(before.commitments).toHaveLength(1);
    expect(before.settlements['mars_arcadia_city']).toBeUndefined();

    const direct = advancePlanetColonization(start, 2060, definition, tuning, 'mars_phase_1_warming').state;
    let grouped: PlanetColonizationState = start;
    for (const year of [2038, 2043, 2051, 2060]) {
      grouped = advancePlanetColonization(grouped, year, definition, tuning, 'mars_phase_1_warming').state;
    }
    expect(grouped).toEqual(direct);
    expect(direct.commitments).toEqual([commitment]);
    expect(direct.settlements['mars_arcadia_city']).toBeUndefined();
  });

  it('derives stable commitment progress without storing mutable progress', () => {
    const commitment = makeFoundingCommitment();
    expect(getCommitmentProgress(commitment, 2033)).toBe(0);
    expect(getCommitmentProgress(commitment, 2038)).toBe(0.5);
    expect(getCommitmentProgress(commitment, 2043)).toBe(1);
    expect(getCommitmentProgress(commitment, 2100)).toBe(1);
  });

  it('does not auto-convert a Martian settlement when its projected region is submerged', () => {
    const hellas = { ...makeSettlement(), id: 'hellas', name: 'Hellas', regionId: 'mars_hellas',
      population: 250_000 };
    const start = makeState({ hellas });

    const result = advancePlanetColonization(start, 2050, definition, tuning,
      'mars_phase_4_water', 2050).state.settlements['hellas'];

    expect(result).toMatchObject({ id: 'hellas', name: 'Hellas', kind: 'ordinary',
      regionId: 'mars_hellas', environment: 'surface' });
    expect(result.population).toBeGreaterThan(0);
  });

  it('retains each arrival event identity across stepped and skipped years', () => {
    const target = { kind: 'existing_settlement' as const, planetId: 'mars' as const,
      settlementId: 'mars_elysium_city' };
    const start: PlanetColonizationState = { ...makeState({ mars_elysium_city: makeSettlement() }),
      earthSettlerTransits: [2035, 2037].map(year => ({
        id: `flight-${year}`, allocationId: `allocation-${year}`, target, settlers: 100,
        paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
        launchedYear: 2033, arrivalYear: year, propulsionMode: 'chemical' as const,
      })) };
    const direct = advancePlanetColonization(start, 2040, definition, tuning, 'mars_phase_1_warming');
    let stepped = start;
    for (let year = 2034; year <= 2040; year++) {
      stepped = advancePlanetColonization(stepped, year, definition, tuning, 'mars_phase_1_warming').state;
    }
    expect(direct.events.filter(event => event.kind === 'settlers_arrived')).toHaveLength(2);
    expect(direct.state.completedTransitionIds).toContain('settlers-arrival:flight-2035');
    expect(direct.state.completedTransitionIds).toContain('settlers-arrival:flight-2037');
    expect(direct.state).toEqual(stepped);
    expect(advancePlanetColonization(direct.state, 2040, definition, tuning, 'mars_phase_1_warming')
      .events.filter(event => event.kind === 'settlers_arrived')).toEqual([]);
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
  return { kind: 'ordinary', id: 'mars_elysium_city', name: 'Elysium', planetId: 'mars',
    regionId: 'mars_elysium', environment: 'surface', primaryFocus: 'agriculture',
    foundedYear: 2033, population: 10_000, secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}

function makeFoundingCommitment(): FoundingCommitment {
  return { id: 'founding:mars_arcadia_city:2033', kind: 'founding', planetId: 'mars',
    settlementId: 'mars_arcadia_city', settlementName: 'Arcadia',
    environment: 'surface', primaryFocus: 'agriculture',
    regionId: 'mars_arcadia', settlersCommitted: 20_000, investmentPresetId: 'standard',
    mercuryCost: { commonOre: 600, rareMetals: 100, polarVolatiles: 40 },
    startedYear: 2033, completionYear: 2043 };
}
