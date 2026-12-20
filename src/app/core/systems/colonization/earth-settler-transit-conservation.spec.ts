import { describe, expect, it } from 'vitest';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type { ColonizationSharedData, ColonizationState } from '@app/core/models';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';
import { advanceEarthSettlerTransits } from './earth-settler-transit';

const tuning = sharedJson as unknown as ColonizationSharedData;
const pool: ColonizationState['earthSettlerPool'] = {
  availableSettlers: 0, allocations: [], firstUnlockYear: null, lastGrantYear: null,
};

describe('persisted Earth transit conservation', () => {
  it('retains all arriving people when the destination balance would overflow', () => {
    const state = createColonizationPlanetTestState('mars', { isUnlocked: true,
      settlements: { city: makeCity(Number.MAX_SAFE_INTEGER) }, earthSettlerTransits: [
        makeFlight('a', 1), makeFlight('b', 1),
      ] });
    const result = advanceEarthSettlerTransits(state, pool, 2037, tuning, null);
    expect(result.state).toBe(state);
    expect(result.pool).toBe(pool);
    expect(result.arrivedSettlers).toBe(0);
  });

  it('delivers an exactly safe aggregate without dropping or creating people', () => {
    const state = createColonizationPlanetTestState('mars', { isUnlocked: true,
      settlements: { city: makeCity(Number.MAX_SAFE_INTEGER - 1) }, earthSettlerTransits: [
        makeFlight('a', 1),
      ] });
    const result = advanceEarthSettlerTransits(state, pool, 2037, tuning, null);
    expect(result.arrivedSettlers).toBe(1);
    expect(result.state.earthSettlerTransits).toEqual([]);
    expect(result.state.settlements['city'].population).toBe(Number.MAX_SAFE_INTEGER);
  });
});

function makeCity(population: number) {
  return { kind: 'ordinary' as const, id: 'city', name: 'City', planetId: 'mars' as const,
    population, regionId: 'mars_elysium', environment: 'surface' as const,
    primaryFocus: 'agriculture' as const, foundedYear: 2033, secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}

function makeFlight(id: string, settlers: number) {
  return { id, allocationId: `allocation-${id}`,
    target: { kind: 'existing_settlement' as const, planetId: 'mars' as const, settlementId: 'city' },
    settlers, paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
    launchedYear: 2033, arrivalYear: 2037, propulsionMode: 'chemical' as const };
}
