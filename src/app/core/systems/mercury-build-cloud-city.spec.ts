import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import type { MercuryQueueEntry } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from './mercury-build.service';
import { MercuryPlacementService } from './mercury-placement.service';

describe('Mercury cloud-city component completion', () => {
  it('routes the completed queue head to its one cloud-city project', () => {
    const queue = signal<MercuryQueueEntry[]>([{ componentId: 'sky_city_frame',
      targetPlanet: 'venus', projectId: 'venus-cloud-1', progressYears: 2, totalYears: 3 }]);
    const complete = vi.fn(() => false);
    const gameState = {
      gameYear: () => 2050, mercuryBuildings: () => [],
      mercuryResourceRates: () => ({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 }),
      mercuryBuildQueue: queue.asReadonly(),
      advanceMercuryBuildProgress: () => queue.update(([head, ...rest]) =>
        head ? [{ ...head, progressYears: head.progressYears + 1 }, ...rest] : []),
      shiftMercuryBuildQueue: () => queue.update((entries) => entries.slice(1)),
      completeVenusCloudCityComponent: complete,
      setCrossPlanetFlag: vi.fn(),
    };
    TestBed.configureTestingModule({ providers: [MercuryBuildService,
      { provide: GameStateService, useValue: gameState },
      { provide: DataService, useValue: {} },
      { provide: MercuryPlacementService, useValue: {} },
      { provide: AudioService, useValue: { isInitialised: () => false } },
      { provide: EventBusService, useValue: { mercuryBuildCompleted$: new Subject<string>() } }] });
    TestBed.inject(MercuryBuildService).processYear(2050);
    expect(complete).toHaveBeenCalledWith('venus-cloud-1', 'sky_city_frame', 2050);
    expect(queue()).toEqual([]);
  });
});
