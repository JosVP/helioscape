import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ColonizationState } from '@app/core/models';
import { createTerminatorCityTestRecord } from '@app/core/testing/colonization-state-test-fixtures';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { GameStateService } from '../game-state.service';
import { advanceEarthSettlerTransits } from '../../systems/colonization/earth-settler-transit';
import { tuning } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';

describe('Terminator paid-transit save conservation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('round-trips the exact commissioned-city flight and retains it after a capacity conflict', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    configureColonizationTest('venus');
    const game = TestBed.inject(GameStateService);
    const definition = preparedColonizationContracts.terminator?.definition;
    if (!definition) throw new Error('Expected prepared Terminator definition');
    const year = game.gameYear();
    const city = createTerminatorCityTestRecord({ id: 'term-save-city', name: 'Terminus',
      routeId: definition.routeId, commissionedYear: year,
      population: definition.basePopulationCapacity });
    const componentIds = definition.basePackages.map(item => item.componentId);
    const project = { kind: 'terminator_commission' as const, id: 'term-save-project',
      cityId: city.id, name: city.name, routeId: definition.routeId, startedYear: year,
      requiredComponentIds: componentIds, completedComponentIds: componentIds, completedYear: year };
    const target = { kind: 'existing_settlement' as const, planetId: 'venus' as const,
      settlementId: city.id };
    const flight = { id: 'term-save-flight', allocationId: 'term-save-allocation', target,
      settlers: 10_000, paidCost: { commonOre: 7, rareMetals: 3, polarVolatiles: 1 },
      launchedYear: year, arrivalYear: year + 1, propulsionMode: 'chemical' as const };
    const current = game.colonization();
    const state: ColonizationState = { ...current,
      venus: { ...current.venus, isUnlocked: true, lastSimulatedYear: year,
        terminatorCities: { [city.id]: city }, terminatorProjects: { [project.id]: project },
        earthSettlerTransits: [flight] },
      earthSettlerPool: { availableSettlers: 0, allocations: [],
        firstUnlockYear: year, lastGrantYear: year },
    };
    game.setColonizationState(state);
    const save = game.serialise();

    game.reset();
    game.hydrate(save);

    expect(game.serialise()).toEqual(save);
    const hydrated = game.colonization();
    const arrival = advanceEarthSettlerTransits(hydrated.venus, hydrated.earthSettlerPool,
      flight.arrivalYear, tuning, null, undefined, definition);
    expect(arrival.state.terminatorCities[city.id]?.population).toBe(definition.basePopulationCapacity);
    expect(arrival.state.earthSettlerTransits).toEqual([flight]);
    expect(arrival.arrivedSettlers).toBe(0);
    expect(arrival.pool).toBe(hydrated.earthSettlerPool);
  });
});
