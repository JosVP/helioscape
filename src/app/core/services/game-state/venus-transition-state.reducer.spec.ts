import { describe, expect, it } from 'vitest';
import { createInitialOuterResearchOutposts } from '../../models/colonization-outpost-world';
import type {
  ColonizationState, ResourceStore, VenusSettlementTransitionState, VenusTransitionCapability,
} from '@app/core/models';
import { createCloudSettlementTestRecord, createColonizationPlanetTestState }
  from '@app/core/testing/colonization-state-test-fixtures';
import type { RegionReachGraph } from '../../models/colonization-reach.model';
import { advanceVenusTransitions, commitVenusTransition, planVenusTransition }
  from './venus-transition-state.reducer';

const cost: Readonly<ResourceStore> = { commonOre: 180, rareMetals: 40, polarVolatiles: 20 };
const capability: VenusTransitionCapability = {
  id: 'venus_cloud_to_surface',
  path: 'terrestrial',
  displayName: 'Terrestrial descent',
  description: 'Move a cloud settlement to a viable surface region.',
  targetType: 'surface',
  requiredTechIds: ['venus_cloud_settlement_descent'],
  requiredChoiceIds: [],
  allowedSurfaceStates: ['land', 'coastal'],
  minimumOceanCoveragePercent: 0,
  minimumHabitabilityStars: 2,
  durationYears: 10,
  cost,
  isIrreversible: true,
};
const destinationRegionId = 'venus_surface_region';
const graph: RegionReachGraph = { planetId: 'venus', regions: [{
  id: destinationRegionId, planetId: 'venus', neighborRegionIds: [],
}] };

describe('Venus transition state reducer', () => {
  it('only plans a canonical transition for an untransformed cloud settlement', () => {
    const state = initialState();
    const planned = planVenusTransition(state, 'cloud', plannedTransition(), [capability]);

    expect(planned).not.toBe(state);
    expect(planVenusTransition(state, 'cloud', {
      ...plannedTransition(), cost: { ...cost, commonOre: 0 },
    }, [capability])).toBe(state);

    const ordinaryState = { ...state, venus: { ...state.venus,
      settlements: { ordinary: { ...createCloudSettlementTestRecord({ id: 'ordinary' }),
        kind: 'ordinary' as const, regionId: destinationRegionId, environment: 'surface' as const,
        foundedYear: 2033, secondaryFocus: null } },
    } };
    expect(planVenusTransition(ordinaryState, 'ordinary', {
      ...plannedTransition(), capabilityId: capability.id,
    }, [capability])).toBe(ordinaryState);
  });

  it('commits a planned debit once and rejects changed or underfunded claims', () => {
    const state = initialState();
    const planned = planVenusTransition(state, 'cloud', plannedTransition(), [capability]);
    const committed = { ...plannedTransition(), status: 'committed' as const,
      committedYear: 2040, completionYear: 2050 };
    const resources = { commonOre: 200, rareMetals: 50, polarVolatiles: 30 };

    expect(commitVenusTransition(planned, resources, { commonOre: 179, rareMetals: 40,
      polarVolatiles: 20 }, 'cloud', committed, graph, [capability]).committed).toBe(false);
    expect(commitVenusTransition(planned, resources, resources, 'cloud', {
      ...committed, cost: { ...cost, commonOre: 0 },
    }, graph, [capability]).committed).toBe(false);
    expect(commitVenusTransition(planned, resources, resources, 'cloud', {
      ...committed, path: 'marine',
    }, graph, [capability]).committed).toBe(false);

    const result = commitVenusTransition(planned, resources, resources, 'cloud', committed,
      graph, [capability]);
    expect(result.committed).toBe(true);
    expect(result.resources).toEqual({ commonOre: 20, rareMetals: 10, polarVolatiles: 10 });
    expect(commitVenusTransition(result.state, result.resources, result.resources, 'cloud',
      committed, graph, [capability])).toMatchObject({ committed: false, resources: result.resources });
  });

  it('preserves the approved coastal environment through descent completion', () => {
    const state = initialState();
    const planned = { ...plannedTransition(), destinationEnvironment: 'coastal' as const };
    const plannedState = planVenusTransition(state, 'cloud', planned, [capability]);
    const committed = { ...planned, status: 'committed' as const, committedYear: 2040,
      completionYear: 2050 };
    const result = commitVenusTransition(plannedState,
      { commonOre: 200, rareMetals: 50, polarVolatiles: 30 },
      { commonOre: 200, rareMetals: 50, polarVolatiles: 30 }, 'cloud', committed, graph, [capability]);
    const completed = advanceVenusTransitions(result.state, 2050);

    expect(completed.venus.settlements['cloud']).toMatchObject({
      kind: 'ordinary', regionId: destinationRegionId, environment: 'coastal',
    });
  });
});

function initialState(): ColonizationState {
  const city = createCloudSettlementTestRecord({ id: 'cloud' });
  return {
    mars: createColonizationPlanetTestState('mars'),
    venus: createColonizationPlanetTestState('venus', {
      settlements: { [city.id]: city },
    }),
    earthSettlerPool: { availableSettlers: 0, allocations: [],
      firstUnlockYear: null, lastGrantYear: null },
    annualResourceLedger: null,
    outerWorldResearchOutposts: createInitialOuterResearchOutposts(),
  };
}

function plannedTransition(): VenusSettlementTransitionState {
  return {
    capabilityId: capability.id,
    path: capability.path,
    status: 'planned',
    destinationRegionId,
    destinationEnvironment: 'surface',
    committedYear: null,
    completionYear: null,
    completedYear: null,
    cost,
  };
}
