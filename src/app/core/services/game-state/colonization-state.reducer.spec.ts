import { describe, expect, it } from 'vitest';
import type { ColonizationState, FoundingCommitment, PlanetColonizationState } from '@app/core/models';
import { commitColonization } from './colonization-state.reducer';

const resources = { commonOre: 1000, rareMetals: 200, polarVolatiles: 100 };

describe('colonization atomic commitment reducer', () => {
  it('deducts resources and reserves settlers exactly once', () => {
    const result = commitColonization(makeState(), resources, resources, makeCommitment());
    expect(result.queued).toBe(true);
    expect(result.resources).toEqual({ commonOre: 700, rareMetals: 150, polarVolatiles: 80 });
    expect(result.state.mars.availableSettlers).toBe(80_000);
    expect(result.state.mars.commitments).toHaveLength(1);

    const duplicate = commitColonization(result.state, result.resources, result.resources,
      { ...makeCommitment(), id: 'founding:elysium:duplicate' });
    expect(duplicate.queued).toBe(false);
    expect(duplicate.state).toBe(result.state);
    expect(duplicate.resources).toBe(result.resources);
  });

  it('fails atomically when either affordability or settlers validation fails', () => {
    const state = makeState();
    const unaffordable = commitColonization(state, resources,
      { commonOre: 299, rareMetals: 200, polarVolatiles: 100 }, makeCommitment());
    expect(unaffordable.queued).toBe(false);
    expect(unaffordable.state).toBe(state);
    expect(unaffordable.resources).toBe(resources);

    const tooManySettlers = commitColonization(state, resources, resources,
      { ...makeCommitment(), settlersCommitted: 100_001 });
    expect(tooManySettlers.queued).toBe(false);
    expect(tooManySettlers.state).toBe(state);
    expect(tooManySettlers.resources).toBe(resources);
  });
});

function makeState(): ColonizationState {
  const mars: PlanetColonizationState = { planetId: 'mars', isUnlocked: true,
    unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'], availableSettlers: 100_000,
    earthSettlerReserve: 0, earthSettlerQueue: 0, earthSettlerTransits: [],
    settlements: {}, commitments: [], lastSimulatedYear: 2033, lastSettlerGrantYear: 2033,
    lastProjectionPhaseId: null, completedTransitionIds: [], cloudSettlementProjects: {},
    historicalFacts: { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
      formerCapitalSettlementIds: [], capitalOvertaking: null } };
  const venus: PlanetColonizationState = { ...mars, planetId: 'venus' };
  return { mars, venus };
}

function makeCommitment(): FoundingCommitment {
  return { id: 'founding:elysium:2033', kind: 'founding', planetId: 'mars',
    settlementId: 'elysium', settlementName: 'Elysium', settlementType: 'surface',
    regionId: 'mars_elysium', settlersCommitted: 20_000, investmentPresetId: 'basic',
    mercuryCost: { commonOre: 300, rareMetals: 50, polarVolatiles: 20 },
    startedYear: 2033, completionYear: 2053 };
}
