import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, FoundingCommitment,
  PlanetColonizationState, SettlementState,
} from '@app/core/models';
import { getCommitmentProgress } from './colonization-growth';
import { advancePlanetColonization } from './colonization-simulation';

const definition = marsJson as unknown as ColonizationPlanetDefinition;
const tuning = sharedJson as unknown as ColonizationSharedData;

describe('colonization deterministic simulation', () => {
  it('produces identical growth at a target year across tick grouping', () => {
    const start = makeState({ mars_elysium_city: makeSettlement() });
    const direct = advancePlanetColonization(start, 2083, definition, tuning, 'mars_phase_1_warming').state;
    let yearly = start;
    for (let year = 2034; year <= 2083; year += 1) {
      yearly = advancePlanetColonization(yearly, year, definition, tuning, 'mars_phase_1_warming').state;
    }
    expect(yearly).toEqual(direct);
    expect(direct.settlements['mars_elysium_city'].population).toBeGreaterThan(10_000);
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

  it('completes persisted founding at its authored year across skipped years', () => {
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
    expect(direct.commitments).toEqual([]);
    expect(direct.settlements['mars_arcadia_city'].foundedYear).toBe(2043);
  });

  it('derives stable commitment progress without storing mutable progress', () => {
    const commitment = makeFoundingCommitment();
    expect(getCommitmentProgress(commitment, 2033)).toBe(0);
    expect(getCommitmentProgress(commitment, 2038)).toBe(0.5);
    expect(getCommitmentProgress(commitment, 2043)).toBe(1);
    expect(getCommitmentProgress(commitment, 2100)).toBe(1);
  });

  it('crosses Pioneer to Established when consolidation completes', () => {
    const settlement = { ...makeSettlement(), population: 90_000,
      growthAnchorPopulation: 90_000 };
    const start: PlanetColonizationState = { ...makeState({ mars_elysium_city: settlement }), commitments: [{
      id: 'development:city:established:2033', kind: 'development', planetId: 'mars',
      settlementId: 'mars_elysium_city', targetStage: 'established', settlersCommitted: 10_000,
      investmentPresetId: 'standard', mercuryCost: { commonOre: 600, rareMetals: 100,
        polarVolatiles: 40 }, startedYear: 2033, completionYear: 2033,
    }] };
    const result = advancePlanetColonization(start, 2033, definition, tuning, 'mars_phase_1_warming').state;
    expect(result.settlements['mars_elysium_city'].developmentStage).toBe('established');
    expect(result.settlements['mars_elysium_city'].population).toBe(100_000);
  });

  it('preserves Hellas identity while adapting it to inland-sea habitation', () => {
    const hellas = { ...makeSettlement(), id: 'hellas', name: 'Hellas', regionId: 'mars_hellas',
      population: 250_000, growthAnchorPopulation: 250_000 };
    const start = makeState({ hellas });

    const result = advancePlanetColonization(start, 2050, definition, tuning,
      'mars_phase_4_water', 2050).state.settlements['hellas'];

    expect(result).toMatchObject({ id: 'hellas', name: 'Hellas', type: 'marine',
      regionId: 'mars_hellas', isCapital: true });
    expect(result.population).toBeGreaterThanOrEqual(250_000);
  });
});

function makeState(settlements: Record<string, SettlementState>): PlanetColonizationState {
  return { planetId: 'mars', isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'], availableSettlers: 0,
    earthSettlerReserve: 0, earthSettlerQueue: 0, earthSettlerTransits: [],
    settlements, commitments: [], lastSimulatedYear: 2033, lastSettlerGrantYear: 2033,
    lastProjectionPhaseId: null, completedTransitionIds: [], cloudSettlementProjects: {},
    historicalFacts: emptyHistory() };
}

function emptyHistory() {
  return { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null };
}

function makeSettlement(): SettlementState {
  return { id: 'mars_elysium_city', name: 'Elysium', planetId: 'mars', regionId: 'mars_elysium',
    plannedRegionId: null, type: 'surface', foundedYear: 2033, population: 10_000,
    growthAnchorPopulation: 10_000, growthAnchorYear: 2033, developmentStage: 'pioneer',
    completedDevelopmentInvestments: 0,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    isCapital: true, cloudSettlementState: null, transitionState: null };
}

function makeFoundingCommitment(): FoundingCommitment {
  return { id: 'founding:mars_arcadia_city:2033', kind: 'founding', planetId: 'mars',
    settlementId: 'mars_arcadia_city', settlementName: 'Arcadia', settlementType: 'surface',
    regionId: 'mars_arcadia', settlersCommitted: 20_000, investmentPresetId: 'standard',
    mercuryCost: { commonOre: 600, rareMetals: 100, polarVolatiles: 40 },
    startedYear: 2033, completionYear: 2043 };
}
