import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import type { MercuryComponentDelivery } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from './mercury-build.service';
import { MercuryPlacementService } from './mercury-placement.service';

describe('Mercury cloud-city component completion', () => {
  it('routes an arrived component to its one cloud-city project', () => {
    const deliveries = signal<MercuryComponentDelivery[]>([{ id: 'sky-city-frame:venus:2049',
      componentId: 'sky_city_frame', targetPlanet: 'venus', projectId: 'venus-cloud-1',
      launchedYear: 2049, arrivalYear: 2050 }]);
    const complete = vi.fn(() => false);
    const gameState = {
      gameYear: () => 2050, mercuryBuildings: () => [],
      mercuryResourceRates: () => ({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 }),
      mercuryBuildQueue: () => [], mercuryComponentDeliveries: deliveries.asReadonly(),
      removeMercuryComponentDelivery: (id: string) => deliveries.update((entries) =>
        entries.filter((entry) => entry.id !== id)),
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
    expect(deliveries()).toEqual([]);
  });
});
