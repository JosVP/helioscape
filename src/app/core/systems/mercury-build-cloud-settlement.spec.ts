import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import type { MercuryComponentDelivery, MercuryQueueEntry } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from './mercury-build.service';
import { MercuryPlacementService } from './mercury-placement.service';
import { MercuryRefineryService } from './mercury-refinery.service';
import { MoonSystemService } from './moon-system.service';
import { DebugService } from '@app/core/services/debug.service';

describe('Mercury cloud-settlement component completion', () => {
  it('routes fabricated components to their project only after transit arrives', () => {
    const queue = signal<MercuryQueueEntry[]>([{ componentId: 'cloud_settlement_frame',
      targetPlanet: 'venus', projectId: 'venus-cloud-1', progressYears: 2, totalYears: 3 }]);
    const complete = vi.fn(() => false);
    const deliveries = signal<MercuryComponentDelivery[]>([]);
    const year = signal(2050);
    const gameState = {
      gameYear: year.asReadonly(), mercuryBuildings: () => [],
      timelineRevision: signal(0).asReadonly(),
      timelineOriginYear: signal(2050).asReadonly(),
      mercuryComponentDeliveries: deliveries.asReadonly(),
      addMercuryComponentDelivery: (delivery: MercuryComponentDelivery) =>
        deliveries.update((entries) => [...entries, delivery]),
      removeMercuryComponentDelivery: (id: string) =>
        deliveries.update((entries) => entries.filter((entry) => entry.id !== id)),
      mercuryResourceRates: () => ({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 }),
      mercuryBuildQueue: queue.asReadonly(),
      advanceMercuryBuildProgress: () => queue.update(([head, ...rest]) =>
        head ? [{ ...head, progressYears: head.progressYears + 1 }, ...rest] : []),
      shiftMercuryBuildQueue: () => queue.update((entries) => entries.slice(1)),
      completeVenusCloudSettlementComponent: complete,
      setCrossPlanetFlag: vi.fn(),
    };
    TestBed.configureTestingModule({ providers: [MercuryBuildService,
      { provide: GameStateService, useValue: gameState },
      { provide: DataService, useValue: { getMercuryDestination: () => ({ transitYears: 2 }) } },
      { provide: MercuryPlacementService, useValue: {} },
      { provide: MercuryRefineryService, useValue: {} },
      { provide: MoonSystemService, useValue: { isDestroyed: () => false } },
      { provide: DebugService, useValue: { mercuryBaseAvailable: () => false } },
      { provide: AudioService, useValue: { isInitialised: () => false } },
      { provide: EventBusService, useValue: { mercuryBuildCompleted$: new Subject<string>() } }] });
    const service = TestBed.inject(MercuryBuildService);
    service.processYear(2050);
    expect(complete).not.toHaveBeenCalled();
    expect(queue()).toEqual([]);
    expect(deliveries()).toEqual([expect.objectContaining({ projectId: 'venus-cloud-1',
      targetPlanet: 'venus', componentId: 'cloud_settlement_frame', arrivalYear: 2052 })]);
    year.set(2051);
    service.processYear(2051);
    expect(complete).not.toHaveBeenCalled();
    year.set(2052);
    service.processYear(2052);
    expect(complete).toHaveBeenCalledExactlyOnceWith('venus-cloud-1', 'cloud_settlement_frame', 2052);
    expect(deliveries()).toEqual([]);
  });
});
