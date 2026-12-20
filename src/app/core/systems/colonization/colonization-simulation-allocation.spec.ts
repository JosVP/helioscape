import { describe, expect, it } from 'vitest';
import { marsColonization } from '@app/core/testing/colonization-test-data';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';
import shared from '../../../../../public/data/colonization/shared.json';
import type { ColonizationPlanetDefinition, ColonizationSharedData, OrdinarySettlementRecord,
  PlanetColonizationState } from '@app/core/models';
import { advancePlanetColonization } from './colonization-simulation';

const definition = marsColonization as unknown as ColonizationPlanetDefinition;
const tuning = shared as unknown as ColonizationSharedData;

function settlement(population: number): OrdinarySettlementRecord {
  return { kind: 'ordinary', id: 'city', name: 'City', planetId: 'mars', regionId: 'mars_elysium',
    environment: 'surface', primaryFocus: 'agriculture', foundedYear: 2033, population,
    secondaryFocus: { focus: 'city', activationPrimaryPopulation: population, assignedPopulation: 0,
      splitRemainder: 0 },
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}

function state(resident: OrdinarySettlementRecord): PlanetColonizationState {
  return { ...createColonizationPlanetTestState('mars'), isUnlocked: true,
    settlements: { city: resident }, lastSimulatedYear: 2033,
  };
}

describe('shared transport population boundary', () => {
  it('allocates each funded resident arrival through the shared secondary-focus kernel', () => {
    let current = state(settlement(3));
    current = { ...current, earthSettlerTransits: [2034, 2035, 2036, 2037].map((arrivalYear, index) => ({
      id: `flight-${index}`, allocationId: `allocation-${index}`,
      target: { kind: 'existing_settlement' as const, planetId: 'mars' as const, settlementId: 'city' },
      settlers: 1, paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      launchedYear: arrivalYear - 4, arrivalYear, propulsionMode: 'chemical' as const,
    })) };
    const result = advancePlanetColonization(current, 2038, definition, tuning, null).state;
    expect(result.settlements['city']).toMatchObject({
      population: 7,
      secondaryFocus: { activationPrimaryPopulation: 3, assignedPopulation: 2, splitRemainder: 2 },
    });
    expect(result.earthSettlerTransits).toEqual([]);
    expect(result.fundedSupportCohorts).toHaveLength(4);
  });
});
