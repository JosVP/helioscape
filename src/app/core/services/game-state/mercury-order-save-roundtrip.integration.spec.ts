import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MercuryQueueEntry } from '@app/core/models';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { GameStateService } from '../game-state.service';

describe('Mercury normal-order save round-trip', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('preserves exact costs and the irreversible started lock through reset and hydration', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    game.updateMercuryResources({ commonOre: 20, rareMetals: 10, polarVolatiles: 5 });
    const first: MercuryQueueEntry = { id: 'normal-a', componentId: 'odn', targetPlanet: 'mars',
      paidCost: { commonOre: 3, rareMetals: 1, polarVolatiles: 0 },
      progressYears: 0, totalYears: 2, orderId: 'normal-order' };
    const second: MercuryQueueEntry = { id: 'normal-b', componentId: 'odn', targetPlanet: 'mars',
      paidCost: { commonOre: 4, rareMetals: 0, polarVolatiles: 2 },
      progressYears: 0, totalYears: 2, orderId: 'normal-order' };
    game.updateMercuryResources({ commonOre: -7, rareMetals: -1, polarVolatiles: -2 });
    const paidStock = game.mercuryResources();
    game.enqueueMercuryComponent(first);
    game.enqueueMercuryComponent(second);
    const unstartedSave = game.serialise();

    game.reset();
    game.hydrate(unstartedSave);
    expect(game.mercuryBuildQueue()).toEqual([first, second]);
    expect(game.cancelMercuryQueueEntry(first.id)).toBe(true);
    expect(game.mercuryResources()).toEqual({
      commonOre: paidStock.commonOre + 7, rareMetals: paidStock.rareMetals + 1,
      polarVolatiles: paidStock.polarVolatiles + 2,
    });

    const started = [{ ...first, orderId: 'started-order' },
      { ...second, orderId: 'started-order' }];
    started.forEach(entry => game.enqueueMercuryComponent(entry));
    game.advanceMercuryBuildProgress();
    const startedQueue = game.mercuryBuildQueue();
    const startedSave = game.serialise();
    game.reset();
    game.hydrate(startedSave);

    expect(game.mercuryBuildQueue()).toEqual(startedQueue);
    expect(game.cancelMercuryQueueEntry(first.id)).toBe(false);
    expect(game.mercuryBuildQueue()).toEqual(startedQueue);
  });
});
