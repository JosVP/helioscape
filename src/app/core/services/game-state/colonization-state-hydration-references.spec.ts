import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ColonizationState, ResearchOutpostRecord } from '@app/core/models';
import {
  createCloudSettlementTestRecord, createOrdinarySettlementTestRecord,
  createTerminatorCityTestRecord,
} from '@app/core/testing/colonization-state-test-fixtures';
import { GameStateService } from '../game-state.service';
import { syncPlanetPopulations } from './colonization-state.reducer';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';

describe('colonization hydration catalog references', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('rejects an unknown ordinary region before replacing live state', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const before = game.colonization();
    const settlement = createOrdinarySettlementTestRecord('mars', {
      id: 'invalid-region-settlement',
      regionId: 'missing-region',
    });

    rejectHydration(game, {
      ...before,
      mars: { ...before.mars, settlements: { [settlement.id]: settlement } },
    });
  });

  it('rejects an unknown atmospheric site before replacing live state', () => {
    configureColonizationTest('venus');
    const game = TestBed.inject(GameStateService);
    const before = game.colonization();
    const settlement = createCloudSettlementTestRecord({
      id: 'invalid-cloud-site',
      siteId: 'missing-site',
    });

    rejectHydration(game, {
      ...before,
      venus: { ...before.venus, settlements: { [settlement.id]: settlement } },
    });
  });

  it('rejects Terminator residents until their project definition is loaded', () => {
    configureColonizationTest('venus');
    const game = TestBed.inject(GameStateService);
    const before = game.colonization();
    const city = createTerminatorCityTestRecord({ id: 'unsupported-route' });

    rejectHydration(game, {
      ...before,
      venus: { ...before.venus, terminatorCities: { [city.id]: city } },
    });
  });

  it('rejects outpost residents until their site catalog is loaded', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const before = game.colonization();
    const outpost: ResearchOutpostRecord = {
      kind: 'outpost', id: 'unsupported-site', name: 'Research outpost', planetId: 'mars',
      siteId: 'missing-site', population: 100, establishedYear: 2040,
      findings: [
        { id: 'initial-finding', cultureEventId: 'initial-event', dueYear: 2100, completedYear: null },
        { id: 'follow-up', cultureEventId: 'follow-up-event', dueYear: 2130, completedYear: null },
      ],
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    };

    rejectHydration(game, {
      ...before,
      mars: { ...before.mars, researchOutposts: { [outpost.id]: outpost } },
    });
  });
});

function rejectHydration(game: GameStateService, colonization: ColonizationState): void {
  vi.spyOn(Date, 'now').mockReturnValue(Date.now());
  const before = game.serialise();
  const save = { ...game.serialise(), colonization,
    planets: syncPlanetPopulations(game.planets(), colonization) };
  expect(() => game.hydrate(save))
    .toThrow('Cannot hydrate colonization state with unknown current catalog references.');
  expect(game.serialise()).toEqual(before);
}
