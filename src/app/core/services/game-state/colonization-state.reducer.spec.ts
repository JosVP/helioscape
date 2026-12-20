import { describe, expect, it } from 'vitest';
import type { ColonizationState, FoundingCommitment, PlanetColonizationState } from '@app/core/models';
import type { RegionReachGraph } from '../../models/colonization-reach.model';
import { commitColonization, setSettlementPopulation } from './colonization-state.reducer';
import { createInitialOuterResearchOutposts } from '../../models/colonization-outpost-world';
import { createColonizationPlanetTestState, createOrdinarySettlementTestRecord }
  from '@app/core/testing/colonization-state-test-fixtures';

const resources = { commonOre: 1000, rareMetals: 200, polarVolatiles: 100 };
const reachGraph: RegionReachGraph = { planetId: 'mars', regions: [
  { id: 'mars_elysium', planetId: 'mars', neighborRegionIds: ['mars_utopia'] },
  { id: 'mars_utopia', planetId: 'mars', neighborRegionIds: ['mars_elysium'] },
] };

describe('colonization atomic commitment reducer', () => {
  it('rejects direct founding so only a funded target flight can add residents', () => {
    const result = commitColonization(makeState(), resources, resources, makeCommitment(), reachGraph);
    expect(result.queued).toBe(false);
    expect(result.resources).toBe(resources);
    expect(result.state.mars.commitments).toHaveLength(0);
  });

  it('does not create commitments for repeated direct founding submits', () => {
    const state = makeState();
    const first = commitColonization(state, resources, resources, makeCommitment(), reachGraph);
    const repeated = commitColonization(first.state, first.resources, first.resources,
      { ...makeCommitment(), id: 'founding:utopia:2033', settlementId: 'utopia',
        regionId: 'mars_utopia' }, reachGraph);
    expect(first.queued).toBe(false);
    expect(repeated.queued).toBe(false);
    expect(repeated.state).toBe(state);
    expect(repeated.resources).toBe(resources);
  });

  it('fails atomically when either affordability or settlers validation fails', () => {
    const state = makeState();
    const unaffordable = commitColonization(state, resources,
      { commonOre: 299, rareMetals: 200, polarVolatiles: 100 }, makeCommitment(), reachGraph);
    expect(unaffordable.queued).toBe(false);
    expect(unaffordable.state).toBe(state);
    expect(unaffordable.resources).toBe(resources);

    const tooManySettlers = commitColonization(state, resources, resources,
      { ...makeCommitment(), settlersCommitted: 100_001 }, reachGraph);
    expect(tooManySettlers.queued).toBe(false);
    expect(tooManySettlers.state).toBe(state);
    expect(tooManySettlers.resources).toBe(resources);
  });
});

describe('debug population reducer', () => {
  it('rebuilds secondary allocation for a changed total while preserving its activation baseline', () => {
    const state = stateWithSecondarySettlement();
    const increased = setSettlementPopulation(state, 'mars', 'settlement', 10);
    const record = increased.mars.settlements['settlement'];

    expect(record).toMatchObject({ population: 10, secondaryFocus: {
      activationPrimaryPopulation: 5, assignedPopulation: 3, splitRemainder: 2,
    } });

    const decreased = setSettlementPopulation(increased, 'mars', 'settlement', 8);
    expect(decreased.mars.settlements['settlement']).toMatchObject({
      population: 8, secondaryFocus: {
        activationPrimaryPopulation: 5, assignedPopulation: 3, splitRemainder: 0,
      },
    });
  });

  it('rejects totals below the fixed secondary-focus activation baseline', () => {
    const state = stateWithSecondarySettlement();

    expect(setSettlementPopulation(state, 'mars', 'settlement', 4)).toBe(state);
  });

  it('rejects debug population totals below funded support cohorts', () => {
    const settlement = createOrdinarySettlementTestRecord('mars', {
      id: 'settlement',
      population: 100,
    });
    const mars = createColonizationPlanetTestState('mars', {
      settlements: { settlement },
      fundedSupportCohorts: [{ id: 'founding', settlementId: 'settlement', source: 'founding',
        arrivalYear: 2033, residentCount: 60 }],
    });
    const state: ColonizationState = { mars, venus: createColonizationPlanetTestState('venus'),
      earthSettlerPool: { availableSettlers: 0, allocations: [],
        firstUnlockYear: null, lastGrantYear: null }, annualResourceLedger: null,
      outerWorldResearchOutposts: createInitialOuterResearchOutposts() };

    expect(setSettlementPopulation(state, 'mars', 'settlement', 59)).toBe(state);
  });
});

function stateWithSecondarySettlement(): ColonizationState {
  const settlement = createOrdinarySettlementTestRecord('mars', {
    id: 'settlement',
    population: 5,
    secondaryFocus: { focus: 'city', activationPrimaryPopulation: 5,
      assignedPopulation: 0, splitRemainder: 0 },
  });
  const mars = createColonizationPlanetTestState('mars', { settlements: { settlement } });
  const venus = createColonizationPlanetTestState('venus');
  return { mars, venus, earthSettlerPool: {
    availableSettlers: 0, allocations: [],
    firstUnlockYear: null, lastGrantYear: null,
  }, annualResourceLedger: null, outerWorldResearchOutposts: createInitialOuterResearchOutposts() };
}

function makeState(): ColonizationState {
  const mars: PlanetColonizationState = createColonizationPlanetTestState('mars', {
    isUnlocked: true, unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'],
    lastSimulatedYear: 2033 });
  const venus: PlanetColonizationState = { ...mars, planetId: 'venus' };
  return { mars, venus, earthSettlerPool: { availableSettlers: 0,
    allocations: [], firstUnlockYear: null, lastGrantYear: null }, annualResourceLedger: null,
  outerWorldResearchOutposts: createInitialOuterResearchOutposts() };
}

function makeCommitment(): FoundingCommitment {
  return { id: 'founding:elysium:2033', kind: 'founding', planetId: 'mars',
    settlementId: 'elysium', settlementName: 'Elysium', environment: 'surface',
    primaryFocus: 'agriculture',
    regionId: 'mars_elysium', settlersCommitted: 20_000, investmentPresetId: 'basic',
    mercuryCost: { commonOre: 300, rareMetals: 50, polarVolatiles: 20 },
    startedYear: 2033, completionYear: 2053 };
}
