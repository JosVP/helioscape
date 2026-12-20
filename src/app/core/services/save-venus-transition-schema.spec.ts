import { describe, expect, it } from 'vitest';
import { isCurrentSerializedGameState } from './save-schema';
import { currentSaveFixture } from './save.spec-fixtures';

describe('Venus transition save schema', () => {
  it('stores Terminator residents independently from cloud transitions', () => {
    const state = currentSaveFixture();
    const terminator = {
      kind: 'terminator' as const,
      id: 'terminus',
      name: 'Terminus',
      planetId: 'venus' as const,
      population: 100,
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      routeId: 'terminator-route',
      commissionedYear: 2045,
      expansionModules: 0,
      propulsion: { unitCount: 3 as const, failedUnit: null, failureCount: 0, firstFailureYear: null,
        nextFailureYear: 2195, robustResearchAvailableYear: null, robustResearchCompletedYear: null,
        upgraded: false, orders: [] },
    };
    state.colonization = {
      ...state.colonization,
      venus: { ...state.colonization.venus, terminatorCities: { terminus: terminator } },
    };
    state.planets = { ...state.planets,
      venus: { ...state.planets['venus'], population: terminator.population } };

    expect(isCurrentSerializedGameState(state)).toBe(true);
  });

  it('rejects cloud-to-Terminator transition saves without compatibility migration', () => {
    const state = JSON.parse(JSON.stringify(currentSaveFixture())) as Record<string, unknown>;
    const colonization = state['colonization'] as Record<string, unknown>;
    const venus = colonization['venus'] as Record<string, unknown>;
    const terminator = {
      kind: 'terminator',
      id: 'terminus',
      name: 'Terminus',
      planetId: 'venus',
      population: 100,
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      routeId: 'terminator-route',
      commissionedYear: 2045,
      expansionModules: 0,
      propulsion: { unitCount: 3 as const, failedUnit: null, failureCount: 0, firstFailureYear: null,
        nextFailureYear: 2195, robustResearchAvailableYear: null, robustResearchCompletedYear: null,
        upgraded: false, orders: [] },
    };
    const transition = {
      capabilityId: 'terminator-route',
      path: 'terminator',
      status: 'completed',
      destinationRegionId: null,
      committedYear: 2040,
      completionYear: 2045,
      completedYear: 2045,
      cost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    };
    state['colonization'] = {
      ...colonization,
      venus: {
        ...venus,
        terminatorCities: { terminus: terminator },
        venusTransitions: { terminus: transition },
      },
    };
    const planets = state['planets'] as Record<string, Record<string, unknown>>;
    state['planets'] = { ...planets,
      venus: { ...planets['venus'], population: terminator['population'] } };

    expect(isCurrentSerializedGameState(state)).toBe(false);
  });
});
